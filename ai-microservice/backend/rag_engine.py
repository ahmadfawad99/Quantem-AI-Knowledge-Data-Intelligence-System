import os
from typing import List, Dict, Any, Optional
from dotenv import load_dotenv
import pandas as pd
from openai import OpenAI
from qdrant_client import QdrantClient
from qdrant_client.http.models import Distance, VectorParams, PointStruct
import pypdf
import uuid

load_dotenv()

# Configuration
STORAGE_PATH = "qdrant_storage_v2"
COLLECTION_NAME = "notebook_sources"

class RAGEngine:
    def __init__(self, provider: str = "openai"):
        self.provider = provider
        self.api_key = os.getenv("OPENAI_API_KEY")
        self.client = None
        self.ai_client = None
        self._initialized = False

    def _lazy_init(self) -> None:
        if self._initialized:
            return

        print(f"Initializing Raw RAG Engine (Bypassing LangChain for Python 3.14 compatibility)...")
        self.client = QdrantClient(path=STORAGE_PATH)
        self.ai_client = OpenAI(api_key=self.api_key)

        # Create collection if it doesn't exist
        collections = self.client.get_collections().collections
        exists = any(c.name == COLLECTION_NAME for c in collections)
        if not exists:
            dim = 3072 # text-embedding-3-large
            self.client.create_collection(
                collection_name=COLLECTION_NAME,
                vectors_config=VectorParams(size=dim, distance=Distance.COSINE),
            )
        self._initialized = True

    def _get_embedding(self, text: str) -> List[float]:
        response = self.ai_client.embeddings.create(
            input=text,
            model="text-embedding-3-large"
        )
        return response.data[0].embedding

    def ingest_document(self, file_path: str, metadata: Dict[str, Any]):
        self._lazy_init()
        ext = os.path.splitext(file_path)[1].lower()
        chunks = []

        if ext == ".pdf":
            reader = pypdf.PdfReader(file_path)
            for i, page in enumerate(reader.pages):
                text = page.extract_text()
                if text.strip():
                    chunks.append({"text": text, "metadata": {**metadata, "page": i+1}})
        elif ext in [".xlsx", ".xls", ".xlsb"]:
            engine = "pyxlsb" if ext == ".xlsb" else "openpyxl" if ext == ".xlsx" else None
            try:
                with pd.ExcelFile(file_path, engine=engine) as excel_file:
                    for sheet_name in excel_file.sheet_names:
                        df = pd.read_excel(excel_file, sheet_name=sheet_name)
                        df = df.dropna(how="all").dropna(axis=1, how="all")
                        if not df.empty:
                            content = f"Sheet: {sheet_name}\n{df.to_csv(index=False)}"
                            chunks.append({"text": content, "metadata": {**metadata, "sheet": sheet_name}})
            except Exception as e:
                print(f"Excel read error: {e}")
        elif ext == ".csv":
            try:
                df = pd.read_csv(file_path)
                df = df.dropna(how="all").dropna(axis=1, how="all")
                if not df.empty:
                    chunks.append({"text": df.to_csv(index=False), "metadata": metadata})
            except Exception as e:
                print(f"CSV read error: {e}")
        elif ext == ".json":
            try:
                import json
                with open(file_path, "r", encoding="utf-8") as f:
                    data = json.load(f)
                    chunks.append({"text": json.dumps(data, indent=2), "metadata": metadata})
            except Exception as e:
                print(f"JSON read error: {e}")
        elif ext in [".docx", ".doc"]:
            import docx
            doc = docx.Document(file_path)
            text = "\n".join([para.text for para in doc.paragraphs])
            chunks.append({"text": text, "metadata": metadata})
        else:
            with open(file_path, "r", encoding="utf-8", errors="ignore") as f:
                text = f.read()
                chunks.append({"text": text, "metadata": metadata})

        # Simple semantic chunking (by paragraphs/lines for now)
        final_points = []
        for chunk in chunks:
            text = chunk["text"]
            # Split large text into smaller parts if needed
            sub_chunks = [text[i:i+2000] for i in range(0, len(text), 2000)]
            for sub in sub_chunks:
                emb = self._get_embedding(sub)
                point_id = str(uuid.uuid4())
                final_points.append(PointStruct(
                    id=point_id,
                    vector=emb,
                    payload={"text": sub, "metadata": chunk["metadata"]}
                ))

        if final_points:
            self.client.upsert(
                collection_name=COLLECTION_NAME,
                points=final_points
            )
        
        return {"status": "success", "chunks_indexed": len(final_points)}

    def query(self, user_query: str, chat_history: Optional[List[Dict[str, str]]] = None, chat_id: Optional[str] = None):
        self._lazy_init()
        
        # NUCLEAR SMALL TALK DETECTION
        query_clean = user_query.lower().strip().replace("?", "").replace("!", "").replace(".", "")
        query_words = [w for w in query_clean.split() if w]
        
        greetings = {"hi", "hello", "hey", "yo", "sup", "hru", "hbu", "hiya", "hola", "heya", "thanks", "thank", "thx", "r", "u", "morning", "afternoon", "evening"}
        phrases = ["how are you", "how r u", "how are u", "what's up", "how's it going", "hru", "hbu"]
        
        # If it's short (<= 4 words) OR contains a greeting, it's SMALL TALK
        is_small_talk = (len(query_words) <= 4) or \
                         any(w in greetings for w in query_words) or \
                         any(p in query_clean for p in phrases)

        print(f"--- RAG DEBUG: Query='{user_query}', is_small_talk={is_small_talk} ---")

        if is_small_talk:
            chat_completion = self.ai_client.chat.completions.create(
                model="gpt-4o",
                messages=[
                    {"role": "system", "content": "You are a professional and helpful Enterprise Data Analyst at Quantem. Respond naturally, politely, and briefly to greetings, small talk, or thanks. Be human, not robotic. Do NOT use any structured report format."},
                    {"role": "user", "content": user_query}
                ]
            )
            return {"answer": chat_completion.choices[0].message.content, "sources": []}

        # Otherwise, proceed with RAG search...
        query_emb = self._get_embedding(user_query)
        
        from qdrant_client.http.models import Filter, FieldCondition, MatchValue
        filter_obj = None
        if chat_id:
            filter_obj = Filter(
                must=[
                    FieldCondition(
                        key="metadata.chat_id",
                        match=MatchValue(value=chat_id)
                    )
                ]
            )

        search_result = self.client.query_points(
            collection_name=COLLECTION_NAME,
            query=query_emb,
            query_filter=filter_obj,
            limit=8
        ).points

        context_parts = []
        sources = []
        for res in search_result:
            p = res.payload
            context_parts.append(f"[Source: {p['metadata'].get('filename', 'Unknown')}, Page: {p['metadata'].get('page', 'N/A')}]\n{p['text']}")
            sources.append(p['metadata'].get('filename', 'Unknown'))

        context_text = "\n\n".join(context_parts)
        
        system_prompt = (
            "You are a lead Enterprise Data Analyst at Quantem. "
            "For research questions, USE THIS STRUCTURE:\n\n"
            "### EXECUTIVE SUMMARY\n"
            "[Overview]\n\n"
            "### KEY FACTS\n"
            "- [Fact with citation]\n\n"
            "Rules:\n"
            "1. If the user is just saying hello or socializing, just respond naturally and professionally.\n"
            "2. If the user asks a specific data question and the answer is NOT in the context, explicitly state: 'The currently ingested resources do not contain information regarding this query.'\n"
            "3. Every data claim MUST be cited using the [Source: filename, Page: X] format.\n"
            "4. Maintain a professional business tone."
        )

        messages = [{"role": "system", "content": system_prompt}]
        if chat_history:
            for m in chat_history[-5:]:
                messages.append({"role": m["role"], "content": m["content"]})
        
        prompt = f"Context:\n{context_text}\n\nQuestion: {user_query}"
        messages.append({"role": "user", "content": prompt})

        chat_completion = self.ai_client.chat.completions.create(
            model="gpt-4o",
            messages=messages
        )

        return {
            "answer": chat_completion.choices[0].message.content,
            "sources": list(set(sources))
        }

    def generate_studio_output(self, tool_type: str, chat_history: List[Dict[str, str]]):
        self._lazy_init()
        context_summary = "\n".join([f"{m['role']}: {m['content']}" for m in chat_history])
        
        prompts = {
            "report": "Generate a comprehensive Executive Report based on the following research context. Use Markdown. Use sections: Executive Summary, Key Findings, and Cited Evidence.",
            "mind_map": "Generate a Mermaid.js mindmap diagram representing the key concepts and relationships in the following research context. Respond ONLY with the Mermaid code block starting with 'mindmap'.",
            "data_table": "Extract a structured Markdown table of key data points (rates, dates, values) found in the following research context."
        }
        
        task_prompt = prompts.get(tool_type, prompts["report"])
        
        chat_completion = self.ai_client.chat.completions.create(
            model="gpt-4o",
            messages=[
                {"role": "system", "content": "You are a professional research studio assistant."},
                {"role": "user", "content": f"{task_prompt}\n\nResearch Context:\n{context_summary}"}
            ]
        )
        
        return {"output": chat_completion.choices[0].message.content, "type": tool_type}

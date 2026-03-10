import os
from dotenv import load_dotenv
load_dotenv()

from fastapi import FastAPI, Depends, HTTPException, status
from fastapi.security import OAuth2PasswordBearer
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from jose import JWTError, jwt
from typing import Optional, List
from fastapi import UploadFile, File
import shutil
import json
import uuid
from datetime import datetime
from rag_engine import RAGEngine

load_dotenv()

# Initialize RAG Engine
# Default to OpenAI for POC, can be switched via .env
provider = os.getenv("LLM_PROVIDER", "openai")
rag = RAGEngine(provider=provider)

# Security configurations - MUST MATCH THE MAIN PORTAL
SECRET_KEY = os.getenv("SECRET_KEY", "SUPER_SECRET_KEY_FOR_POC")
ALGORITHM = "HS256"

app = FastAPI(title="Quantem AI Analyst Microservice")

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:3000",
        "http://127.0.0.1:3000",
        "http://localhost:3001",
        "http://127.0.0.1:3001",
        "*"
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

oauth2_scheme = OAuth2PasswordBearer(tokenUrl="http://localhost:8001/token")

class ChatRequest(BaseModel):
    query: str
    history: Optional[List[dict]] = None
    chat_id: Optional[str] = None

class StudioRequest(BaseModel):
    tool_type: str
    history: List[dict]

async def get_current_user_metadata(token: str = Depends(oauth2_scheme)):
    credentials_exception = HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Could not validate credentials",
        headers={"WWW-Authenticate": "Bearer"},
    )
    try:
        payload = jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
        username: str = payload.get("sub")
        role: str = payload.get("role")
        client_name: str = payload.get("client_name")
        if username is None:
            raise credentials_exception
        return {"username": username, "role": role, "client_name": client_name}
    except JWTError:
        raise credentials_exception

# --- CHAT PERSISTENCE LOGIC ---
CHAT_STORAGE_DIR = "chat_history"
os.makedirs(CHAT_STORAGE_DIR, exist_ok=True)
THREADS_FILE = os.path.join(CHAT_STORAGE_DIR, "threads.json")

def load_threads():
    if os.path.exists(THREADS_FILE):
        with open(THREADS_FILE, "r") as f:
            return json.load(f)
    return []

def save_threads(threads):
    with open(THREADS_FILE, "w") as f:
        json.dump(threads, f, indent=4)

def update_thread_sources(chat_id, new_sources):
    threads = load_threads()
    for t in threads:
        if t["id"] == chat_id:
            if "sources" not in t: t["sources"] = []
            # Avoid duplicates
            existing = {s["name"] for s in t["sources"]}
            for s in new_sources:
                if s["name"] not in existing:
                    t["sources"].append(s)
            break
    save_threads(threads)

def save_message(chat_id, role, content, sources=None):
    messages_file = os.path.join(CHAT_STORAGE_DIR, f"messages_{chat_id}.json")
    messages = []
    if os.path.exists(messages_file):
        with open(messages_file, "r") as f:
            messages = json.load(f)
    
    messages.append({
        "role": role,
        "content": content,
        "sources": sources,
        "timestamp": datetime.now().isoformat()
    })
    
    with open(messages_file, "w") as f:
        json.dump(messages, f, indent=4)

@app.get("/api/chats")
async def get_all_chats():
    """List all available chat threads."""
    return load_threads()

@app.get("/api/chats/{chat_id}")
async def get_chat_history(chat_id: str):
    """Retrieve full message history and sources for a specific thread."""
    messages_file = os.path.join(CHAT_STORAGE_DIR, f"messages_{chat_id}.json")
    messages = []
    if os.path.exists(messages_file):
        with open(messages_file, "r") as f:
            messages = json.load(f)
    
    threads = load_threads()
    thread = next((t for t in threads if t["id"] == chat_id), None)
    
    return {
        "messages": messages,
        "sources": thread.get("sources", []) if thread else []
    }

@app.delete("/api/chats/{chat_id}")
async def delete_chat(chat_id: str):
    """Delete a chat thread and its history."""
    threads = load_threads()
    threads = [t for t in threads if t["id"] != chat_id]
    save_threads(threads)
    
    messages_file = os.path.join(CHAT_STORAGE_DIR, f"messages_{chat_id}.json")
    if os.path.exists(messages_file):
        os.remove(messages_file)
    return {"status": "deleted"}

class TitleUpdate(BaseModel):
    title: str

@app.patch("/api/chats/{chat_id}")
async def update_chat_title(chat_id: str, update: TitleUpdate):
    """Update the title of a specific chat thread."""
    threads = load_threads()
    found = False
    for t in threads:
        if t["id"] == chat_id:
            t["title"] = update.title
            found = True
            break
    
    if not found:
        raise HTTPException(status_code=404, detail="Chat not found")
        
    save_threads(threads)
    return {"status": "updated", "title": update.title}

@app.post("/api/chat/rag")
async def chat_with_rag(request: ChatRequest):
    """NotebookLM-style RAG chat endpoint with persistence support."""
    # Run the query
    result = rag.query(
        user_query=request.query,
        chat_history=request.history,
        chat_id=request.chat_id
    )
    
    # Persistence Logic
    chat_id = request.chat_id
    threads = load_threads()
    
    if not chat_id:
        chat_id = str(uuid.uuid4())
        # Create a new thread entry
        new_thread = {
            "id": chat_id,
            "title": request.query[:60] + ("..." if len(request.query) > 60 else ""),
            "timestamp": datetime.now().isoformat(),
            "sources": []
        }
        threads.insert(0, new_thread)
        save_threads(threads)
    
    # Save the user and assistant messages
    save_message(chat_id, "user", request.query)
    save_message(chat_id, "assistant", result["answer"], result.get("sources"))
    
    # Include chat_id in response so frontend can track it
    result["chat_id"] = chat_id
    return result

@app.post("/api/studio")
async def generate_studio_artifact(request: StudioRequest):
    """Generates specialized reports, maps, or tables from the research session."""
    result = rag.generate_studio_output(
        tool_type=request.tool_type,
        chat_history=request.history
    )
    return result

@app.post("/api/ingest")
async def ingest_files(files: List[UploadFile] = File(...), chat_id: Optional[str] = None):
    """Ingests multiple files into the RAG vector store."""
    results = []
    upload_dir = "temp_uploads"
    os.makedirs(upload_dir, exist_ok=True)
    
    for file in files:
        print(f"Receiving file: {file.filename}...")
        file_path = os.path.join(upload_dir, file.filename)
        try:
            with open(file_path, "wb") as buffer:
                shutil.copyfileobj(file.file, buffer)
            
            # Ingest into RAG
            print(f"Beginning RAG ingestion for: {file.filename}...")
            metadata = {"filename": file.filename, "type": "upload"}
            if chat_id:
                metadata["chat_id"] = chat_id
            res = rag.ingest_document(file_path, metadata)
            print(f"RAG ingestion result: {res}")
            
            status = res.get("status", "success")
            results.append({"filename": file.filename, "status": status})
            
            # If part of a session, persist association
            if chat_id and status == "success":
                update_thread_sources(chat_id, [{"name": file.filename, "type": file.filename.split('.')[-1].upper()}])
            
        except Exception as e:
            print(f"Error ingesting {file.filename}: {e}")
            results.append({"filename": file.filename, "status": "failed", "error": str(e)})
        finally:
            if os.path.exists(file_path):
                try:
                    os.remove(file_path)
                except Exception as ex:
                    print(f"Failed to remove temp file {file_path}: {ex}")
        
    return {"ingested": results}

@app.get("/")
def read_root():
    return {"message": "Quantem AI Analyst Microservice is running"}

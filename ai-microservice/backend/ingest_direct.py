import os
import glob
from rag_engine import RAGEngine

DATA_DIR = r"C:\Users\user\Documents\Quantem-Rubin\AI-Info\AI Info"

def direct_ingest():
    rag = RAGEngine(provider="openai")
    # Support multiple formats
    patterns = ['*.pdf', '*.xlsx', '*.xls', '*.xlsb', '*.docx', '*.doc']
    files_to_ingest = []
    
    for pattern in patterns:
        files_to_ingest.extend(glob.glob(os.path.join(DATA_DIR, "**", pattern), recursive=True))
    
    print(f"Found {len(files_to_ingest)} files for ingestion.")
    
    for file_path in files_to_ingest:
        filename = os.path.basename(file_path)
        print(f"Direct Ingesting: {filename}...")
        try:
            metadata = {"filename": filename, "type": "offline_bulk"}
            res = rag.ingest_document(file_path, metadata)
            print(f"Successfully ingested {filename}: {res}")
        except Exception as e:
            print(f"Error processing {filename}: {e}")

if __name__ == "__main__":
    direct_ingest()

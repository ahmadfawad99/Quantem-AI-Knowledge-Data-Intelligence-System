import os
import requests
import glob

DATA_DIR = r"C:\Users\user\Documents\Quantem-Rubin\AI-Info\AI Info"
API_URL = "http://127.0.0.1:8002/api/ingest"

def ingest_files():
    # Support multiple formats
    patterns = ['*.pdf', '*.xlsx', '*.xls', '*.xlsb', '*.docx', '*.doc']
    files_to_ingest = []
    
    for pattern in patterns:
        files_to_ingest.extend(glob.glob(os.path.join(DATA_DIR, "**", pattern), recursive=True))
    
    print(f"Found {len(files_to_ingest)} files for ingestion.")
    
    for file_path in files_to_ingest:
        filename = os.path.basename(file_path)
        print(f"Ingesting: {filename}...")
        
        try:
            with open(file_path, "rb") as f:
                response = requests.post(
                    API_URL,
                    files={"files": (filename, f)}
                )
                if response.status_code == 200:
                    print(f"Successfully ingested {filename}")
                else:
                    print(f"Failed to ingest {filename}: {response.text}")
        except Exception as e:
            print(f"Error processing {filename}: {e}")

if __name__ == "__main__":
    ingest_files()

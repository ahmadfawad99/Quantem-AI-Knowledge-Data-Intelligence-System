import os
import requests

API_URL = "http://127.0.0.1:8002/api/ingest"
file_path = r"C:\Users\user\Documents\Quantem-Rubin\AI-Info\AI Info\130 Shaftsbury Avenue\1. QSL\Talon - 130 Shaftesbury Avenue Pre Tender Estimate.pdf"
filename = os.path.basename(file_path)
print(f"Testing ingestion of {filename}...")
try:
    with open(file_path, "rb") as f:
        response = requests.post(API_URL, files={"files": (filename, f)}, timeout=600)
        print(f"Status: {response.status_code}")
        print(f"Response: {response.json()}")
except Exception as e:
    print(f"Error: {e}")

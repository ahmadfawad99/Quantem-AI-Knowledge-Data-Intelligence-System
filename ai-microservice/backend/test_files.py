import glob
import os

DATA_DIR = r"C:\Users\user\Documents\Quantem-Rubin\AI-Info\AI Info"
files = glob.glob(os.path.join(DATA_DIR, "**", "*.pdf"), recursive=True)
print(f"PDFs found: {len(files)}")
for f in files:
    print(f" - {f}")

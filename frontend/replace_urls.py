import os
from pathlib import Path

frontend_dir = Path(r"c:\Users\user\Documents\Quantem-Rubin\frontend")
old_url = "http://127.0.0.1:8001"
new_url = "${process.env.NEXT_PUBLIC_API_URL || 'http://127.0.0.1:8001'}"

def replace_in_file(filepath):
    with open(filepath, 'r', encoding='utf-8') as f:
        content = f.read()
    
    # We have two cases:
    # 1. Backticks: `http://127.0.0.1:8001/users/me` -> `${process.env.NEXT_PUBLIC_API_URL || 'http://127.0.0.1:8001'}/users/me`
    # 2. Single/Double quotes: 'http://127.0.0.1:8001/users/me' -> `${process.env.NEXT_PUBLIC_API_URL || 'http://127.0.0.1:8001'}/users/me`
    
    new_content = content
    
    # Case 1: already in template literal (backticks)
    new_content = new_content.replace(f"`{old_url}", f"`{new_url}")
    
    # Case 2: inside single quotes
    new_content = new_content.replace(f"'{old_url}", f"`{new_url}")
    # Fix the trailing single quote to backtick
    import re
    # We need to turn 'http://127.0.0.1:8001/some/path' into `${process.env...}/some/path`
    # So if we replaced the start, we have `${process.env...}/some/path'
    # We need to replace the single quote at the end of the string with a backtick safely.
    # Actually, a regex replace is better:
    # Replace 'http://127.0.0.1:8001/...' with `${process.env.NEXT_PUBLIC_API_URL || 'http://127.0.0.1:8001'}/...`
    # Match 'http://127.0.0.1:8001/something'
    
    # Let's do it cleanly:
    new_content = re.sub(r"'http://127\.0\.0\.1:8001([^']*)'", r"`${process.env.NEXT_PUBLIC_API_URL || 'http://127.0.0.1:8001'}\1`", content)
    new_content = re.sub(r'"http://127\.0\.0\.1:8001([^"]*)"', r"`${process.env.NEXT_PUBLIC_API_URL || 'http://127.0.0.1:8001'}\1`", new_content)
    new_content = new_content.replace(f"`{old_url}", f"`{new_url}")
    
    if content != new_content:
        with open(filepath, 'w', encoding='utf-8') as f:
            f.write(new_content)
        print(f"Updated {filepath}")

for root, dirs, files in os.walk(frontend_dir):
    if 'node_modules' in dirs:
        dirs.remove('node_modules')
    if '.next' in dirs:
        dirs.remove('.next')
        
    for file in files:
        if file.endswith(('.tsx', '.ts')):
            replace_in_file(os.path.join(root, file))

print("URL replacement complete.")

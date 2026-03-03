import os
import glob

search_dir = "c:/Users/user/Documents/Quantem-Rubin/frontend"
files_to_check = glob.glob(f"{search_dir}/app/**/*.tsx", recursive=True) + \
                 glob.glob(f"{search_dir}/app/**/*.ts", recursive=True) + \
                 glob.glob(f"{search_dir}/components/**/*.tsx", recursive=True) + \
                 glob.glob(f"{search_dir}/components/**/*.ts", recursive=True)

for file_path in files_to_check:
    try:
        with open(file_path, 'r', encoding='utf-8') as f:
            content = f.read()
            
        if 'slate-blue' in content:
            new_content = content.replace('slate-blue', 'quantem-red')
            with open(file_path, 'w', encoding='utf-8') as f:
                f.write(new_content)
            print(f"Updated: {file_path}")
    except Exception as e:
        print(f"Error on {file_path}: {e}")

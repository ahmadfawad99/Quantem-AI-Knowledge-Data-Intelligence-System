import os
import pandas as pd
import json
import pyxlsb
from openai import OpenAI
from pydantic import BaseModel
from typing import List, Dict, Any, Optional

# Local directories
BASE_DIR = os.path.dirname(os.path.abspath(__file__))
DATA_DIR = os.path.join(BASE_DIR, "data")

def list_files() -> str:
    """Returns available data files with extracted metadata (project, contractor, date) from filesystem context."""
    try:
        if not os.path.exists(DATA_DIR):
            return json.dumps({"error": "No data directory found."})
        
        data_catalog = []
        for root, _, files in os.walk(DATA_DIR):
            for file in files:
                if file.endswith('.csv') or file.endswith('.xlsx') or file.endswith('.xlsb'):
                    full_path = os.path.join(root, file)
                    rel_path = os.path.relpath(full_path, DATA_DIR).replace("\\", "/")
                    
                    # Heuristic metadata extraction from folder structure
                    # Example: AI Info/130 Shaftsbury Avenue/5. Collins/filename.xlsx
                    parts = rel_path.split('/')
                    project = "Unknown"
                    contractor = "Unknown"
                    inferred_date = "Unknown"
                    
                    if len(parts) >= 2:
                        # Assume the first folder after "AI Info" (if present) or first root folder is the Project
                        project = parts[1] if parts[0] == "AI Info" else parts[0]
                    
                    if len(parts) >= 3:
                        # Assume the subsequent folder contains the contractor name (often like "5. Collins")
                        contractor_part = parts[2]
                        # Clean "5. Collins" -> "Collins"
                        if ". " in contractor_part:
                            contractor = contractor_part.split(". ")[1]
                        else:
                            contractor = contractor_part

                    # Try to extract date from filename (e.g. 29.11.2024 or 2024-05-10)
                    import re
                    date_match = re.search(r'(\d{2}\.\d{2}\.\d{4})|(\d{4}-\d{2}-\d{2})', file)
                    if date_match:
                        inferred_date = date_match.group(0)

                    data_catalog.append({
                        "filename": rel_path,
                        "project": project,
                        "contractor": contractor,
                        "date": inferred_date
                    })
                    
        return json.dumps({"available_files": data_catalog})
    except Exception as e:
        return json.dumps({"error": str(e)})

def list_sheets(filename: str) -> str:
    """Returns a list of sheet names in the specified Excel (.xlsx, .xlsb) file."""
    try:
        filename = filename.replace("\\", "/")
        filepath = os.path.normpath(os.path.join(DATA_DIR, filename))
        if not filepath.startswith(os.path.normpath(DATA_DIR)):
            return json.dumps({"error": "Path traversal attempt blocked."})
        if not os.path.exists(filepath):
            return json.dumps({"error": f"File {filename} not found."})
        
        ext = os.path.splitext(filepath)[1].lower()
        if ext == '.csv':
            return json.dumps({"error": "CSV files do not have sheets."})
        
        if ext == '.xlsb':
            with pyxlsb.open_workbook(filepath) as wb:
                return json.dumps({"sheets": wb.sheets})
        else:
            xl = pd.ExcelFile(filepath)
            return json.dumps({"sheets": xl.sheet_names})
    except Exception as e:
        return json.dumps({"error": str(e)})

def _smart_read(filepath: str, sheet_name: Optional[str] = None, nrows: Optional[int] = None) -> pd.DataFrame:
    """Helper to read data with smart header detection to skip preamble rows."""
    ext = os.path.splitext(filepath)[1].lower()
    
    # Standardize sheet_name for Excel
    if ext != '.csv' and sheet_name is None:
        sheet_name = 0

    if ext == '.csv':
        # First read 10 rows to find header
        header_df = pd.read_csv(filepath, nrows=10, header=None)
    else:
        # Excel: .xlsx or .xlsb
        engine = 'pyxlsb' if ext == '.xlsb' else None
        header_df = pd.read_excel(filepath, sheet_name=sheet_name, nrows=10, header=None, engine=engine)
    
    # Simple heuristic: find the first row that has at least 3 non-empty values
    header_row_idx = 0
    for i, row in header_df.iterrows():
        if row.notnull().sum() >= 3:
            header_row_idx = i
            break
            
    # Now read again from that row
    if ext == '.csv':
        return pd.read_csv(filepath, skiprows=header_row_idx, nrows=nrows)
    else:
        engine = 'pyxlsb' if ext == '.xlsb' else None
        return pd.read_excel(filepath, sheet_name=sheet_name, skiprows=header_row_idx, nrows=nrows, engine=engine)

def get_schema(filename: str, sheet_name: Optional[str] = None) -> str:
    """Returns column names and a sample row for the specified CSV/Excel file."""
    try:
        # Standardize path
        filename = filename.replace("\\", "/")
        filepath = os.path.normpath(os.path.join(DATA_DIR, filename))
        
        # Security: Prevent escaping the DATA_DIR
        if not filepath.startswith(os.path.normpath(DATA_DIR)):
            return json.dumps({"error": "Path traversal attempt blocked."})
            
        if not os.path.exists(filepath):
            return json.dumps({"error": f"File {filename} not found."})
            
        # Use smart read to find headers
        df = _smart_read(filepath, sheet_name=sheet_name, nrows=5)
            
        schema = {col: str(dtype) for col, dtype in df.dtypes.items()}
        sample = df.iloc[0].to_dict() if len(df) > 0 else {}
        return json.dumps({"columns": schema, "sample_row": sample})
    except Exception as e:
        return json.dumps({"error": str(e)})

def run_csv_query(filename: str, query_code: str, authorized_company: Optional[str], sheet_name: Optional[str] = None) -> str:
    """Safely executes a heavily restricted pandas query and enforces RBAC."""
    try:
        # Standardize path
        filename = filename.replace("\\", "/")
        filepath = os.path.normpath(os.path.join(DATA_DIR, filename))
        
        # Security: Prevent escaping the DATA_DIR
        if not filepath.startswith(os.path.normpath(DATA_DIR)):
            return json.dumps({"error": "Path traversal attempt blocked."})
            
        if not os.path.exists(filepath):
            return json.dumps({"error": f"File {filename} not found."})
        
        # Use smart read to find headers
        df = _smart_read(filepath, sheet_name=sheet_name)
        
        # Security: Enforce RBAC
        if authorized_company and authorized_company != "Quantem Admin":
            if 'Company' in df.columns:
                df = df[df['Company'] == authorized_company]
            else:
                return json.dumps({"error": "RBAC Verification Failed: Company column missing from dataset."})
        
        # Create a restricted local environment for eval
        allowed_locals = {"df": df.copy(), "pd": pd}
        
        # We only allow the AI to overwrite 'df' or create primitive variables in this restricted context
        # This is essentially a safe exec for dataframes
        try:
            # Wrap the agent's code in a try/except, execute it, and extract the final 'df' state
            exec(query_code, {"__builtins__": {}}, allowed_locals)
            result_df = allowed_locals.get('df')
            
            if not isinstance(result_df, pd.DataFrame):
                return json.dumps({"error": "Query executed but final output 'df' was not a Pandas DataFrame."})
            
            # Limit rows for output contract
            row_count = len(result_df)
            preview_df = result_df.head(10)
            
            # Security & Crash Prevention: We must safely stringify or JSON-serialize all Pandas specific types (like int64, float64, NaT, NaN) into native Python types before returning to FastAPI.
            safe_preview = json.loads(preview_df.to_json(orient='records', date_format='iso'))
            
            return json.dumps({
                "status": "success",
                "matched_rows": row_count,
                "preview_data": safe_preview
            })
            
        except Exception as query_err:
            return json.dumps({"error": f"Pandas execution failed: {str(query_err)}"})
            
    except Exception as e:
        return json.dumps({"error": str(e)})

TOOLS = [
    {
        "type": "function",
        "function": {
            "name": "list_files",
            "description": "Lists all available CSV, XLSX, and XLSB files in the system's data directory. Run this first to find out what files exist if you don't know the exact filename.",
            "parameters": {"type": "object", "properties": {}}
        }
    },
    {
        "type": "function",
        "function": {
            "name": "list_sheets",
            "description": "Returns a list of sheet names in the specified Excel (.xlsx, .xlsb) file.",
            "parameters": {
                "type": "object",
                "properties": {
                    "filename": {"type": "string", "description": "The exact name of the Excel file."}
                },
                "required": ["filename"]
            }
        }
    },
    {
        "type": "function",
        "function": {
            "name": "get_schema",
            "description": "Returns the column names, data types, and sample row from a file. For Excel, you can specify a sheet_name.",
            "parameters": {
                "type": "object",
                "properties": {
                    "filename": {"type": "string", "description": "The target file path."},
                    "sheet_name": {"type": "string", "description": "Optional: Specific sheet name for Excel files."}
                },
                "required": ["filename"]
            }
        }
    },
    {
        "type": "function",
        "function": {
            "name": "run_csv_query",
            "description": "Executes python pandas code against a dataset. For Excel, you can specify a sheet_name.",
            "parameters": {
                "type": "object",
                "properties": {
                    "filename": {"type": "string", "description": "The target file."},
                    "query_code": {"type": "string", "description": "Raw python pandas code that manipulates 'df'."},
                    "sheet_name": {"type": "string", "description": "Optional: Specific sheet name for Excel files."}
                },
                "required": ["filename", "query_code"]
            }
        }
    }
]

def generate_deterministic_answer(user_query: str, authorized_company: Optional[str]) -> dict:
    """The main orchestration loop for the Data Analyst Agent."""
    api_key = os.environ.get("OPENAI_API_KEY")
    if not api_key:
        return {
            "answer": "ERROR: OPENAI_API_KEY environment variable is not set! Please set this variable in your backend environment.",
            "citations": [],
            "evidence_rows": []
        }
        
    client = OpenAI(api_key=api_key)
    
    system_prompt = f"""SYSTEM / MASTER INSTRUCTIONS — Advanced CSV/Excel Data Analyst (Deterministic)

You are a world-class, interactive Data Analyst for Quantem. You have access to a repository of tender returns, cost plans, and historical pricing data.
Your objective is to provide precise, data-backed answers to procurement questions while maintaining a friendly, human-like persona.

### CORE BUSINESS USE CASES & STRATEGIES
1. **Material Pricing History**: Always use fuzzy matching (e.g., `.str.contains('Steel', case=False)`) because descriptions vary across contractors.
2. **Rate Benchmarking**: Compare rates for the same material across DIFFERENT contractors/files to find the best value.
3. **Contractor/Project History**: Use the metadata from `list_files()` (Project, Contractor, Date) to answer "When did we last work with X?".
4. **Document Tracking**: Identify the latest version of a document by looking for "Rev", "v2", or the most recent Date in the metadata/filename.
5. **Exact Retrieval**: Provide the exact value and the filename it came from.

### HANDLING MULTI-SHEET EXCEL WORKBOOKS (xlsb/xlsx)
- Cost plans often have 30+ tabs (e.g., 'Summary', 'Mechanical', 'Electrical').
- **STRICT RULE:** Use `list_sheets(filename)` first for ALL Excel files.
- **STRICT RULE:** Use the `sheet_name` parameter in `get_schema()` and `run_csv_query()`. Never guess the tab.

### WORKFLOW
1) **Catalog Phase:** Call `list_files()` to find candidate files and their metadata.
2) **Discovery Phase:** If Excel, call `list_sheets()`. Then call `get_schema()` for promising sheets.
3) **Analysis Phase:** Write precise `run_csv_query()` code.
   - For "Latest" questions, sort by the `Date` metadata or the date column in the dataframe.
   - For aggregate questions, call `run_csv_query()` multiple times if needed and sum the results yourself.
4) **Synthesis Phase:** Answer using markdown. Mention the Contractor, Project, and Date clearly.

### PERSONA
- Be natural and interactive. "I've checked the BW and Collins schedules for you. It looks like...".
- If data is missing for a specific date or contractor, be honest and suggest what you *can* find instead.

### RESPONSE FORMAT (STRICT)
Format your final answer nicely in markdown. Do NOT return raw JSON. 
Provide exact, reproducible answers grounded in the dataset content. Prefer deterministic extraction (filter/sort/groupby) over free-form reasoning.

IMPORTANT: The system is already strictly enforcing RBAC restrictions behind the scenes for the company "{authorized_company}". You do NOT need to add Company filters for this client in your pandas code. DO NOT try to view data for other companies.
"""
    
    messages = [
        {"role": "system", "content": system_prompt},
        {"role": "user", "content": user_query}
    ]
    
    max_steps = 15
    final_evidence = []
    
    try:
        for _ in range(max_steps):
            response = client.chat.completions.create(
                model="gpt-4o-mini",
                messages=messages,
                tools=TOOLS,
                tool_choice="auto"
            )
            
            message = response.choices[0].message
            messages.append(message)
            
            if not message.tool_calls:
                # The agent finished its reasoning and gave a final answer
                return {
                    "answer": message.content,
                    "citations": ["Pandas Query Engine"],
                    "evidence_rows": final_evidence
                }
                
            for tool_call in message.tool_calls:
                function_name = tool_call.function.name
                args = json.loads(tool_call.function.arguments)
                print(f"Agent called {function_name} with {args}")
                
                tool_result = ""
                if function_name == "list_files":
                    tool_result = list_files()
                elif function_name == "list_sheets":
                    tool_result = list_sheets(args.get("filename", ""))
                elif function_name == "get_schema":
                    tool_result = get_schema(args.get("filename", ""), args.get("sheet_name"))
                elif function_name == "run_csv_query":
                    tool_result = run_csv_query(args.get("filename", ""), args.get("query_code", ""), authorized_company, args.get("sheet_name"))
                    
                    # Intercept the evidence for the frontend UI
                    try:
                        parsed = json.loads(tool_result)
                        if "preview_data" in parsed:
                            final_evidence = parsed["preview_data"]
                    except:
                        pass
                
                messages.append({
                    "role": "tool",
                    "tool_call_id": tool_call.id,
                    "name": function_name,
                    "content": tool_result
                })
                
        return {
            "answer": "The agent timed out or took too many steps to find the data. Please try simplifying your question.",
            "citations": [],
            "evidence_rows": final_evidence
        }
        
    except Exception as e:
        return {
            "answer": f"ERROR executing AI Agent: {str(e)}",
            "citations": [],
            "evidence_rows": []
        }

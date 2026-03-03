import sqlite3
import pandas as pd
conn = sqlite3.connect('quantem_poc.db')
print("--- User afbutt9 ---")
print(pd.read_sql_query("SELECT id, username, client_id, role FROM users WHERE username='afbutt9'", conn))
print("\n--- Assigned Projects ---")
res = conn.execute("SELECT project_id FROM user_projects WHERE user_id=(SELECT id FROM users WHERE username='afbutt9')").fetchall()
print(res)
conn.close()

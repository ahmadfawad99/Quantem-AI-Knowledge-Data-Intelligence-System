from sqlalchemy import create_engine, text
from database import engine

def check_events():
    with engine.connect() as conn:
        result = conn.execute(text("SELECT * FROM timeline_events WHERE project_id = 1"))
        rows = result.fetchall()
        print(f"Found {len(rows)} events for Project 1")
        for row in rows:
            print(row)

if __name__ == "__main__":
    check_events()

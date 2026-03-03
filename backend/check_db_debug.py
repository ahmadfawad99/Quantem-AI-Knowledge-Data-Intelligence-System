
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
import sys
import os

sys.path.append(os.getcwd())

from models.models import Project, ElementalCost

engine = create_engine("sqlite:///quantem_poc.db")
Session = sessionmaker(bind=engine)
db = Session()

try:
    projects = db.query(Project).all()
    print(f"Total projects: {len(projects)}")
    for p in projects:
        print(f"Project: {p.name} (ID: {p.id})")
        costs = db.query(ElementalCost).filter(ElementalCost.project_id == p.id).all()
        print(f"  Elemental Costs: {len(costs)}")
        for c in costs:
            print(f"    - {c.category}: {c.amount}")
except Exception as e:
    print(f"Error: {e}")
finally:
    db.close()

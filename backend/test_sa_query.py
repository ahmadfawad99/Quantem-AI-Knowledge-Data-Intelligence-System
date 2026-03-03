from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
import models.models as models

engine = create_engine('sqlite:///quantem_poc.db')
Session = sessionmaker(bind=engine)
db = Session()

user = db.query(models.User).filter_by(username='afbutt9').first()

# Test the query exactly as written in main.py
query = db.query(models.Project).outerjoin(models.user_projects).filter(
    (models.Project.client_id == user.client_id) | 
    (models.user_projects.c.user_id == user.id)
)

print(str(query.statement.compile(compile_kwargs={"literal_binds": True})))
print("\nResults:", query.all())

from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
import models.models as models

engine = create_engine('sqlite:///quantem_poc.db')
Session = sessionmaker(bind=engine)
db = Session()

current_user = db.query(models.User).filter_by(username='afbutt9').first()
print('Current User:', current_user.username, 'ID:', current_user.id, 'ClientID:', current_user.client_id)

query = db.query(models.Project)
query = query.outerjoin(models.user_projects).filter(
    (models.Project.client_id == current_user.client_id) | 
    (models.user_projects.c.user_id == current_user.id)
)

projects = query.all()
print('Projects returned:', projects)
for p in projects:
    print('  - Project', p.id, p.name)


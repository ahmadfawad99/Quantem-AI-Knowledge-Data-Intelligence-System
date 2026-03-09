import os
from dotenv import load_dotenv
load_dotenv()

from fastapi import FastAPI, Depends, HTTPException, status, Security
from fastapi.security import OAuth2PasswordBearer, OAuth2PasswordRequestForm
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy.orm import Session
from pydantic import BaseModel
from typing import List, Optional
import models.models as models
from auth import verify_password, create_access_token, get_password_hash, ACCESS_TOKEN_EXPIRE_MINUTES
from database import SessionLocal, engine
import auth
from datetime import timedelta
from jose import JWTError, jwt
import datetime

# Create tables
models.Base.metadata.create_all(bind=engine)

app = FastAPI(title="Quantem Portal API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"], # For POC simplicity
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

oauth2_scheme = OAuth2PasswordBearer(tokenUrl="token")

# Pydantic Schemas
class ClientBase(BaseModel):
    name: str
    logo_url: Optional[str] = None

class ClientCreate(ClientBase):
    pass

class ClientUpdate(ClientBase):
    is_active: Optional[int] = 1

class ProjectBase(BaseModel):
    name: str
    location: Optional[str] = None
    stage: str
    description: Optional[str] = None
    internal_reference: Optional[str] = None
    client_facing_notes: Optional[str] = None
    total_forecast: float
    approved_budget: float
    spend_to_date: float
    total_contingency: float
    contingency_remaining: float
    planned_start_date: Optional[datetime.datetime] = None
    planned_finish_date: Optional[datetime.datetime] = None
    actual_start_date: Optional[datetime.datetime] = None
    actual_finish_date: Optional[datetime.datetime] = None

class ProjectCreate(ProjectBase):
    client_id: int
    user_ids: Optional[List[int]] = []

class ProjectUpdate(ProjectBase):
    user_ids: Optional[List[int]] = []

class ProjectOwnerUpdate(BaseModel):
    description: Optional[str] = None
    internal_reference: Optional[str] = None
    client_facing_notes: Optional[str] = None

class UserBase(BaseModel):
    username: str
    role: str # Quantem_Admin, Company_Owner, Project_Owner, Project_Assistant, Client_User
    client_id: Optional[int] = None
    email: Optional[str] = None
    first_name: Optional[str] = None
    last_name: Optional[str] = None

class UserCreate(UserBase):
    password: Optional[str] = None
    project_ids: Optional[List[int]] = []

class UserOnboard(BaseModel):
    first_name: str
    last_name: str
    password: str

class UserUpdate(BaseModel):
    username: Optional[str] = None
    email: Optional[str] = None
    first_name: Optional[str] = None
    last_name: Optional[str] = None
    role: Optional[str] = None
    client_id: Optional[int] = None
    is_active: Optional[int] = None
    password: Optional[str] = None
    project_ids: Optional[List[int]] = []

class ContactBase(BaseModel):
    name: str
    role: str
    email: str
    phone: str

class ContactCreate(ContactBase):
    pass

class ElementalCostBase(BaseModel):
    category: str
    amount: float

class ElementalCostCreate(ElementalCostBase):
    pass

class ReportBase(BaseModel):
    title: str
    file_path: str
    report_type: str
    size_mb: float

class ReportCreate(ReportBase):
    project_id: int

class MarketReportBase(BaseModel):
    title: str
    report_type: str
    quarter: str
    file_path: str
    is_featured: Optional[int] = 0

class MarketReportCreate(MarketReportBase):
    pass

class TimelineEventBase(BaseModel):
    date: datetime.datetime
    type: str # MATERIAL_DELIVERY, MILESTONE, DELAY, INSPECTION
    title: str
    description: Optional[str] = None
    material: Optional[str] = None
    quantity: Optional[str] = None

class TimelineEventCreate(TimelineEventBase):
    pass

class ChatRequest(BaseModel):
    query: str

# Helper for Activity Logging
def log_activity(db: Session, user_id: int, action: str, details: str, project_id: int = None):
    log = models.ActivityLog(user_id=user_id, action=action, details=details, project_id=project_id)
    db.add(log)
    db.commit()

# Dependency
def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()

async def get_current_user(token: str = Depends(oauth2_scheme), db: Session = Depends(get_db)):
    credentials_exception = HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Could not validate credentials",
        headers={"WWW-Authenticate": "Bearer"},
    )
    try:
        payload = jwt.decode(token, auth.SECRET_KEY, algorithms=[auth.ALGORITHM])
        username: str = payload.get("sub")
        client_id: int = payload.get("client_id")
        role: str = payload.get("role")
        if username is None:
            print("Token Validation Error: Username (sub) is None")
            raise credentials_exception
        token_data = auth.TokenData(username=username, client_id=client_id, role=role)
    except JWTError as e:
        print(f"Token Validation Error: JWT Decode Exception - {str(e)}")
        raise credentials_exception
    user = db.query(models.User).filter(models.User.username == token_data.username).first()
    if user is None:
        print(f"Token Validation Error: User '{token_data.username}' not found in DB")
        raise credentials_exception
    return user

@app.post("/token", response_model=auth.Token)
async def login_for_access_token(db: Session = Depends(get_db), form_data: OAuth2PasswordRequestForm = Depends()):
    user = db.query(models.User).filter(models.User.username == form_data.username).first()
    if not user or not verify_password(form_data.password, user.hashed_password):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect username or password",
            headers={"WWW-Authenticate": "Bearer"},
        )
    access_token_expires = timedelta(minutes=auth.ACCESS_TOKEN_EXPIRE_MINUTES)
    client_name = user.client.name if user.client else None
    access_token = create_access_token(
        data={"sub": user.username, "client_id": user.client_id, "role": user.role, "client_name": client_name}, 
        expires_delta=access_token_expires
    )
    return {
        "access_token": access_token, 
        "token_type": "bearer",
        "requires_password_change": user.requires_password_change == 1
    }

@app.post("/users/me/onboard")
def onboard_user(data: UserOnboard, current_user: models.User = Depends(get_current_user), db: Session = Depends(get_db)):
    db_user = db.query(models.User).filter(models.User.id == current_user.id).first()
    if not db_user:
        raise HTTPException(status_code=404)
    db_user.hashed_password = get_password_hash(data.password)
    db_user.first_name = data.first_name
    db_user.last_name = data.last_name
    db_user.requires_password_change = 0
    db.commit()
    log_activity(db, current_user.id, "User Onboarding", f"User {current_user.username} completed onboarding.")
    return {"status": "success"}

@app.get("/projects")
def get_projects(current_user: models.User = Depends(get_current_user), db: Session = Depends(get_db)):
    query = db.query(models.Project)
    if current_user.role == "Client_User":
        # Can see projects in their company OR projects explicitly assigned to them
        query = query.outerjoin(models.user_projects).filter(
            (models.Project.client_id == current_user.client_id) | 
            (models.user_projects.c.user_id == current_user.id)
        )
    elif current_user.role in ["Company_Owner", "Project_Owner", "Project_Assistant"]: # Management roles
        query = query.join(models.user_projects).filter(models.user_projects.c.user_id == current_user.id)
    
    projects = query.all()
    return [
        {
            "id": p.id,
            "name": p.name,
            "client_name": p.client.name,
            "stage": p.stage,
            "approved_budget": p.approved_budget,
            "total_forecast": p.total_forecast,
            "spend_to_date": p.spend_to_date,
            "contingency_remaining": p.contingency_remaining,
            "planned_start_date": p.planned_start_date.isoformat() if p.planned_start_date else None,
            "planned_finish_date": p.planned_finish_date.isoformat() if p.planned_finish_date else None,
            "last_updated": p.last_updated,
            "assigned_users": [u.id for u in p.assigned_users]
        } for p in projects
    ]

@app.get("/dashboard/stats")
def get_dashboard_stats(current_user: models.User = Depends(get_current_user), db: Session = Depends(get_db)):
    query = db.query(models.Project)
    if current_user.role == "Client_User":
        query = query.outerjoin(models.user_projects).filter(
            (models.Project.client_id == current_user.client_id) | 
            (models.user_projects.c.user_id == current_user.id)
        )
    elif current_user.role in ["Company_Owner", "Project_Owner", "Project_Assistant"]:
        query = query.join(models.user_projects).filter(models.user_projects.c.user_id == current_user.id)
    
    projects = query.all()
    project_ids = [p.id for p in projects]
    
    active_projects = len(projects)
    total_value = sum(p.approved_budget for p in projects if p.approved_budget)
    
    # Reports count
    reports_count = db.query(models.Report).filter(models.Report.project_id.in_(project_ids)).count() if project_ids else 0
    
    # Team Size logic: Count unique project contacts across these projects
    team_size = 0
    if project_ids:
        team_size = db.query(models.ProjectContact).filter(
            models.ProjectContact.project_id.in_(project_ids),
            models.ProjectContact.is_deleted == 0
        ).with_entities(models.ProjectContact.name).distinct().count()

    return {
        "active_projects": active_projects,
        "total_value": f"£{total_value/1e6:.1f}M" if total_value >= 1e6 else f"£{total_value:,.0f}",
        "reports": reports_count,
        "team_size": team_size
    }

@app.get("/projects/{project_id}")
def get_project_detail(project_id: int, current_user: models.User = Depends(get_current_user), db: Session = Depends(get_db)):
    query = db.query(models.Project).filter(models.Project.id == project_id)
    if current_user.role == "Client_User":
        query = query.outerjoin(models.user_projects).filter(
            (models.Project.client_id == current_user.client_id) | 
            (models.user_projects.c.user_id == current_user.id)
        )
    elif current_user.role in ["Company_Owner", "Project_Owner", "Project_Assistant"]: # Management roles
        query = query.join(models.user_projects).filter(models.user_projects.c.user_id == current_user.id)
    
    project = query.first()
    if not project:
        raise HTTPException(status_code=404, detail="Project not found or access denied")
    
    return {
        "id": project.id,
        "name": project.name,
        "location": project.location,
        "stage": project.stage,
        "description": project.description,
        "internal_reference": project.internal_reference,
        "client_facing_notes": project.client_facing_notes,
        "total_forecast": project.total_forecast,
        "approved_budget": project.approved_budget,
        "spend_to_date": project.spend_to_date,
        "total_contingency": project.total_contingency,
        "contingency_remaining": project.contingency_remaining,
        "planned_start_date": project.planned_start_date.isoformat() if project.planned_start_date else None,
        "planned_finish_date": project.planned_finish_date.isoformat() if project.planned_finish_date else None,
        "actual_start_date": project.actual_start_date.isoformat() if project.actual_start_date else None,
        "actual_finish_date": project.actual_finish_date.isoformat() if project.actual_finish_date else None,
        "last_updated": project.last_updated.isoformat() if project.last_updated else None,
        "last_updated_by": project.last_updated_by,
        "elemental_costs": [{"category": ec.category, "amount": ec.amount} for ec in project.elemental_costs],
        "contingency_logs": [{"event": cl.event, "amount": cl.amount, "date": cl.date.isoformat() if cl.date else None} for cl in project.contingency_logs],
        "contacts": [{"id": c.id, "name": c.name, "role": c.role, "email": c.email, "phone": c.phone} for c in project.contacts if not c.is_deleted],
        "reports": [{"id": r.id, "title": r.title, "file_path": r.file_path, "report_type": r.report_type, "size_mb": r.size_mb, "created_at": r.created_at.isoformat() if r.created_at else None} for r in project.reports],
        "stage_history": [{"stage": sh.stage, "changed_by": sh.changed_by, "timestamp": sh.timestamp.isoformat() if sh.timestamp else None} for sh in project.stage_history],
        "timeline_events": [{"id": te.id, "date": te.date.isoformat() if te.date else None, "type": te.type, "title": te.title, "description": te.description, "material": te.material, "quantity": te.quantity} for te in project.timeline_events],
        "activity_logs": [{"id": al.id, "action": al.action, "details": al.details, "user_id": al.user_id, "timestamp": al.timestamp.isoformat() if al.timestamp else None} for al in db.query(models.ActivityLog).filter(models.ActivityLog.project_id == project_id).order_by(models.ActivityLog.timestamp.desc()).limit(15).all()],
        "assigned_users": [u.id for u in project.assigned_users]
    }

# --- ADMIN ENDPOINTS ---
@app.post("/admin/clients")
def create_client(client: ClientCreate, current_user: models.User = Depends(get_current_user), db: Session = Depends(get_db)):
    if current_user.role != "Quantem_Admin": raise HTTPException(status_code=403, detail="Quantem_Admin role required")
    
    existing = db.query(models.Client).filter(models.Client.name == client.name).first()
    if existing:
        raise HTTPException(status_code=400, detail=f"Company '{client.name}' already exists.")

    db_client = models.Client(**client.dict())
    db.add(db_client)
    db.commit()
    db.refresh(db_client)
    log_activity(db, current_user.id, "Create Client", f"Created company {client.name}")
    return db_client

@app.post("/admin/projects")
def create_project(project: ProjectCreate, current_user: models.User = Depends(get_current_user), db: Session = Depends(get_db)):
    if current_user.role != "Quantem_Admin": raise HTTPException(status_code=403, detail="Quantem_Admin role required")
    
    project_data = project.dict(exclude={"user_ids"})
    db_project = models.Project(**project_data, last_updated_by=current_user.username)
    
    if project.user_ids:
        users = db.query(models.User).filter(models.User.id.in_(project.user_ids)).all()
        db_project.assigned_users = users
        
    db.add(db_project)
    db.commit()
    db.refresh(db_project)
    log_activity(db, current_user.id, "Create Project", f"Created project {project.name}", db_project.id)
    return db_project

@app.put("/admin/projects/{project_id}")
def update_project(project_id: int, project: ProjectUpdate, current_user: models.User = Depends(get_current_user), db: Session = Depends(get_db)):
    if current_user.role not in ["Quantem_Admin", "Company_Owner", "Project_Owner"]: raise HTTPException(status_code=403, detail="Insufficient permissions")
    db_project = db.query(models.Project).filter(models.Project.id == project_id).first()
    if not db_project: raise HTTPException(status_code=404)

    # Project-level permission check
    if current_user.role in ["Company_Owner", "Project_Owner"]:
        is_assigned = any(u.id == current_user.id for u in db_project.assigned_users)
        if not is_assigned: raise HTTPException(status_code=403, detail="User not assigned to this project")
    
    old_stage = db_project.stage
    project_data = project.dict(exclude_unset=True)
    if "user_ids" in project_data:
        users = db.query(models.User).filter(models.User.id.in_(project_data.pop("user_ids"))).all()
        db_project.assigned_users = users

    for key, value in project_data.items():
        setattr(db_project, key, value)
    
    db_project.last_updated_by = current_user.username
    if old_stage != project.stage:
        history = models.StageHistory(project_id=project_id, stage=project.stage, changed_by=current_user.username)
        db.add(history)
    
    db.commit()
    log_activity(db, current_user.id, "Update Project", f"Admin updated financial/core data", project_id)
    return db_project

@app.get("/admin/clients")
def get_all_clients(current_user: models.User = Depends(get_current_user), db: Session = Depends(get_db)):
    if current_user.role not in ["Quantem_Admin", "Company_Owner"]: raise HTTPException(status_code=403, detail="Admin or Manager role required")
    return db.query(models.Client).all()

@app.put("/admin/clients/{client_id}")
def update_client(client_id: int, client: ClientUpdate, current_user: models.User = Depends(get_current_user), db: Session = Depends(get_db)):
    if current_user.role != "Quantem_Admin": raise HTTPException(status_code=403, detail="Quantem_Admin role required")
    db_client = db.query(models.Client).filter(models.Client.id == client_id).first()
    if not db_client: raise HTTPException(status_code=404)
    for key, value in client.dict().items():
        setattr(db_client, key, value)
    db.commit()
    log_activity(db, current_user.id, "Update Client", f"Updated company {db_client.name}")
    return db_client

@app.get("/admin/users")
def get_all_users(current_user: models.User = Depends(get_current_user), db: Session = Depends(get_db)):
    if current_user.role not in ["Quantem_Admin", "Company_Owner"]: raise HTTPException(status_code=403, detail="Admin or Manager role required")
    users = db.query(models.User).all()
    # Mask passwords
    return [{
        "id": u.id, 
        "username": u.username, 
        "first_name": u.first_name,
        "last_name": u.last_name,
        "email": u.email,
        "role": u.role, 
        "client_id": u.client_id, 
        "is_active": u.is_active, 
        "requires_password_change": u.requires_password_change,
        "client_name": u.client.name if u.client else "Quantem",
        "assigned_projects": [p.id for p in u.assigned_projects]
    } for u in users]

@app.post("/admin/users")
def create_user(user: UserCreate, current_user: models.User = Depends(get_current_user), db: Session = Depends(get_db)):
    if current_user.role != "Quantem_Admin": raise HTTPException(status_code=403, detail="Quantem_Admin role required")
    if db.query(models.User).filter(models.User.username == user.username).first():
        raise HTTPException(status_code=400, detail="Username already exists")
    
    import secrets
    import string
    # Auto-generate password if not given
    temp_password = user.password if user.password else ''.join(secrets.choice(string.ascii_letters + string.digits) for i in range(10))
    
    db_user = models.User(
        username=user.username,
        email=user.email,
        first_name=user.first_name,
        last_name=user.last_name,
        role=user.role,
        client_id=user.client_id,
        hashed_password=get_password_hash(temp_password),
        requires_password_change=1
    )
    
    # Associate projects if provided
    if user.project_ids:
        projects = db.query(models.Project).filter(models.Project.id.in_(user.project_ids)).all()
        db_user.assigned_projects = projects

    db.add(db_user)
    db.commit()
    db.refresh(db_user)
    
    # Send email
    email_sent = False
    try:
        from email_service import send_onboarding_email
        if user.email:
            email_sent = send_onboarding_email(user.email, user.first_name, user.last_name, user.username, temp_password)
    except Exception as e:
        print(f"Error sending email: {e}")
        
    log_activity(db, current_user.id, "Create User", f"Created user {user.username}")
    return {"status": "success", "email_sent": email_sent}

@app.put("/admin/users/{user_id}")
def update_user_admin(user_id: int, user: UserUpdate, current_user: models.User = Depends(get_current_user), db: Session = Depends(get_db)):
    if current_user.role != "Quantem_Admin": raise HTTPException(status_code=403, detail="Quantem_Admin role required")
    db_user = db.query(models.User).filter(models.User.id == user_id).first()
    if not db_user: raise HTTPException(status_code=404)
    
    user_data = user.dict(exclude_unset=True)
    if "project_ids" in user_data:
        projects = db.query(models.Project).filter(models.Project.id.in_(user_data.pop("project_ids"))).all()
        db_user.assigned_projects = projects

    if "password" in user_data:
        new_pw = user_data.pop("password")
        if new_pw:
            db_user.hashed_password = get_password_hash(new_pw)
            db_user.requires_password_change = 0

    for key, value in user_data.items():
        setattr(db_user, key, value)
    db.commit()
    log_activity(db, current_user.id, "Update User", f"Modified user {db_user.username}")
    return {"status": "success"}

@app.delete("/admin/users/{user_id}")
def delete_user(user_id: int, current_user: models.User = Depends(get_current_user), db: Session = Depends(get_db)):
    if current_user.role != "Quantem_Admin": raise HTTPException(status_code=403, detail="Quantem_Admin role required")
    db_user = db.query(models.User).filter(models.User.id == user_id).first()
    if not db_user: raise HTTPException(status_code=404)
    if db_user.id == current_user.id: raise HTTPException(status_code=400, detail="Cannot delete your own account")
    
    # Remove from relationship table first
    db_user.assigned_projects = []
    
    db.delete(db_user)
    db.commit()
    log_activity(db, current_user.id, "Delete User", f"Deleted user {db_user.username}")
    return {"status": "success"}

@app.post("/admin/users/{user_id}/resend-email")
def resend_user_email(user_id: int, current_user: models.User = Depends(get_current_user), db: Session = Depends(get_db)):
    if current_user.role != "Quantem_Admin": raise HTTPException(status_code=403, detail="Quantem_Admin role required")
    db_user = db.query(models.User).filter(models.User.id == user_id).first()
    if not db_user: raise HTTPException(status_code=404)
    if not db_user.email: raise HTTPException(status_code=400, detail="User has no email address")

    import secrets
    import string
    # Auto-generate new password
    temp_password = ''.join(secrets.choice(string.ascii_letters + string.digits) for i in range(10))
    db_user.hashed_password = get_password_hash(temp_password)
    db_user.requires_password_change = 1
    db.commit()
    
    # Send email
    email_sent = False
    try:
        from email_service import send_onboarding_email
        email_sent = send_onboarding_email(db_user.email, db_user.first_name, db_user.last_name, db_user.username, temp_password)
    except Exception as e:
        print(f"Error sending email: {e}")

    log_activity(db, current_user.id, "Resend Onboarding", f"Resent onboarding email to {db_user.username}")
    return {"status": "success", "email_sent": email_sent}

# --- ADMIN GRAPH INGESTION ENDPOINTS ---
@app.post("/admin/projects/{project_id}/timeline")
def add_timeline_event(project_id: int, event: TimelineEventCreate, current_user: models.User = Depends(get_current_user), db: Session = Depends(get_db)):
    if current_user.role not in ["Quantem_Admin", "Company_Owner", "Project_Owner"]: raise HTTPException(status_code=403, detail="Insufficient permissions")
    db_project = db.query(models.Project).filter(models.Project.id == project_id).first()
    if not db_project: raise HTTPException(status_code=404, detail="Project not found")

    if current_user.role in ["Company_Owner", "Project_Owner"] and not any(u.id == current_user.id for u in db_project.assigned_users):
        raise HTTPException(status_code=403, detail="User not assigned to this project")

    db_event = models.TimelineEvent(**event.dict(), project_id=project_id)
    db.add(db_event)
    db.commit()
    log_activity(db, current_user.id, "Add Timeline Event", f"Admin added {event.title} to timeline", project_id)
    return {"status": "success", "event_id": db_event.id}

@app.post("/admin/projects/{project_id}/elemental-costs")
def set_elemental_costs(project_id: int, costs: List[ElementalCostCreate], current_user: models.User = Depends(get_current_user), db: Session = Depends(get_db)):
    if current_user.role not in ["Quantem_Admin", "Company_Owner", "Project_Owner"]: raise HTTPException(status_code=403, detail="Insufficient permissions")
    db_project = db.query(models.Project).filter(models.Project.id == project_id).first()
    if not db_project: raise HTTPException(status_code=404, detail="Project not found")

    if current_user.role in ["Company_Owner", "Project_Owner"] and not any(u.id == current_user.id for u in db_project.assigned_users):
        raise HTTPException(status_code=403, detail="User not assigned to this project")

    # Clear existing costs for the project
    db.query(models.ElementalCost).filter(models.ElementalCost.project_id == project_id).delete()
    
    # Add new costs
    for cost in costs:
        db_cost = models.ElementalCost(**cost.dict(), project_id=project_id)
        db.add(db_cost)
        
    db.commit()
    log_activity(db, current_user.id, "Update Elemental Costs", f"Admin updated elemental cost breakdown", project_id)
    return {"status": "success", "message": f"Updated {len(costs)} categories"}

@app.delete("/admin/projects/{project_id}/timeline/{event_id}")
def delete_timeline_event(project_id: int, event_id: int, current_user: models.User = Depends(get_current_user), db: Session = Depends(get_db)):
    if current_user.role not in ["Quantem_Admin", "Company_Owner", "Project_Owner"]: raise HTTPException(status_code=403, detail="Insufficient permissions")
    
    db_project = db.query(models.Project).filter(models.Project.id == project_id).first()
    if current_user.role in ["Company_Owner", "Project_Owner"] and db_project and not any(u.id == current_user.id for u in db_project.assigned_users):
        raise HTTPException(status_code=403, detail="User not assigned to this project")
        
    db_event = db.query(models.TimelineEvent).filter(models.TimelineEvent.id == event_id, models.TimelineEvent.project_id == project_id).first()
    if not db_event: raise HTTPException(status_code=404, detail="Event not found")
    
    db.delete(db_event)
    db.commit()
    log_activity(db, current_user.id, "Delete Timeline Event", f"Admin removed event {event_id}", project_id)
    return {"status": "success"}

# --- OWNER ENDPOINTS ---
@app.put("/owner/projects/{project_id}/profile")
def update_project_profile(project_id: int, profile: ProjectOwnerUpdate, current_user: models.User = Depends(get_current_user), db: Session = Depends(get_db)):
    if current_user.role not in ["Quantem_Admin", "Company_Owner", "Project_Owner", "Project_Assistant"]: 
        raise HTTPException(status_code=403, detail="Insufficient permissions")
    
    db_project = db.query(models.Project).filter(models.Project.id == project_id).first()
    if not db_project: raise HTTPException(status_code=404)
        
    if current_user.role in ["Company_Owner", "Project_Owner", "Project_Assistant"]:
        if not any(u.id == current_user.id for u in db_project.assigned_users):
            raise HTTPException(status_code=403, detail="User not assigned to this project")
    
    for key, value in profile.dict(exclude_unset=True).items():
        setattr(db_project, key, value)
    
    db_project.last_updated_by = f"{current_user.username} ({current_user.role})"
    db.commit()
    log_activity(db, current_user.id, "Update Profile", f"User updated project metadata", project_id)
    return {"status": "success"}

@app.post("/owner/projects/{project_id}/contacts")
def add_contact(project_id: int, contact: ContactCreate, current_user: models.User = Depends(get_current_user), db: Session = Depends(get_db)):
    if current_user.role not in ["Quantem_Admin", "Company_Owner", "Project_Owner", "Project_Assistant"]: 
        raise HTTPException(status_code=403, detail="Insufficient permissions")
    
    db_project = db.query(models.Project).filter(models.Project.id == project_id).first()
    if not db_project: raise HTTPException(status_code=404)
        
    if current_user.role in ["Company_Owner", "Project_Owner", "Project_Assistant"]:
        if not any(u.id == current_user.id for u in db_project.assigned_users):
            raise HTTPException(status_code=403, detail="User not assigned to this project")
    
    db_contact = models.ProjectContact(**contact.dict(), project_id=project_id)
    db.add(db_contact)
    db.commit()
    log_activity(db, current_user.id, "Add Contact", f"User added contact {contact.name}", project_id)
    return {"status": "success"}

@app.post("/owner/projects/{project_id}/reports")
def add_report(project_id: int, report: ReportCreate, current_user: models.User = Depends(get_current_user), db: Session = Depends(get_db)):
    if current_user.role not in ["Quantem_Admin", "Company_Owner", "Project_Owner", "Project_Assistant"]:
        raise HTTPException(status_code=403, detail="Insufficient permissions")
    
    db_project = db.query(models.Project).filter(models.Project.id == project_id).first()
    if not db_project: raise HTTPException(status_code=404)
        
    if current_user.role in ["Company_Owner", "Project_Owner", "Project_Assistant"]:
        if not any(u.id == current_user.id for u in db_project.assigned_users):
            raise HTTPException(status_code=403, detail="User not assigned to this project")
    
    # Ensure project_id matches if provided in body, or use URL param
    report_data = report.dict()
    report_data["project_id"] = project_id
    
    db_report = models.Report(**report_data)
    db.add(db_report)
    db.commit()
    log_activity(db, current_user.id, "Add Report", f"User added report {report.title}", project_id)
    return {"status": "success"}

# --- CLIENT INTERACTIVITY ---
@app.post("/clients/me/favourites/{project_id}")
def toggle_favourite(project_id: int, current_user: models.User = Depends(get_current_user), db: Session = Depends(get_db)):
    fav = db.query(models.UserFavourite).filter(models.UserFavourite.user_id == current_user.id, models.UserFavourite.project_id == project_id).first()
    if fav:
        db.delete(fav)
        action = "Unfavourite"
    else:
        db_fav = models.UserFavourite(user_id=current_user.id, project_id=project_id)
        db.add(db_fav)
        action = "Favourite"
    db.commit()
    return {"action": action}

@app.post("/clients/me/downloads/{report_id}")
def log_download(report_id: int, current_user: models.User = Depends(get_current_user), db: Session = Depends(get_db)):
    log = models.DownloadLog(user_id=current_user.id, report_id=report_id)
    db.add(log)
    db.commit()
    return {"status": "logged"}

@app.get("/market-reports")
def get_market_reports(current_user: models.User = Depends(get_current_user), db: Session = Depends(get_db)):
    reports = db.query(models.MarketReport).all()
    return reports

@app.post("/admin/market-reports")
def create_market_report(report: MarketReportCreate, current_user: models.User = Depends(get_current_user), db: Session = Depends(get_db)):
    if current_user.role != "Quantem_Admin": raise HTTPException(status_code=403, detail="Quantem_Admin role required")
    db_report = models.MarketReport(**report.dict())
    db.add(db_report)
    db.commit()
    db.refresh(db_report)
    log_activity(db, current_user.id, "Create Market Report", f"Added market intelligence: {report.title}")
    return db_report

@app.delete("/admin/market-reports/{report_id}")
def delete_market_report(report_id: int, current_user: models.User = Depends(get_current_user), db: Session = Depends(get_db)):
    if current_user.role != "Quantem_Admin": raise HTTPException(status_code=403, detail="Quantem_Admin role required")
    db_report = db.query(models.MarketReport).filter(models.MarketReport.id == report_id).first()
    if not db_report: raise HTTPException(status_code=404)
    db.delete(db_report)
    db.commit()
    log_activity(db, current_user.id, "Delete Market Report", f"Deleted market intelligence ID {report_id}")
    return {"status": "success"}

@app.delete("/admin/reports/{report_id}")
def delete_project_report(report_id: int, current_user: models.User = Depends(get_current_user), db: Session = Depends(get_db)):
    # Need to check permissions - Admin or project owners
    db_report = db.query(models.Report).filter(models.Report.id == report_id).first()
    if not db_report: raise HTTPException(status_code=404)
    
    db_project = db.query(models.Project).filter(models.Project.id == db_report.project_id).first()
    if current_user.role != "Quantem_Admin":
        if not any(u.id == current_user.id for u in db_project.assigned_users):
            raise HTTPException(status_code=403, detail="Insufficient permissions")

    db.delete(db_report)
    db.commit()
    log_activity(db, current_user.id, "Delete Project Report", f"Deleted report {db_report.title} from project {db_report.project_id}", db_report.project_id)
    return {"status": "success"}

# --- AI ASSISTANT ENDPOINTS (LOCAL RAG) ---
@app.post("/admin/index-data")
def trigger_data_ingestion(current_user: models.User = Depends(get_current_user)):
    """Admin only endpoint to read the CSV and build the ChromaDB vector index."""
    if current_user.role != "Quantem_Admin": 
        raise HTTPException(status_code=403, detail="Only Admins can re-index data.")
    
    import ai_engine
    result = ai_engine.ingest_csv_data()
    return result

@app.post("/api/chat")
def chat_with_assistant(request: ChatRequest, current_user: models.User = Depends(get_current_user)):
    """Secure endpoint where users can ask questions about the data they have access to."""
    import ai_engine
    
    # 1. Determine User's Data Scope (RBAC)
    authorized_company = None
    if current_user.role != "Quantem_Admin":
        if current_user.client:
            authorized_company = current_user.client.name
        else:
            return {"answer": "You do not belong to a valid client company to query this data.", "citations": []}
    
    # 2. Call the deterministic Data Analyst Agent
    result = ai_engine.generate_deterministic_answer(
        user_query=request.query, 
        authorized_company=authorized_company
    )
    
    return result

@app.get("/")
def read_root():
    return {"message": "Quantem Digital Enablement API is running"}

from sqlalchemy import Column, Integer, String, Float, ForeignKey, DateTime, JSON, Table
from sqlalchemy.orm import relationship
from sqlalchemy.ext.declarative import declarative_base
import datetime

Base = declarative_base()

user_projects = Table('user_projects', Base.metadata,
    Column('user_id', Integer, ForeignKey('users.id')),
    Column('project_id', Integer, ForeignKey('projects.id'))
)

class Client(Base):
    __tablename__ = "clients"
    id = Column(Integer, primary_key=True, index=True)
    name = Column(String, unique=True, index=True)
    logo_url = Column(String, nullable=True)
    is_active = Column(Integer, default=1) # 1 for active, 0 for inactive
    created_at = Column(DateTime, default=datetime.datetime.utcnow)
    
    projects = relationship("Project", back_populates="client")
    users = relationship("User", back_populates="client")

class User(Base):
    __tablename__ = "users"
    id = Column(Integer, primary_key=True, index=True)
    client_id = Column(Integer, ForeignKey("clients.id"), nullable=True) # Null for Global Admin
    username = Column(String, unique=True, index=True)
    email = Column(String, nullable=True)
    first_name = Column(String, nullable=True)
    last_name = Column(String, nullable=True)
    hashed_password = Column(String)
    role = Column(String, default="client") # Quantem_Admin, Company_Owner, Client_User
    is_active = Column(Integer, default=1)
    requires_password_change = Column(Integer, default=0) # 1 for True, 0 for False
    
    client = relationship("Client", back_populates="users")
    favourites = relationship("UserFavourite", back_populates="user")
    assigned_projects = relationship("Project", secondary=user_projects, back_populates="assigned_users")

class Project(Base):
    __tablename__ = "projects"
    id = Column(Integer, primary_key=True, index=True)
    client_id = Column(Integer, ForeignKey("clients.id"))
    name = Column(String, index=True)
    location = Column(String, nullable=True)
    stage = Column(String)  # RIBA/Quantem Stage: e.g., "Tender", "Construction"
    description = Column(String, nullable=True)
    internal_reference = Column(String, nullable=True)
    client_facing_notes = Column(String, nullable=True)
    total_forecast = Column(Float)
    approved_budget = Column(Float)
    spend_to_date = Column(Float)
    total_contingency = Column(Float)
    contingency_remaining = Column(Float)
    
    # New Duration Fields
    planned_start_date = Column(DateTime, nullable=True)
    planned_finish_date = Column(DateTime, nullable=True)
    actual_start_date = Column(DateTime, nullable=True)
    actual_finish_date = Column(DateTime, nullable=True)
    
    last_updated = Column(DateTime, default=datetime.datetime.utcnow, onupdate=datetime.datetime.utcnow)
    last_updated_by = Column(String, nullable=True) # Role/Name for governance strip
    
    client = relationship("Client", back_populates="projects")
    elemental_costs = relationship("ElementalCost", back_populates="project")
    reports = relationship("Report", back_populates="project")
    contacts = relationship("ProjectContact", back_populates="project")
    contingency_logs = relationship("ContingencyLog", back_populates="project")
    stage_history = relationship("StageHistory", back_populates="project")
    timeline_events = relationship("TimelineEvent", back_populates="project")
    assigned_users = relationship("User", secondary=user_projects, back_populates="assigned_projects")

class TimelineEvent(Base):
    __tablename__ = "timeline_events"
    id = Column(Integer, primary_key=True, index=True)
    project_id = Column(Integer, ForeignKey("projects.id"))
    date = Column(DateTime)
    type = Column(String) # MATERIAL_DELIVERY, MILESTONE, DELAY, INSPECTION
    title = Column(String)
    description = Column(String, nullable=True)
    material = Column(String, nullable=True)
    quantity = Column(String, nullable=True)
    
    project = relationship("Project", back_populates="timeline_events")

class ElementalCost(Base):
    __tablename__ = "elemental_costs"
    id = Column(Integer, primary_key=True, index=True)
    project_id = Column(Integer, ForeignKey("projects.id"))
    category = Column(String)  # RICS: Substructure, Superstructure, etc.
    amount = Column(Float)
    
    project = relationship("Project", back_populates="elemental_costs")

class ContingencyLog(Base):
    __tablename__ = "contingency_logs"
    id = Column(Integer, primary_key=True, index=True)
    project_id = Column(Integer, ForeignKey("projects.id"))
    event = Column(String) # e.g., "RFI Change"
    amount = Column(Float)
    date = Column(DateTime, default=datetime.datetime.utcnow)
    
    project = relationship("Project", back_populates="contingency_logs")

class Report(Base):
    __tablename__ = "reports"
    id = Column(Integer, primary_key=True, index=True)
    project_id = Column(Integer, ForeignKey("projects.id"))
    title = Column(String)
    file_path = Column(String)
    report_type = Column(String) # Cost Report, Archive, etc.
    size_mb = Column(Float)
    created_at = Column(DateTime, default=datetime.datetime.utcnow)
    
    project = relationship("Project", back_populates="reports")

class MarketReport(Base):
    __tablename__ = "market_reports"
    id = Column(Integer, primary_key=True, index=True)
    title = Column(String)
    report_type = Column(String) # e.g., "RICS Monitor", "Gleeds Report", "Sector Analysis"
    quarter = Column(String) # e.g., "Q1 2026"
    file_path = Column(String)
    is_featured = Column(Integer, default=0)
    created_at = Column(DateTime, default=datetime.datetime.utcnow)

class ProjectContact(Base):
    __tablename__ = "project_contacts"
    id = Column(Integer, primary_key=True, index=True)
    project_id = Column(Integer, ForeignKey("projects.id"))
    name = Column(String)
    role = Column(String) # QS, PM
    email = Column(String)
    phone = Column(String)
    is_deleted = Column(Integer, default=0)
    
    project = relationship("Project", back_populates="contacts")

class ActivityLog(Base):
    __tablename__ = "activity_logs"
    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"))
    project_id = Column(Integer, ForeignKey("projects.id"), nullable=True)
    action = Column(String) # e.g., "Create Project", "Update Notes"
    details = Column(String)
    timestamp = Column(DateTime, default=datetime.datetime.utcnow)

class StageHistory(Base):
    __tablename__ = "stage_history"
    id = Column(Integer, primary_key=True, index=True)
    project_id = Column(Integer, ForeignKey("projects.id"))
    stage = Column(String)
    changed_by = Column(String)
    timestamp = Column(DateTime, default=datetime.datetime.utcnow)
    
    project = relationship("Project", back_populates="stage_history")

class UserFavourite(Base):
    __tablename__ = "user_favourites"
    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"))
    project_id = Column(Integer, ForeignKey("projects.id"))
    
    user = relationship("User", back_populates="favourites")

class DownloadLog(Base):
    __tablename__ = "download_logs"
    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"))
    report_id = Column(Integer, ForeignKey("reports.id"))
    timestamp = Column(DateTime, default=datetime.datetime.utcnow)

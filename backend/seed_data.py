import models.models as models
from database import SessionLocal, engine
from auth import get_password_hash
import datetime

def seed_db():
    # Ensure tables are created
    models.Base.metadata.drop_all(bind=engine) # Start fresh for Phase 1 refinement
    models.Base.metadata.create_all(bind=engine)
    db = SessionLocal()

    print("Seeding multi-tenant data for Phase 1...")

    # 1. Create Clients
    acme = models.Client(name="Acme Developments")
    globex = models.Client(name="Globex Corp")
    stark = models.Client(name="Stark Industries")
    wayne = models.Client(name="Wayne Enterprises")
    db.add_all([acme, globex, stark, wayne])
    db.commit()

    # 2. Create Users
    admin_user = models.User(
        username="admin",
        hashed_password=get_password_hash("admin"),
        role="Quantem_Admin"
    )
    acme_owner = models.User(
        username="acme_owner",
        hashed_password=get_password_hash("owner123"),
        client_id=acme.id,
        role="Company_Owner"
    )
    acme_user = models.User(
        username="acme_client",
        hashed_password=get_password_hash("password123"),
        client_id=acme.id,
        role="Client_User"
    )
    stark_owner = models.User(
        username="stark_owner",
        hashed_password=get_password_hash("owner123"),
        client_id=stark.id,
        role="Company_Owner"
    )
    # New Phase 1 Refinement Roles
    project_owner = models.User(
        username="owner_user",
        hashed_password=get_password_hash("password123"),
        client_id=acme.id,
        role="Project_Owner"
    )
    project_assistant = models.User(
        username="assistant_user",
        hashed_password=get_password_hash("password123"),
        client_id=acme.id,
        role="Project_Assistant"
    )
    db.add_all([admin_user, acme_owner, acme_user, stark_owner, project_owner, project_assistant])
    db.commit()

    # 3. Create Projects
    p1 = models.Project(
        client_id=acme.id,
        name="London Office Fit-out",
        location="London, UK",
        stage="Construction",
        description="High-end interior fit-out for heritage building.",
        internal_reference="ACME-LDN-001",
        client_facing_notes="Phase 1 complete. Phase 2 pending site clearance.",
        approved_budget=2500000,
        total_forecast=2450000,
        spend_to_date=1850000,
        total_contingency=150000,
        contingency_remaining=85000,
        planned_start_date=datetime.datetime(2025, 1, 1),
        planned_finish_date=datetime.datetime(2025, 12, 31),
        actual_start_date=datetime.datetime(2025, 1, 10),
        last_updated_by="Sarah Jones"
    )
    p1.assigned_users = [acme_owner, acme_user, project_owner, project_assistant]
    db.add(p1) # Need ID for elemental costs
    db.commit()

    # Add granular elemental costs for p1
    db.add_all([
        models.ElementalCost(project_id=p1.id, category="Structural Steel", amount=450000),
        models.ElementalCost(project_id=p1.id, category="Reinforced Concrete", amount=320000),
        models.ElementalCost(project_id=p1.id, category="Masonry & Sand", amount=185000),
        models.ElementalCost(project_id=p1.id, category="Timber & Joinery", amount=280000),
        models.ElementalCost(project_id=p1.id, category="Glass & Façade", amount=315000),
        models.ElementalCost(project_id=p1.id, category="Mechanical & Electrical", amount=450000),
        models.ElementalCost(project_id=p1.id, category="Site Preliminaries", amount=150000),
    ])
    db.commit()
    p2 = models.Project(
        client_id=acme.id,
        name="Manchester Reno",
        location="Manchester, UK",
        stage="Tender",
        description="Retail space renovation and facade update.",
        internal_reference="ACME-MAN-002",
        client_facing_notes="Tender documents released to selected bidders.",
        approved_budget=1200000,
        total_forecast=1250000,
        spend_to_date=50000,
        total_contingency=100000,
        contingency_remaining=100000,
        planned_start_date=datetime.datetime(2025, 4, 15),
        planned_finish_date=datetime.datetime(2025, 10, 20),
        last_updated_by="admin"
    )
    
    p3 = models.Project(
        client_id=globex.id,
        name="Globex HQ Expansion",
        location="San Francisco, CA",
        stage="Design",
        description="Multi-story expansion of the global headquarters.",
        internal_reference="GLB-HQ-77",
        client_facing_notes="Concept design approved. Moving to technical specification.",
        approved_budget=15000000,
        total_forecast=14800000,
        spend_to_date=1200000,
        total_contingency=1000000,
        contingency_remaining=950000,
        planned_start_date=datetime.datetime(2025, 3, 1),
        planned_finish_date=datetime.datetime(2026, 6, 30),
        last_updated_by="admin"
    )
    p4 = models.Project(
        client_id=stark.id,
        name="Avengers Campus",
        location="Anaheim, CA",
        stage="Construction",
        description="State-of-the-art training facility for extraordinary individuals.",
        internal_reference="SI-AVC-01",
        client_facing_notes="Technology integration 80% complete.",
        approved_budget=50000000,
        total_forecast=48500000,
        spend_to_date=35000000,
        total_contingency=5000000,
        contingency_remaining=2500000,
        planned_start_date=datetime.datetime(2025, 6, 1),
        planned_finish_date=datetime.datetime(2026, 12, 31),
        last_updated_by="stark_owner"
    )
    db.add_all([p2, p3, p4])
    db.commit()

    # Add granular elemental costs for p2
    db.add_all([
        models.ElementalCost(project_id=p2.id, category="Fit-out & Finishes", amount=850000),
        models.ElementalCost(project_id=p2.id, category="Services (M&E)", amount=250000),
        models.ElementalCost(project_id=p2.id, category="Preliminaries", amount=100000),
    ])

    # Add granular elemental costs for p3
    db.add_all([
        models.ElementalCost(project_id=p3.id, category="Substructure", amount=6500000),
        models.ElementalCost(project_id=p3.id, category="Curtain Wall", amount=4200000),
        models.ElementalCost(project_id=p3.id, category="Interior Fit-out", amount=3300000),
        models.ElementalCost(project_id=p3.id, category="Professional Fees", amount=800000),
    ])

    # Add granular elemental costs for p4
    db.add_all([
        models.ElementalCost(project_id=p4.id, category="Superstructure", amount=25000000),
        models.ElementalCost(project_id=p4.id, category="Lab & Tech Facilities", amount=15000000),
        models.ElementalCost(project_id=p4.id, category="Defense Systems", amount=8500000),
    ])
    db.commit()

    # 4. Contacts
    db.add(models.ProjectContact(project_id=p1.id, name="Sarah Jones", role="Quantity Surveyor", email="sjones@quantem.com", phone="020 7123 4567"))
    db.add(models.ProjectContact(project_id=p1.id, name="David Smith", role="Project Manager", email="dsmith@quantem.com", phone="020 7123 4568"))
    db.add(models.ProjectContact(project_id=p4.id, name="Pepper Potts", role="CEO", email="ppotts@stark.com", phone="010 555 1234"))

    # 5. Reports
    db.add_all([
        # Project 1 Reports
        models.Report(project_id=p1.id, title="RICS Cost Report Q1 2026", file_path="reports/p1_q1_2026.pdf", report_type="Cost Report", size_mb=2.4),
        models.Report(project_id=p1.id, title="Main Contractor Progress - Feb 2026", file_path="reports/p1_progress_feb.pdf", report_type="Progress Report", size_mb=4.1),
        models.Report(project_id=p1.id, title="H&S Site Inspection Log", file_path="reports/p1_hs_log.pdf", report_type="Site Inspection", size_mb=1.2),
        models.Report(project_id=p1.id, title="Monthly Archive - Jan 2026", file_path="reports/p1_jan_2026.pdf", report_type="Archive", size_mb=1.8),
        models.Report(project_id=p1.id, title="Structural Survey Re-issue", file_path="reports/p1_survey.pdf", report_type="Archive", size_mb=3.5),
        
        # Project 4 Reports
        models.Report(project_id=p4.id, title="Iron Gate Cost Audit", file_path="reports/p4_audit.pdf", report_type="Cost Report", size_mb=25.0),
        models.Report(project_id=p4.id, title="Avengers Campus Build Update", file_path="reports/p4_update.pdf", report_type="Progress Report", size_mb=12.4),
        models.Report(project_id=p4.id, title="Arc Reactor Quality Control", file_path="reports/p4_qc.pdf", report_type="Site Inspection", size_mb=5.8),
    ])

    # 6. Timeline Events
    # Timeline Events for London Office Fit-out
    events = [
        models.TimelineEvent(project_id=p1.id, date=datetime.datetime(2025, 3, 15), type="MATERIAL_DELIVERY", title="Reinforced Concrete", material="Grade C40 foundation mix", quantity="450 m³"),
        models.TimelineEvent(project_id=p1.id, date=datetime.datetime(2025, 5, 20), type="MATERIAL_DELIVERY", title="Structural Steel", material="Grade S355 beams & columns", quantity="120 Tons"),
        models.TimelineEvent(project_id=p1.id, date=datetime.datetime(2025, 8, 10), type="MATERIAL_DELIVERY", title="Plywood & Timber", material="FSC Certified Oak & Softwood", quantity="850 Units"),
        models.TimelineEvent(project_id=p1.id, date=datetime.datetime(2025, 11, 5), type="MATERIAL_DELIVERY", title="Brickwork Pack", material="Heritage Red Facing Bricks", quantity="12,000 Units"),
        models.TimelineEvent(project_id=p1.id, date=datetime.datetime(2026, 2, 18), type="MATERIAL_DELIVERY", title="Glass Façade", material="Double-glazed thermal panels", quantity="45 Units"),
        models.TimelineEvent(project_id=p1.id, date=datetime.datetime(2026, 5, 12), type="MATERIAL_DELIVERY", title="Sanitaryware", material="Flow Taps & Ceramics", quantity="24 Sets"),
    ]
    db.add_all(events)

    # 7. Market Reports
    db.add_all([
        models.MarketReport(title="RICS UK Construction Monitor Q1 2025", report_type="RICS Monitor", quarter="Q1 2025", file_path="market/q1_2025_monitor.pdf", is_featured=1),
        models.MarketReport(title="Gleeds UK Construction Market Report 1Q 2025", report_type="Gleeds Report", quarter="Q1 2025", file_path="market/gleeds_q1_2025.pdf"),
        models.MarketReport(title="Residential Sector Outlook 2026", report_type="Sector Analysis", quarter="Q1 2026", file_path="market/residential_2026.pdf"),
        models.MarketReport(title="Infrastructure Investment Brief", report_type="Sector Analysis", quarter="Q4 2025", file_path="market/infra_brief.pdf"),
        models.MarketReport(title="RICS Global Construction Survey", report_type="RICS Monitor", quarter="Q4 2025", file_path="market/rics_global.pdf"),
        models.MarketReport(title="Gleeds Materials Price Tracker", report_type="Gleeds Report", quarter="Feb 2026", file_path="market/gleeds_prices.pdf"),
    ])

    db.commit()
    db.close()
    print("Database re-seeded successfully with expanded dummy data.")

if __name__ == "__main__":
    seed_db()

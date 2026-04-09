from sqlalchemy import create_engine, Column, Integer, String, Text, DateTime, JSON
from sqlalchemy.orm import declarative_base
from sqlalchemy.orm import sessionmaker
from datetime import datetime
from config import settings

engine = create_engine(
    settings.DATABASE_URL,
    connect_args={"check_same_thread": False}  # SQLite only
)

SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
Base = declarative_base()


class PatientDB(Base):
    __tablename__ = "patients"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(100), nullable=False)
    age = Column(Integer)
    sex = Column(String(10))
    weight = Column(String(10))
    height = Column(String(10))
    blood_type = Column(String(5))
    chief_complaint = Column(Text)
    medical_history = Column(JSON)       # list of conditions
    current_medications = Column(JSON)   # list of medication strings
    allergies = Column(JSON)             # list of allergy strings
    lab_results = Column(JSON)           # dict of lab values
    genetic_markers = Column(JSON)       # list of markers
    lifestyle = Column(JSON)             # dict
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)


class TreatmentPlanDB(Base):
    __tablename__ = "treatment_plans"

    id = Column(Integer, primary_key=True, index=True)
    patient_id = Column(Integer, nullable=False)
    plan_data = Column(JSON)             # full generated plan
    drug_interactions = Column(JSON)     # interaction list
    literature_refs = Column(JSON)       # pubmed papers used
    outcome_data = Column(JSON)          # outcome predictions
    created_at = Column(DateTime, default=datetime.utcnow)
    status = Column(String(20), default="active")


def init_db():
    Base.metadata.create_all(bind=engine)


def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()

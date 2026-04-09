from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from database.db import get_db, PatientDB
from models.patient import PatientCreate, PatientResponse

router = APIRouter()


@router.post("/", response_model=PatientResponse)
def create_patient(patient: PatientCreate, db: Session = Depends(get_db)):
    db_patient = PatientDB(
        name=patient.name,
        age=patient.age,
        sex=patient.sex,
        weight=patient.weight,
        height=patient.height,
        blood_type=patient.blood_type,
        chief_complaint=patient.chief_complaint,
        medical_history=patient.medical_history,
        current_medications=patient.current_medications,
        allergies=patient.allergies,
        lab_results=patient.lab_results,
        genetic_markers=patient.genetic_markers,
        lifestyle=patient.lifestyle,
    )
    db.add(db_patient)
    db.commit()
    db.refresh(db_patient)
    return db_patient


@router.get("/", response_model=list[PatientResponse])
def list_patients(db: Session = Depends(get_db)):
    return db.query(PatientDB).order_by(PatientDB.created_at.desc()).all()


@router.get("/{patient_id}", response_model=PatientResponse)
def get_patient(patient_id: int, db: Session = Depends(get_db)):
    patient = db.query(PatientDB).filter(PatientDB.id == patient_id).first()
    if not patient:
        raise HTTPException(status_code=404, detail="Patient not found")
    return patient


@router.delete("/{patient_id}")
def delete_patient(patient_id: int, db: Session = Depends(get_db)):
    patient = db.query(PatientDB).filter(PatientDB.id == patient_id).first()
    if not patient:
        raise HTTPException(status_code=404, detail="Patient not found")
    db.delete(patient)
    db.commit()
    return {"message": "Patient deleted", "id": patient_id}

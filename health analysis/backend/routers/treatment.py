from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from database.db import get_db, PatientDB, TreatmentPlanDB
from services.llm_service import generate_treatment_plan

router = APIRouter()


@router.post("/generate/{patient_id}")
async def generate_plan(patient_id: int, db: Session = Depends(get_db)):
    """Generate a personalized treatment plan for a patient."""
    patient = db.query(PatientDB).filter(PatientDB.id == patient_id).first()
    if not patient:
        raise HTTPException(status_code=404, detail="Patient not found")

    patient_data = {
        "id": patient.id,
        "name": patient.name,
        "age": patient.age,
        "sex": patient.sex,
        "weight": patient.weight,
        "height": patient.height,
        "blood_type": patient.blood_type,
        "chief_complaint": patient.chief_complaint,
        "medical_history": patient.medical_history or [],
        "current_medications": patient.current_medications or [],
        "allergies": patient.allergies or [],
        "lab_results": patient.lab_results or {},
        "genetic_markers": patient.genetic_markers or [],
        "lifestyle": patient.lifestyle or {},
    }

    plan = await generate_treatment_plan(patient_data)

    # Save to database
    db_plan = TreatmentPlanDB(
        patient_id=patient_id,
        plan_data=plan,
        drug_interactions=plan.get("drug_interactions", []),
        literature_refs=plan.get("literature_references", []),
        outcome_data=plan.get("outcome_predictions", {}),
        status="active"
    )
    db.add(db_plan)
    db.commit()
    db.refresh(db_plan)

    plan["id"] = db_plan.id
    plan["created_at"] = str(db_plan.created_at)

    return plan


@router.get("/history/{patient_id}")
def get_plan_history(patient_id: int, db: Session = Depends(get_db)):
    """Get all treatment plans for a patient."""
    plans = db.query(TreatmentPlanDB).filter(
        TreatmentPlanDB.patient_id == patient_id
    ).order_by(TreatmentPlanDB.created_at.desc()).all()

    return [
        {
            "id": p.id,
            "patient_id": p.patient_id,
            "plan_data": p.plan_data,
            "drug_interactions": p.drug_interactions,
            "literature_refs": p.literature_refs,
            "outcome_data": p.outcome_data,
            "created_at": str(p.created_at),
            "status": p.status
        }
        for p in plans
    ]


@router.get("/{plan_id}")
def get_plan(plan_id: int, db: Session = Depends(get_db)):
    """Get a specific treatment plan."""
    plan = db.query(TreatmentPlanDB).filter(TreatmentPlanDB.id == plan_id).first()
    if not plan:
        raise HTTPException(status_code=404, detail="Treatment plan not found")

    return {
        "id": plan.id,
        "patient_id": plan.patient_id,
        **(plan.plan_data or {}),
        "drug_interactions": plan.drug_interactions or [],
        "literature_references": plan.literature_refs or [],
        "outcome_predictions": plan.outcome_data or {},
        "created_at": str(plan.created_at),
        "status": plan.status
    }

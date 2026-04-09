from pydantic import BaseModel
from typing import Optional
from datetime import datetime


class DrugInteraction(BaseModel):
    drug_pair: list[str]
    severity: str
    description: str
    mechanism: str
    recommendation: str


class MonitoringItem(BaseModel):
    test: str
    frequency: str
    target_value: str
    rationale: str


class TreatmentPlanResponse(BaseModel):
    id: Optional[int] = None
    patient_id: int
    diagnosis_summary: str
    treatment_goals: list[str]
    pharmacological: list[dict]
    non_pharmacological: list[str]
    drug_interactions: list[dict]
    outcome_predictions: dict
    monitoring_protocol: list[dict]
    special_considerations: list[str]
    literature_references: list[dict]
    created_at: Optional[datetime] = None
    status: Optional[str] = "active"

    class Config:
        from_attributes = True

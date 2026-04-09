from pydantic import BaseModel
from typing import Optional
from datetime import datetime


class LabResults(BaseModel):
    HbA1c: Optional[float] = None
    fasting_glucose: Optional[float] = None
    creatinine: Optional[float] = None
    LDL: Optional[float] = None
    HDL: Optional[float] = None
    triglycerides: Optional[float] = None
    eGFR: Optional[float] = None
    ALT: Optional[float] = None
    AST: Optional[float] = None
    TSH: Optional[float] = None
    hemoglobin: Optional[float] = None
    WBC: Optional[float] = None
    platelets: Optional[float] = None
    sodium: Optional[float] = None
    potassium: Optional[float] = None
    BP_systolic: Optional[float] = None
    BP_diastolic: Optional[float] = None


class Lifestyle(BaseModel):
    smoking: Optional[bool] = False
    alcohol: Optional[str] = "none"
    exercise: Optional[str] = "sedentary"
    diet: Optional[str] = "standard"


class PatientCreate(BaseModel):
    name: str
    age: int
    sex: str
    weight: Optional[str] = ""
    height: Optional[str] = ""
    blood_type: Optional[str] = ""
    chief_complaint: str
    medical_history: list[str] = []
    current_medications: list[str] = []
    allergies: list[str] = []
    lab_results: Optional[dict] = {}
    genetic_markers: list[str] = []
    lifestyle: Optional[dict] = {}


class PatientResponse(BaseModel):
    id: int
    name: str
    age: int
    sex: str
    weight: Optional[str] = ""
    height: Optional[str] = ""
    blood_type: Optional[str] = ""
    chief_complaint: str
    medical_history: list = []
    current_medications: list = []
    allergies: list = []
    lab_results: Optional[dict] = {}
    genetic_markers: list = []
    lifestyle: Optional[dict] = {}
    created_at: Optional[datetime] = None

    class Config:
        from_attributes = True

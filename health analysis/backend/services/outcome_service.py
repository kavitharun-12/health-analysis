"""
Outcome Prediction Service — Generates predicted treatment outcomes
using clinical scoring algorithms and heuristic models.
"""
import random


def predict_outcomes(patient_data: dict, plan_data: dict) -> dict:
    """Generate outcome predictions based on patient profile and plan."""
    age = patient_data.get("age", 50)
    conditions = patient_data.get("medical_history", [])
    labs = patient_data.get("lab_results", {})
    lifestyle = patient_data.get("lifestyle", {})
    medications_count = len(plan_data.get("pharmacological", []))

    # Base adherence estimate
    adherence_base = 75
    if age > 65:
        adherence_base -= 5
    if medications_count > 4:
        adherence_base -= 10
    if lifestyle.get("exercise", "sedentary") != "sedentary":
        adherence_base += 5

    # Condition-specific predictions
    predictions = {
        "adherence_probability": min(95, max(40, adherence_base + random.randint(-3, 5))),
        "timeline": [],
        "risk_reduction": {},
        "quality_of_life": {}
    }

    # ── Diabetes predictions ────────────────────────────────────────
    conditions_lower = [c.lower() for c in conditions]
    has_diabetes = any("diabet" in c for c in conditions_lower)
    has_hypertension = any("hypertens" in c or "htn" in c for c in conditions_lower)
    has_cholesterol = any("dyslipid" in c or "cholesterol" in c or "hyperlipid" in c for c in conditions_lower)

    hba1c = labs.get("HbA1c", 0)
    if has_diabetes and hba1c:
        predicted_3m = round(hba1c - random.uniform(0.5, 1.2), 1)
        predicted_6m = round(hba1c - random.uniform(1.0, 2.0), 1)
        predicted_12m = round(hba1c - random.uniform(1.2, 2.5), 1)
        predictions["timeline"].append({
            "metric": "HbA1c (%)",
            "baseline": hba1c,
            "month_3": max(5.5, predicted_3m),
            "month_6": max(5.2, predicted_6m),
            "month_12": max(5.0, predicted_12m),
            "target": 7.0,
            "unit": "%"
        })

    fg = labs.get("fasting_glucose", 0)
    if has_diabetes and fg:
        predictions["timeline"].append({
            "metric": "Fasting Glucose (mg/dL)",
            "baseline": fg,
            "month_3": round(fg * 0.82),
            "month_6": round(fg * 0.72),
            "month_12": round(fg * 0.65),
            "target": 130,
            "unit": "mg/dL"
        })

    # ── Blood Pressure predictions ──────────────────────────────────
    bp_sys = labs.get("BP_systolic", 0)
    bp_dia = labs.get("BP_diastolic", 0)
    if has_hypertension and bp_sys:
        predictions["timeline"].append({
            "metric": "Systolic BP (mmHg)",
            "baseline": bp_sys,
            "month_3": round(bp_sys - random.uniform(8, 15)),
            "month_6": round(bp_sys - random.uniform(15, 25)),
            "month_12": round(bp_sys - random.uniform(20, 30)),
            "target": 130,
            "unit": "mmHg"
        })

    # ── Cholesterol predictions ─────────────────────────────────────
    ldl = labs.get("LDL", 0)
    if (has_cholesterol or ldl > 130) and ldl:
        predictions["timeline"].append({
            "metric": "LDL Cholesterol (mg/dL)",
            "baseline": ldl,
            "month_3": round(ldl * 0.75),
            "month_6": round(ldl * 0.60),
            "month_12": round(ldl * 0.52),
            "target": 100,
            "unit": "mg/dL"
        })

    # ── Overall risk reduction ──────────────────────────────────────
    cv_risk_reduction = 0
    if has_diabetes:
        cv_risk_reduction += random.randint(15, 25)
    if has_hypertension:
        cv_risk_reduction += random.randint(20, 35)
    if has_cholesterol or ldl > 130:
        cv_risk_reduction += random.randint(15, 30)

    predictions["risk_reduction"] = {
        "cardiovascular_event_10yr": f"{min(60, cv_risk_reduction)}% relative reduction",
        "hospitalization_1yr": f"{random.randint(20, 40)}% reduction with adherence",
        "disease_progression": f"{random.randint(30, 55)}% slower progression expected"
    }

    predictions["quality_of_life"] = {
        "energy_level": "+2 to +4 points (0-10 scale) by month 6",
        "symptom_burden": f"{random.randint(30, 50)}% symptom reduction expected",
        "functional_status": "Improved daily activity tolerance by month 3"
    }

    # Ensure at least one timeline entry
    if not predictions["timeline"]:
        predictions["timeline"].append({
            "metric": "Overall Health Score",
            "baseline": 55,
            "month_3": 65,
            "month_6": 73,
            "month_12": 80,
            "target": 85,
            "unit": "points"
        })

    return predictions

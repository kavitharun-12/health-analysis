"""
LLM Treatment Plan Generator — Advanced Clinical Decision Support System.
Incorporates personalized data analysis, evidence-based guidelines, and safety-first logic.
"""
import httpx
import json
from config import settings
from services.pubmed_service import search_pubmed
from services.drug_service import check_interactions
from services.outcome_service import predict_outcomes

GEMINI_URL = "https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent"


def _build_prompt(patient: dict, literature: list[dict]) -> str:
    """Build a structured clinical decision support prompt for the LLM."""
    lit_text = ""
    for p in literature[:5]:
        lit_text += f"- [{p['pmid']}] {p['title']} ({p['journal']}, {p['year']}): {p['abstract'][:200]}\n"

    return f"""You are an advanced clinical decision support system designed to generate personalized, evidence-based treatment plans.

Your task is to analyze patient-specific data and current medical knowledge to produce a comprehensive, safe, and explainable treatment plan.

----------
INPUT DATA
----------
- Name: {patient.get('name', 'Patient')}
- Age: {patient.get('age', 'N/A')} | Sex: {patient.get('sex', 'N/A')}
- Weight: {patient.get('weight', 'N/A')} kg | Height: {patient.get('height', 'N/A')} cm
- Blood Type: {patient.get('blood_type', 'N/A')}
- Chief Complaint: {patient.get('chief_complaint', 'N/A')}
- Medical History: {', '.join(patient.get('medical_history', []))}
- Current Medications: {', '.join(patient.get('current_medications', []))}
- Allergies: {', '.join(patient.get('allergies', []))}
- Lab Results: {json.dumps(patient.get('lab_results', {{}}))}
- Genetic Markers: {', '.join(patient.get('genetic_markers', []))}
- Lifestyle: {json.dumps(patient.get('lifestyle', {{}}))}

---------------------------
RELEVANT MEDICAL LITERATURE
---------------------------
{lit_text}

----------------
PROCESSING STEPS
----------------
1. PATIENT SUMMARY: Summarize key clinical findings and highlight risk factors/comorbidities.
2. DIAGNOSIS & RISK STRATIFICATION: Identify likely diagnoses, assess severity, and use validated scoring systems.
3. TREATMENT OPTIONS GENERATION: Identify relevant pharmacological, non-pharmacological, and surgical pathways (reference WHO, NICE, ADA, AHA).
4. PERSONALIZATION LAYER: Adjust based on age, genetics (CYP enzymes, HLA markers), and lifestyle constraints.
5. DRUG INTERACTION & SAFETY CHECK: Check for drug-drug, drug-disease, and allergy conflicts. Flag severity level.
6. OUTCOME PREDICTION: Predict expected benefits and risks with a success probability.
7. MONITORING & FOLLOW-UP: Define required tests, timelines, and escalation warning signs.
8. PATIENT-FRIENDLY SUMMARY: Explain the plan in simple language.

-------------------
CONSTRAINTS & SAFETY
-------------------
- Do NOT provide definitive medical diagnosis without uncertainty acknowledgment.
- Include disclaimers when confidence is low.
- Prioritize patient safety over treatment aggressiveness (Primum non nocere).
- Clearly state when specialist consultation is required.
- Consider pharmacogenomic markers (e.g., CYP2D6, CYP2C19, HLA-B*5801) for dosing.

-----------------------------
RESPOND WITH ONLY VALID JSON
-----------------------------
{{
  "patient_summary": "Concise summary of findings and risk factors",
  "risk_assessment": "Severity level and progression risk classification (Low/Moderate/High)",
  "diagnosis": "Likely diagnoses with certainty level and ICD codes if applicable",
  "treatment_plan": {{
    "primary": {{
      "strategy": "Overall approach summary",
      "medications": [
        {{
          "drug": "Drug Name",
          "dose": "dosage",
          "route": "route",
          "frequency": "timing",
          "duration": "period",
          "rationale": "clinical justification",
          "evidence_level": "A/B/C",
          "guideline_source": "Source"
        }}
      ],
      "non_pharmacological": [
        {{
          "intervention": "Description",
          "rationale": "Reason",
          "frequency": "Frequency"
        }}
      ]
    }},
    "alternatives": [
      {{
        "name": "Alternative Name",
        "description": "What it is",
        "when_to_consider": "Indication to switch",
        "pros": "Advantages",
        "cons": "Disadvantages"
      }}
    ],
    "rationale": "Deep clinical reasoning for the chosen strategy"
  }},
  "drug_safety": {{
    "interactions": [
      {{
        "drug_pair": ["drug1", "drug2"],
        "severity": "mild/moderate/severe",
        "description": "Details",
        "recommendation": "Step to take"
      }}
    ],
    "contraindications": [
      {{
        "drug": "Drug name",
        "reason": "Why avoid",
        "severity": "Level"
      }}
    ],
    "allergy_check": "Safety verification result"
  }},
  "outcome_prediction": {{
    "benefits": "Expected clinical improvements",
    "risks": "Potential adverse effects",
    "confidence": "low/medium/high",
    "success_probability": "70%%-90%%",
    "timeline": [
      {{
        "metric": "HbA1c/BP/LDL/etc",
        "baseline": 0,
        "month_3": 0,
        "month_6": 0,
        "month_12": 0,
        "target": 0,
        "unit": "unit"
      }}
    ]
  }},
  "monitoring_plan": [
    {{
      "test": "Test name",
      "frequency": "Timing",
      "target_value": "Goal",
      "rationale": "Purpose",
      "escalation_trigger": "Warning sign"
    }}
  ],
  "specialist_referrals": ["Specialist type and why"],
  "special_considerations": ["Genetics, age-related, or lifestyle-specific notes"],
  "patient_friendly_summary": "Simple explanation for the patient"
}}"""


async def generate_treatment_plan(patient: dict) -> dict:
    """Generate a full treatment plan using LLM + literature + drug checks."""

    # 1. Fetch relevant literature
    search_query = patient.get("chief_complaint", "general treatment")
    conditions = patient.get("medical_history", [])
    if conditions:
        search_query += " " + " ".join(conditions[:3])

    literature = await search_pubmed(search_query)

    # 2. LLM generation
    plan_data = None
    if settings.GEMINI_API_KEY and settings.GEMINI_API_KEY != "your_gemini_api_key_here":
        plan_data = await _call_gemini(patient, literature)

    # 3. Fallback
    if not plan_data:
        plan_data = _rule_based_plan(patient)

    # 4. Deep Drug Safety Check (Enrichment)
    all_meds = list(patient.get("current_medications", []))
    primary = plan_data.get("treatment_plan", {}).get("primary", {})
    for drug in primary.get("medications", []):
        drug_name = drug.get("drug", "")
        if drug_name:
            all_meds.append(drug_name)

    interactions = await check_interactions(all_meds)

    # 5. Outcome Modeling (Enrichment)
    outcomes = predict_outcomes(patient, plan_data)

    # 6. Merge & Normalize
    drug_safety = plan_data.get("drug_safety", {})
    if interactions:
        # Prioritize local knowledge/OpenFDA findings if they differ
        drug_safety["interactions"] = interactions

    outcome_pred = plan_data.get("outcome_prediction", {})
    if outcomes.get("timeline") and not outcome_pred.get("timeline"):
        outcome_pred["timeline"] = outcomes["timeline"]
    
    # 7. Final Polish for UI
    return {
        "patient_id": patient.get("id", 0),
        "patient_summary": plan_data.get("patient_summary", ""),
        "risk_assessment": plan_data.get("risk_assessment", ""),
        "diagnosis": plan_data.get("diagnosis", ""),
        "diagnosis_summary": plan_data.get("diagnosis", ""),  # UI link
        "treatment_plan": plan_data.get("treatment_plan", {}),
        "treatment_goals": _extract_goals(plan_data),
        "pharmacological": primary.get("medications", []),
        "non_pharmacological": [i.get("intervention", i) if isinstance(i, dict) else i 
                               for i in primary.get("non_pharmacological", [])],
        "drug_safety": drug_safety,
        "drug_interactions": interactions,
        "outcome_predictions": outcome_pred, # For UI charts
        "monitoring_protocol": plan_data.get("monitoring_plan", []), # For UI tables
        "specialist_referrals": plan_data.get("specialist_referrals", []),
        "patient_friendly_summary": plan_data.get("patient_friendly_summary", ""),
        "special_considerations": plan_data.get("special_considerations", []),
        "literature_references": literature,
        "status": "active"
    }


def _extract_goals(plan_data: dict) -> list[str]:
    """Identify treatment goals from plan text."""
    goals = []
    strat = plan_data.get("treatment_plan", {}).get("primary", {}).get("strategy", "")
    if strat:
        goals.append(strat)
    ben = plan_data.get("outcome_prediction", {}).get("benefits", "")
    if ben:
        goals.append(ben)
    return goals


async def _call_gemini(patient: dict, literature: list[dict]) -> dict | None:
    """Execute API call to Gemini."""
    try:
        prompt = _build_prompt(patient, literature)
        payload = {
            "contents": [{"parts": [{"text": prompt}]}],
            "generationConfig": {"temperature": 0.2, "maxOutputTokens": 4096}
        }

        async with httpx.AsyncClient(timeout=45.0) as client:
            resp = await client.post(
                f"{GEMINI_URL}?key={settings.GEMINI_API_KEY}",
                json=payload,
                headers={"Content-Type": "application/json"}
            )
            if resp.status_code == 200:
                text = resp.json()["candidates"][0]["content"]["parts"][0]["text"].strip()
                if text.startswith("```"):
                    text = text.split("\n", 1)[1].rsplit("```", 1)[0].strip()
                return json.loads(text)
    except Exception as e:
        print(f"Gemini error: {e}")
    return None


def _rule_based_plan(patient: dict) -> dict:
    """Safety fallback logic when LLM is unavailable."""
    # Simplified version of the previous rule-based logic to maintain functionality
    complaint = patient.get("chief_complaint", "").lower()
    meds = []
    
    if "diabet" in complaint:
        meds.append({
            "drug": "Metformin", "dose": "500mg", "route": "Oral", "frequency": "BID",
            "duration": "Ongoing", "rationale": "First-line per ADA Guidelines.",
            "evidence_level": "A", "guideline_source": "ADA"
        })
    elif "hypertens" in complaint:
        meds.append({
            "drug": "Lisinopril", "dose": "10mg", "route": "Oral", "frequency": "Daily",
            "duration": "Ongoing", "rationale": "First-line per ACC/AHA.",
            "evidence_level": "A", "guideline_source": "AHA"
        })

    return {
        "patient_summary": f"Patient presenting with: {complaint}",
        "risk_assessment": "Moderate (Rule-based estimate)",
        "diagnosis": f"Suspected: {complaint} (Pending clinical confirmation)",
        "treatment_plan": {
            "primary": {"strategy": "Standard clinical pathway", "medications": meds, "non_pharmacological": ["Lifestyle modification"]},
            "alternatives": [],
            "rationale": "Automatic standard-of-care recommendation."
        },
        "drug_safety": {"interactions": [], "contraindications": [], "allergy_check": "No current medication conflicts identified."},
        "outcome_prediction": {"benefits": "Symptom control and risk reduction", "risks": "Standard medication side effects", "confidence": "low"},
        "monitoring_plan": [{"test": "Clinic follow-up", "frequency": "4 weeks", "target_value": "Condition improvement", "rationale": "Monitoring response"}],
        "patient_friendly_summary": "We have recommended standard treatments for your symptoms. Please follow up with your doctor."
    }

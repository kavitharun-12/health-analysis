"""
Drug Interaction Service — Checks drug-drug interactions using OpenFDA API
and a built-in interaction knowledge base for common critical interactions.
"""
import httpx

OPENFDA_URL = "https://api.fda.gov/drug/label.json"

# ── Built-in critical interaction database ──────────────────────────────
KNOWN_INTERACTIONS = {
    frozenset(["warfarin", "aspirin"]): {
        "severity": "MAJOR",
        "description": "Increased risk of bleeding when combining anticoagulant with antiplatelet agent.",
        "mechanism": "Warfarin inhibits clotting factors; aspirin inhibits COX-1 and platelet aggregation. Additive bleeding risk.",
        "recommendation": "Avoid combination unless clearly indicated. Monitor INR closely. Consider PPI for GI protection."
    },
    frozenset(["metformin", "contrast dye"]): {
        "severity": "MAJOR",
        "description": "Risk of lactic acidosis with iodinated contrast media.",
        "mechanism": "Contrast-induced nephropathy can impair metformin clearance, leading to accumulation and lactic acidosis.",
        "recommendation": "Discontinue metformin 48h before and after contrast administration. Check renal function before resuming."
    },
    frozenset(["lisinopril", "potassium"]): {
        "severity": "MAJOR",
        "description": "Risk of hyperkalemia with ACE inhibitor and potassium supplementation.",
        "mechanism": "ACE inhibitors reduce aldosterone, decreasing potassium excretion. Additional potassium raises risk of dangerous hyperkalemia.",
        "recommendation": "Avoid potassium supplements unless serum K+ is monitored. Use loop diuretics if needed."
    },
    frozenset(["lisinopril", "spironolactone"]): {
        "severity": "MAJOR",
        "description": "High risk of hyperkalemia with ACE inhibitor + potassium-sparing diuretic.",
        "mechanism": "Both agents decrease potassium excretion through different mechanisms. Combined effect can cause life-threatening hyperkalemia.",
        "recommendation": "If combination is necessary, start spironolactone at low dose (12.5-25mg) and monitor K+ within 1 week."
    },
    frozenset(["metformin", "insulin"]): {
        "severity": "MODERATE",
        "description": "Increased risk of hypoglycemia when combining insulin sensitizer with exogenous insulin.",
        "mechanism": "Metformin enhances insulin sensitivity with hepatic glucose suppression; adding insulin increases hypoglycemia risk.",
        "recommendation": "Reduce insulin dose by 10-25% when initiating metformin. Intensify glucose monitoring."
    },
    frozenset(["atorvastatin", "gemfibrozil"]): {
        "severity": "MAJOR",
        "description": "Significantly increased risk of rhabdomyolysis.",
        "mechanism": "Gemfibrozil inhibits OATP1B1 transporter, increasing statin plasma levels 2-4 fold.",
        "recommendation": "Use fenofibrate instead of gemfibrozil with statins. If gemfibrozil required, avoid atorvastatin."
    },
    frozenset(["amlodipine", "simvastatin"]): {
        "severity": "MODERATE",
        "description": "Increased simvastatin levels leading to higher risk of myopathy.",
        "mechanism": "Amlodipine inhibits CYP3A4, reducing simvastatin metabolism and increasing plasma concentration.",
        "recommendation": "Limit simvastatin to 20mg/day when combined with amlodipine. Consider atorvastatin or rosuvastatin instead."
    },
    frozenset(["metformin", "lisinopril"]): {
        "severity": "MINOR",
        "description": "Generally safe combination. ACE inhibitors may slightly improve insulin sensitivity.",
        "mechanism": "No significant pharmacokinetic interaction. ACE inhibitors may enhance tissue glucose uptake.",
        "recommendation": "No dose adjustment needed. This is a commonly used, beneficial combination in diabetic patients with hypertension."
    },
    frozenset(["fluoxetine", "tramadol"]): {
        "severity": "MAJOR",
        "description": "Risk of serotonin syndrome and seizures.",
        "mechanism": "Both agents increase serotonergic activity. Fluoxetine also inhibits CYP2D6, increasing tramadol levels.",
        "recommendation": "Avoid combination. Use alternative analgesic (acetaminophen, NSAIDs) or alternative antidepressant."
    },
    frozenset(["ciprofloxacin", "theophylline"]): {
        "severity": "MAJOR",
        "description": "Increased theophylline toxicity risk — seizures, arrhythmias.",
        "mechanism": "Ciprofloxacin inhibits CYP1A2, the primary enzyme metabolizing theophylline.",
        "recommendation": "Reduce theophylline dose by 30-50% or use alternative antibiotic (azithromycin, amoxicillin)."
    },
    frozenset(["clopidogrel", "omeprazole"]): {
        "severity": "MAJOR",
        "description": "Reduced clopidogrel efficacy increasing cardiovascular risk.",
        "mechanism": "Omeprazole inhibits CYP2C19, blocking conversion of clopidogrel prodrug to active metabolite.",
        "recommendation": "Use pantoprazole instead (minimal CYP2C19 inhibition). Separate dosing by 12 hours if PPI necessary."
    },
    frozenset(["ssri", "nsaid"]): {
        "severity": "MODERATE",
        "description": "Increased GI bleeding risk.",
        "mechanism": "SSRIs deplete platelet serotonin, impairing hemostasis. NSAIDs directly damage GI mucosa and inhibit COX.",
        "recommendation": "Add PPI for gastroprotection if combination unavoidable. Use acetaminophen as an alternative analgesic."
    },
}


def normalize_drug(name: str) -> str:
    """Normalize drug name for matching."""
    name = name.lower().strip()
    # Strip common suffixes like dosages
    for suffix in ["_", " mg", "mg", " tablet", " capsule"]:
        idx = name.find(suffix)
        if idx > 2:
            name = name[:idx]
    # Map brand → generic
    brand_map = {
        "lipitor": "atorvastatin", "zocor": "simvastatin", "norvasc": "amlodipine",
        "glucophage": "metformin", "zestril": "lisinopril", "prinivil": "lisinopril",
        "coumadin": "warfarin", "plavix": "clopidogrel", "prilosec": "omeprazole",
        "prozac": "fluoxetine", "zoloft": "sertraline", "lexapro": "escitalopram",
        "advil": "ibuprofen", "motrin": "ibuprofen", "aleve": "naproxen",
    }
    return brand_map.get(name, name)


async def check_interactions(medications: list[str]) -> list[dict]:
    """Check all pairwise drug interactions from medication list."""
    interactions = []
    normalized = [normalize_drug(m) for m in medications]

    # Check local knowledge base
    for i in range(len(normalized)):
        for j in range(i + 1, len(normalized)):
            pair = frozenset([normalized[i], normalized[j]])
            if pair in KNOWN_INTERACTIONS:
                info = KNOWN_INTERACTIONS[pair]
                interactions.append({
                    "drug_pair": [medications[i], medications[j]],
                    "severity": info["severity"],
                    "description": info["description"],
                    "mechanism": info["mechanism"],
                    "recommendation": info["recommendation"]
                })

    # Try OpenFDA for additional info
    for drug in normalized[:3]:  # limit to avoid rate limits
        try:
            async with httpx.AsyncClient(timeout=8.0) as client:
                params = {
                    "search": f'openfda.generic_name:"{drug}"',
                    "limit": 1
                }
                resp = await client.get(OPENFDA_URL, params=params)
                if resp.status_code == 200:
                    data = resp.json()
                    results = data.get("results", [])
                    if results:
                        di = results[0].get("drug_interactions", [""])[0]
                        if di and len(di) > 10:
                            # Check if any other medication is mentioned
                            for other in normalized:
                                if other != drug and other in di.lower():
                                    # Avoid duplicates
                                    pair_names = sorted([drug, other])
                                    already = any(
                                        sorted([normalize_drug(x["drug_pair"][0]),
                                                normalize_drug(x["drug_pair"][1])]) == pair_names
                                        for x in interactions
                                    )
                                    if not already:
                                        interactions.append({
                                            "drug_pair": [drug, other],
                                            "severity": "MODERATE",
                                            "description": di[:300],
                                            "mechanism": "See FDA label for details.",
                                            "recommendation": "Consult pharmacist or physician."
                                        })
        except Exception:
            pass  # FDA API is optional enrichment

    return interactions


async def get_drug_info(drug_name: str) -> dict:
    """Get FDA label information for a single drug."""
    normalized = normalize_drug(drug_name)
    try:
        async with httpx.AsyncClient(timeout=8.0) as client:
            params = {
                "search": f'openfda.generic_name:"{normalized}"',
                "limit": 1
            }
            resp = await client.get(OPENFDA_URL, params=params)
            if resp.status_code == 200:
                results = resp.json().get("results", [])
                if results:
                    r = results[0]
                    return {
                        "drug": drug_name,
                        "warnings": (r.get("warnings", ["N/A"])[0])[:500],
                        "adverse_reactions": (r.get("adverse_reactions", ["N/A"])[0])[:500],
                        "contraindications": (r.get("contraindications", ["N/A"])[0])[:500],
                        "dosage": (r.get("dosage_and_administration", ["N/A"])[0])[:500],
                    }
    except Exception:
        pass

    return {"drug": drug_name, "warnings": "N/A", "adverse_reactions": "N/A",
            "contraindications": "N/A", "dosage": "N/A"}

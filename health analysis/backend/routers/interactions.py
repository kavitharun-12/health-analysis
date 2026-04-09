from fastapi import APIRouter
from pydantic import BaseModel
from services.drug_service import check_interactions, get_drug_info

router = APIRouter()


class InteractionRequest(BaseModel):
    medications: list[str]


@router.post("/check")
async def check_drug_interactions(req: InteractionRequest):
    """Check drug-drug interactions for a list of medications."""
    interactions = await check_interactions(req.medications)
    return {
        "medications": req.medications,
        "total_interactions": len(interactions),
        "interactions": interactions,
        "summary": _generate_summary(interactions)
    }


@router.get("/drug/{drug_name}")
async def drug_info(drug_name: str):
    """Get FDA label info for a drug."""
    info = await get_drug_info(drug_name)
    return info


def _generate_summary(interactions: list[dict]) -> dict:
    """Generate interaction severity summary."""
    major = sum(1 for i in interactions if i["severity"] == "MAJOR")
    moderate = sum(1 for i in interactions if i["severity"] == "MODERATE")
    minor = sum(1 for i in interactions if i["severity"] == "MINOR")

    if major > 0:
        risk_level = "HIGH"
        message = f"⚠️ {major} MAJOR interaction(s) detected. Immediate review required."
    elif moderate > 0:
        risk_level = "MODERATE"
        message = f"⚡ {moderate} MODERATE interaction(s) found. Clinical review recommended."
    elif minor > 0:
        risk_level = "LOW"
        message = f"ℹ️ {minor} minor interaction(s). Generally safe — monitor as needed."
    else:
        risk_level = "NONE"
        message = "✅ No significant drug interactions detected."

    return {
        "risk_level": risk_level,
        "major_count": major,
        "moderate_count": moderate,
        "minor_count": minor,
        "message": message
    }

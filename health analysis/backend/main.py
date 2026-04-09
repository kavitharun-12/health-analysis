from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from fastapi.responses import FileResponse
from database.db import init_db
from routers import patients, treatment, interactions
import os

app = FastAPI(
    title="MedPlan AI",
    description="Personalized Treatment Plan Generation System",
    version="1.0.0"
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.on_event("startup")
async def startup():
    init_db()
    print("[OK] MedPlan AI backend started - DB initialized")
    print("[>>] Open http://localhost:8000 in your browser")

# API routes
app.include_router(patients.router, prefix="/api/patients", tags=["patients"])
app.include_router(treatment.router, prefix="/api/treatment", tags=["treatment"])
app.include_router(interactions.router, prefix="/api/interactions", tags=["interactions"])

# Serve static frontend
static_dir = os.path.join(os.path.dirname(__file__), "static")
if os.path.exists(static_dir):
    app.mount("/static", StaticFiles(directory=static_dir), name="static")

@app.get("/")
def root():
    return FileResponse(os.path.join(static_dir, "index.html"))

@app.get("/health")
def health():
    return {"status": "healthy"}

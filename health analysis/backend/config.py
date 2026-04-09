from dotenv import load_dotenv
import os

load_dotenv()

class Settings:
    def __init__(self):
        self.GEMINI_API_KEY = os.getenv("GEMINI_API_KEY", "")
        self.PUBMED_API_KEY = os.getenv("PUBMED_API_KEY", "")
        self.DATABASE_URL = os.getenv("DATABASE_URL", "sqlite:///./medplan.db")
        self.APP_ENV = os.getenv("APP_ENV", "development")

settings = Settings()

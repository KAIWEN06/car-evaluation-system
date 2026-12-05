import os
from pathlib import Path

from dotenv import load_dotenv

BASE_DIR = Path(__file__).resolve().parent
load_dotenv(BASE_DIR / ".env")


def _database_url() -> str:
    url = os.getenv("DATABASE_URL") or f"sqlite:///{BASE_DIR / 'local.db'}"
    # Render/Heroku memberi skema postgres://; SQLAlchemy butuh nama driver.
    for prefix in ("postgres://", "postgresql://"):
        if url.startswith(prefix):
            return "postgresql+psycopg://" + url[len(prefix):]
    return url


DATABASE_URL = _database_url()
CORS_ORIGINS = [o.strip().rstrip("/") for o in os.getenv("CORS_ORIGINS", "http://localhost:5173").split(",") if o.strip()]
CORS_ORIGIN_REGEX = os.getenv("CORS_ORIGIN_REGEX") or None
ADMIN_TOKEN = os.getenv("ADMIN_TOKEN") or None
ON_VERCEL = bool(os.getenv("VERCEL"))
HOSTED = ON_VERCEL or bool(os.getenv("RENDER"))
MAX_HISTORY = 5000
MAX_UPLOAD_BYTES = 2 * 1024 * 1024
DEFAULT_DATASET = BASE_DIR / "data" / "car_evaluation.arff"

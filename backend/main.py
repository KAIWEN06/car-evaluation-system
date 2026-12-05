from contextlib import asynccontextmanager

from fastapi import Depends, FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from sqlalchemy.orm import Session

import config
from db import Base, engine, get_db
from routers import dataset, model, predict
from schemas.schemas import HealthOut
from services import ml_service
from utils.guard import Guard


@asynccontextmanager
async def lifespan(_: FastAPI):
    Base.metadata.create_all(engine)
    yield


app = FastAPI(title="Car Evaluation MLP API", version="1.0.0", lifespan=lifespan,
              # Dokumentasi interaktif hanya untuk lokal.
              **({"docs_url": None, "redoc_url": None, "openapi_url": None} if config.HOSTED else {}))
# Ditambahkan sebelum CORS agar respons 429/413 tetap membawa header CORS.
app.add_middleware(Guard)
app.add_middleware(
    CORSMiddleware,
    allow_origins=config.CORS_ORIGINS,
    allow_origin_regex=config.CORS_ORIGIN_REGEX,
    allow_methods=["GET", "POST", "DELETE"],
    allow_headers=["Content-Type", "X-Admin-Token"],
)


@app.exception_handler(ml_service.ModelNotTrained)
def not_trained(_: Request, __: Exception):
    return JSONResponse({"detail": "Model belum dilatih. Jalankan training terlebih dahulu."}, status_code=409)


@app.get("/api/health", response_model=HealthOut, tags=["health"])
def health(db: Session = Depends(get_db)):
    return {"status": "ok", "database": engine.dialect.name,
            "model_trained": ml_service.latest(db) is not None,
            "admin_token_required": bool(config.ADMIN_TOKEN)}


app.include_router(dataset.router)
app.include_router(model.router)
app.include_router(predict.router)

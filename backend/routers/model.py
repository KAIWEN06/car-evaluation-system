from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from db import get_db
from schemas.schemas import EvaluationOut, ModelStatus, TrainParams
from services import ml_service
from utils.security import require_admin

router = APIRouter(prefix="/api/model", tags=["model"])


@router.post("/train", response_model=ModelStatus, dependencies=[Depends(require_admin)])
def train(params: TrainParams | None = None, db: Session = Depends(get_db)):
    params = params or TrainParams()
    if any(not 1 <= n <= 256 for n in params.hidden_layers):
        raise HTTPException(422, "Jumlah neuron tiap hidden layer harus 1-256.")
    if not ml_service.train_lock.acquire(blocking=False):
        raise HTTPException(409, "Pelatihan lain sedang berjalan.")
    try:
        result = ml_service.train(db, params.model_dump())
    except ValueError as exc:
        raise HTTPException(422, f"Pelatihan gagal: {exc}")
    finally:
        ml_service.train_lock.release()
    return {**result, "training": False}


@router.get("/status", response_model=ModelStatus)
def status(db: Session = Depends(get_db)):
    return ml_service.status(db)


@router.get("/evaluation", response_model=EvaluationOut)
def evaluation(db: Session = Depends(get_db)):
    return ml_service.evaluation(db)

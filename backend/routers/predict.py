from fastapi import APIRouter, Depends, Query
from fastapi.responses import Response
from sqlalchemy.orm import Session

from db import get_db
from models.tables import PredictionRecord
from schemas.schemas import CarFeatures, ClassLabel, HistoryOut, PredictOut
from services import history_service, ml_service
from utils.security import require_admin

router = APIRouter(prefix="/api", tags=["prediction"])


@router.post("/predict", response_model=PredictOut)
def predict(features: CarFeatures, db: Session = Depends(get_db)):
    values = features.model_dump()
    result, probabilities, model_id = ml_service.predict(db, values)
    record = PredictionRecord(**values, result=result, confidence=probabilities[result], model_id=model_id)
    db.add(record)
    db.commit()
    history_service.trim(db, record.id)
    return {**history_service.serialize(record), "probabilities": probabilities}


@router.get("/history", response_model=HistoryOut)
def history(search: str | None = Query(None, max_length=100), result: ClassLabel | None = None,
            page: int = Query(1, ge=1, le=100_000), page_size: int = Query(10, ge=1, le=100),
            db: Session = Depends(get_db)):
    return history_service.listing(db, search, result, page, page_size)


@router.get("/history/export")
def export(search: str | None = Query(None, max_length=100), result: ClassLabel | None = None,
           db: Session = Depends(get_db)):
    return Response(history_service.export_csv(db, search, result), media_type="text/csv",
                    headers={"Content-Disposition": 'attachment; filename="prediction_history.csv"'})


@router.delete("/history", dependencies=[Depends(require_admin)])
def clear(db: Session = Depends(get_db)) -> dict[str, int]:
    return {"deleted": history_service.clear(db)}

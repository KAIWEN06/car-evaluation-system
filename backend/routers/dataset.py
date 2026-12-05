from fastapi import APIRouter, Depends, File, HTTPException, Query, UploadFile
from fastapi.responses import Response
from sqlalchemy.orm import Session

import config
from db import get_db
from schemas.schemas import DatasetInfo, DatasetPreview, PreprocessingOut, SplitParams
from services import dataset_service, ml_service
from utils.parsing import COLUMNS, TARGET
from utils.security import require_admin

router = APIRouter(prefix="/api", tags=["dataset"])


@router.get("/dataset", response_model=DatasetInfo)
def dataset_info(db: Session = Depends(get_db)):
    return dataset_service.info(db)


@router.get("/dataset/preview", response_model=DatasetPreview)
def preview(page: int = Query(1, ge=1, le=100_000), page_size: int = Query(15, ge=1, le=100),
            search: str | None = Query(None, max_length=100),
            buying: str | None = None, maint: str | None = None, doors: str | None = None,
            persons: str | None = None, lug_boot: str | None = None, safety: str | None = None,
            target: str | None = Query(None, alias="class"), db: Session = Depends(get_db)):
    df, _, _ = dataset_service.load_active(db)
    df = dataset_service.filtered(df, search, {
        "buying": buying, "maint": maint, "doors": doors, "persons": persons,
        "lug_boot": lug_boot, "safety": safety, TARGET: target})
    start = (page - 1) * page_size
    return {"total": len(df), "page": page, "page_size": page_size, "columns": COLUMNS,
            "rows": df.iloc[start:start + page_size].fillna("?").to_dict("records")}


@router.get("/dataset/download")
def download(db: Session = Depends(get_db)):
    df, _, _ = dataset_service.load_active(db)
    return Response(df.to_csv(index=False), media_type="text/csv",
                    headers={"Content-Disposition": 'attachment; filename="car_evaluation.csv"'})


@router.post("/dataset/upload", response_model=DatasetInfo, dependencies=[Depends(require_admin)])
def upload(file: UploadFile = File(...), db: Session = Depends(get_db)):
    content = file.file.read(config.MAX_UPLOAD_BYTES + 1)
    if len(content) > config.MAX_UPLOAD_BYTES:
        raise HTTPException(413, "Ukuran file maksimal 2 MB.")
    try:
        dataset_service.save_upload(db, file.filename or "dataset", content)
    except ValueError as exc:
        raise HTTPException(422, str(exc))
    return dataset_service.info(db)


@router.post("/preprocessing", response_model=PreprocessingOut)
def preprocessing(params: SplitParams | None = None, db: Session = Depends(get_db)):
    params = params or SplitParams()
    df, _, _ = dataset_service.load_active(db)
    try:
        return ml_service.preprocess(df, params.test_size, params.random_state)
    except ValueError as exc:
        raise HTTPException(422, str(exc))

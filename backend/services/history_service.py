import csv
import io
from datetime import timezone

from sqlalchemy import String, cast, delete, func, or_, select
from sqlalchemy.orm import Session

import config
from models.tables import PredictionRecord
from utils.parsing import FEATURES

FIELDS = ["id", "created_at", *FEATURES, "result", "confidence", "model_id"]


def serialize(r: PredictionRecord) -> dict:
    data = {f: getattr(r, f) for f in FIELDS}
    created = r.created_at if r.created_at.tzinfo else r.created_at.replace(tzinfo=timezone.utc)
    data["created_at"] = created.isoformat()
    return data


def _query(search: str | None, result: str | None):
    query = select(PredictionRecord)
    if result:
        query = query.where(PredictionRecord.result == result)
    for term in (search or "").lower().split():
        columns = [getattr(PredictionRecord, f) for f in [*FEATURES, "result"]]
        columns.append(cast(PredictionRecord.created_at, String))
        query = query.where(or_(*(c.contains(term, autoescape=True) for c in columns)))
    return query


def listing(db: Session, search, result, page: int, page_size: int) -> dict:
    query = _query(search, result)
    total = db.scalar(select(func.count()).select_from(query.subquery()))
    rows = db.scalars(query.order_by(PredictionRecord.id.desc())
                      .offset((page - 1) * page_size).limit(page_size))
    return {"total": total, "page": page, "page_size": page_size, "items": [serialize(r) for r in rows]}


def export_csv(db: Session, search, result) -> str:
    buffer = io.StringIO()
    writer = csv.DictWriter(buffer, fieldnames=FIELDS)
    writer.writeheader()
    for r in db.scalars(_query(search, result).order_by(PredictionRecord.id.desc())):
        writer.writerow(serialize(r))
    return buffer.getvalue()


def clear(db: Session) -> int:
    deleted = db.execute(delete(PredictionRecord)).rowcount
    db.commit()
    return deleted


def trim(db: Session, newest_id: int) -> None:
    """Buang riwayat lama agar permintaan berulang tidak memenuhi database."""
    db.execute(delete(PredictionRecord).where(PredictionRecord.id <= newest_id - config.MAX_HISTORY))
    db.commit()

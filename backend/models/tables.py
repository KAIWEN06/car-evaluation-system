from datetime import datetime, timezone

from sqlalchemy import JSON, DateTime, Float, Integer, LargeBinary, String, Text
from sqlalchemy.orm import Mapped, mapped_column

from db import Base


def now() -> datetime:
    return datetime.now(timezone.utc)


class DatasetRecord(Base):
    """Dataset hasil unggahan. Baris terbaru menjadi dataset aktif."""
    __tablename__ = "datasets"
    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    name: Mapped[str] = mapped_column(String(255))
    csv_text: Mapped[str] = mapped_column(Text)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=now)


class ModelRecord(Base):
    """Pipeline joblib + hasil evaluasinya, disimpan di database agar bertahan setelah redeploy."""
    __tablename__ = "trained_models"
    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    blob: Mapped[bytes] = mapped_column(LargeBinary)
    sklearn_version: Mapped[str] = mapped_column(String(32))
    info: Mapped[dict] = mapped_column(JSON)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=now)


class PredictionRecord(Base):
    __tablename__ = "predictions"
    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    buying: Mapped[str] = mapped_column(String(10))
    maint: Mapped[str] = mapped_column(String(10))
    doors: Mapped[str] = mapped_column(String(10))
    persons: Mapped[str] = mapped_column(String(10))
    lug_boot: Mapped[str] = mapped_column(String(10))
    safety: Mapped[str] = mapped_column(String(10))
    result: Mapped[str] = mapped_column(String(10), index=True)
    confidence: Mapped[float] = mapped_column(Float)
    model_id: Mapped[int] = mapped_column(Integer)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=now)

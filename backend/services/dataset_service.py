import io

import pandas as pd
from sqlalchemy import select
from sqlalchemy.orm import Session

import config
from models.tables import DatasetRecord
from utils.parsing import COLUMNS, DOMAINS, FEATURES, TARGET, parse_dataset

DESCRIPTIONS = {
    "buying": "Harga pembelian mobil",
    "maint": "Biaya perawatan mobil",
    "doors": "Jumlah pintu",
    "persons": "Kapasitas penumpang",
    "lug_boot": "Ukuran bagasi",
    "safety": "Tingkat keselamatan",
    "class": "Kategori penerimaan mobil",
}


def load_active(db: Session) -> tuple[pd.DataFrame, str, str]:
    """Kembalikan (dataframe, nama, sumber) dataset aktif."""
    record = db.scalars(select(DatasetRecord).order_by(DatasetRecord.id.desc()).limit(1)).first()
    if record:
        return parse_dataset("stored.csv", record.csv_text.encode()), record.name, "upload"
    path = config.DEFAULT_DATASET
    return parse_dataset(path.name, path.read_bytes()), path.name, "default"


def save_upload(db: Session, filename: str, content: bytes) -> None:
    df = parse_dataset(filename, content)
    buffer = io.StringIO()
    df.to_csv(buffer, index=False)
    db.add(DatasetRecord(name=filename[:255], csv_text=buffer.getvalue()))
    db.commit()


def distribution(series: pd.Series) -> dict[str, int]:
    counts = series.value_counts()
    return {label: int(counts.get(label, 0)) for label in DOMAINS[TARGET]}


def info(db: Session) -> dict:
    df, name, source = load_active(db)
    return {
        "name": name, "source": source, "instances": len(df), "n_features": len(FEATURES),
        "target": TARGET, "classes": DOMAINS[TARGET],
        "attributes": [
            {"name": c, "description": DESCRIPTIONS[c], "values": DOMAINS[c],
             "role": "target" if c == TARGET else "prediktor", "type": "nominal",
             "missing": int(df[c].isna().sum())}
            for c in COLUMNS
        ],
        "class_distribution": distribution(df[TARGET]),
    }


def filtered(df: pd.DataFrame, search: str | None, filters: dict[str, str | None]) -> pd.DataFrame:
    for column, value in filters.items():
        if value:
            df = df[df[column] == value]
    # Setiap kata harus cocok dengan salah satu kolom.
    for term in (search or "").lower().split():
        mask = pd.Series(False, index=df.index)
        for column in COLUMNS:
            mask |= df[column].fillna("").str.contains(term, regex=False)
        df = df[mask]
    return df

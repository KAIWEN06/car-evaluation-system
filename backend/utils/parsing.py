import csv
import io

import pandas as pd
from scipy.io import arff

FEATURES = ["buying", "maint", "doors", "persons", "lug_boot", "safety"]
TARGET = "class"
COLUMNS = FEATURES + [TARGET]
DOMAINS = {
    "buying": ["vhigh", "high", "med", "low"],
    "maint": ["vhigh", "high", "med", "low"],
    "doors": ["2", "3", "4", "5more"],
    "persons": ["2", "4", "more"],
    "lug_boot": ["small", "med", "big"],
    "safety": ["low", "med", "high"],
    "class": ["unacc", "acc", "good", "vgood"],
}


def parse_dataset(filename: str, content: bytes) -> pd.DataFrame:
    """Baca ARFF/CSV menjadi DataFrame string dan validasi skema Car Evaluation."""
    try:
        text = content.decode("utf-8-sig")
    except UnicodeDecodeError:
        raise ValueError("File harus berupa teks UTF-8.")
    name = filename.lower()
    if not name.endswith((".arff", ".csv")):
        raise ValueError("Format file harus .arff atau .csv.")
    try:
        if name.endswith(".arff"):
            data, _ = arff.loadarff(io.StringIO(text))
            df = pd.DataFrame(data)
            df = df.apply(lambda s: s.map(lambda v: v.decode() if isinstance(v, bytes) else str(v)))
        else:
            first = next(csv.reader(io.StringIO(text)), [])
            # Tanpa header hanya jika baris pertama berbentuk data: 7 nilai, diawali kategori buying.
            has_header = not (len(first) == len(COLUMNS) and first[0].strip() in DOMAINS["buying"])
            df = pd.read_csv(io.StringIO(text), dtype=str, keep_default_na=False,
                             header=0 if has_header else None, names=None if has_header else COLUMNS,
                             index_col=False)
    except Exception as exc:
        raise ValueError(f"File tidak dapat dibaca: {exc}")

    df.columns = [str(c).strip().lower() for c in df.columns]
    df = df.rename(columns={"car": TARGET, "class_values": TARGET})
    missing = [c for c in COLUMNS if c not in df.columns]
    if missing:
        raise ValueError(f"Kolom tidak ditemukan: {', '.join(missing)}")
    df = df[COLUMNS].apply(lambda s: s.astype(str).str.strip())
    # "?" adalah penanda missing value pada ARFF.
    df = df.mask(df.isin(["", "?", "nan"]))

    for column, domain in DOMAINS.items():
        invalid = sorted(set(df[column].dropna()) - set(domain))
        if invalid:
            raise ValueError(f"Nilai tidak valid pada '{column}': {', '.join(invalid[:5])}")
    complete = df.dropna()
    counts = complete[TARGET].value_counts()
    if len(complete) < 40 or any(counts.get(c, 0) < 5 for c in DOMAINS[TARGET]):
        raise ValueError("Dataset minimal 40 baris lengkap dan 5 baris untuk setiap kelas.")
    return df.reset_index(drop=True)

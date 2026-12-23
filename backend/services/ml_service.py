"""Seluruh proses Machine Learning: preprocessing, training MLP, evaluasi, prediksi.

PETA FILE (cari dengan Ctrl+F pada penanda "# [n]"):
  [1] Konfigurasi & helper ........ fingerprint
  [2] Preprocessing ............... split (train/test), build_encoder (One-Hot), preprocess
  [3] Pembangunan model MLP ....... build_pipeline, fit_pipeline
  [4] Perhitungan metrik evaluasi . compute_metrics (accuracy, precision, recall, F1,
                                    Cohen's Kappa, confusion matrix, classification report)
  [5] Narasi analisis ............. analyse
  [6] Alur training lengkap ....... train, save_model
  [7] Status & akses model ........ latest, status, evaluation
  [8] Prediksi .................... predict
"""
import io
import threading
import time
import warnings
from datetime import timezone
from hashlib import sha256

import joblib
import pandas as pd
import sklearn
from sklearn.compose import ColumnTransformer
from sklearn.exceptions import ConvergenceWarning
from sklearn.metrics import (accuracy_score, classification_report, cohen_kappa_score,
                             confusion_matrix, f1_score, precision_score, recall_score)
from sklearn.model_selection import train_test_split
from sklearn.neural_network import MLPClassifier
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import OneHotEncoder
from sqlalchemy import delete, select
from sqlalchemy.orm import Session

from models.tables import ModelRecord
from services import dataset_service
from utils.parsing import DOMAINS, FEATURES, TARGET

# ======================= [1] KONFIGURASI & HELPER =======================
LABELS = DOMAINS[TARGET]
train_lock = threading.Lock()
_cache: dict[tuple, Pipeline] = {}


class ModelNotTrained(Exception):
    pass


def fingerprint(df: pd.DataFrame) -> str:
    return sha256(df.to_csv(index=False).encode()).hexdigest()


# ========================= [2] PREPROCESSING ============================
def split(df: pd.DataFrame, test_size: float, random_state: int):
    """Stratified split. Baris dengan missing value dibuang sebelum dibagi."""
    clean = df.dropna()
    return train_test_split(clean[FEATURES], clean[TARGET], test_size=test_size,
                            random_state=random_state, stratify=clean[TARGET])


def build_encoder() -> ColumnTransformer:
    return ColumnTransformer(
        [("onehot", OneHotEncoder(handle_unknown="ignore", sparse_output=False), FEATURES)],
        verbose_feature_names_out=False,
    )


def preprocess(df: pd.DataFrame, test_size: float, random_state: int) -> dict:
    X_train, X_test, y_train, y_test = split(df, test_size, random_state)
    encoder = build_encoder().fit(X_train)  # hanya data training
    names = encoder.get_feature_names_out().tolist()
    sample = encoder.transform(X_train.head(5))
    missing = {c: int(v) for c, v in df.isna().sum().items()}
    return {
        "instances": len(df), "missing_values": missing, "total_missing": sum(missing.values()),
        "duplicate_rows": int(df.duplicated().sum()), "raw_features": len(FEATURES),
        "encoded_features": len(names), "feature_names": names,
        "encoded_sample": [dict(zip(names, map(int, row))) for row in sample],
        "test_size": test_size, "random_state": random_state,
        "train_count": len(X_train), "test_count": len(X_test),
        "train_distribution": dataset_service.distribution(y_train),
        "test_distribution": dataset_service.distribution(y_test),
    }


# ======================== [5] NARASI ANALISIS ===========================
def analyse(m: dict) -> list[str]:
    """Narasi yang seluruhnya diturunkan dari angka hasil pengujian."""
    rows = m["classification_report"]
    worst = min(rows, key=lambda r: r["recall"])
    best = max(rows, key=lambda r: r["f1"])
    cm = m["confusion_matrix"]
    errors = [(cm[i][j], LABELS[i], LABELS[j]) for i in range(4) for j in range(4) if i != j and cm[i][j]]
    total = sum(map(sum, cm))
    wrong = sum(e[0] for e in errors)
    notes = [
        f"Model memprediksi benar {total - wrong} dari {total} data testing (accuracy {m['accuracy']:.2%}).",
        f"F1-Score macro {m['f1_macro']:.2%} dan Cohen's Kappa {m['cohen_kappa']:.4f}. Metrik macro memberi bobot "
        "sama pada setiap kelas, penting karena distribusi kelas tidak seimbang.",
        f"F1 tertinggi pada kelas '{best['label']}' ({best['f1']:.2%}); recall terendah pada kelas "
        f"'{worst['label']}' ({worst['recall']:.2%}, {worst['support']} data testing).",
    ]
    if errors:
        count, actual, predicted = max(errors)
        notes.append(f"Kesalahan terbanyak: kelas aktual '{actual}' diprediksi '{predicted}' sebanyak {count} data.")
    else:
        notes.append("Tidak ada salah klasifikasi pada data testing.")
    if not m["converged"]:
        notes.append("Peringatan: pelatihan mencapai batas iterasi sebelum konvergen.")
    notes.append("Hasil berlaku untuk pola pada Car Evaluation Dataset, bukan penilaian kelayakan teknis kendaraan.")
    return notes


# ==================== [3] PEMBANGUNAN MODEL MLP =========================
def build_pipeline(params: dict) -> Pipeline:
    """Pipeline = One-Hot Encoder -> MLPClassifier (hyperparameter dari form Training)."""
    return Pipeline([
        ("encoder", build_encoder()),
        ("mlp", MLPClassifier(
            hidden_layer_sizes=tuple(params["hidden_layers"]), activation=params["activation"],
            solver=params["solver"], learning_rate_init=params["learning_rate"],
            max_iter=params["max_iter"], alpha=params["alpha"], random_state=params["random_state"])),
    ])


def fit_pipeline(pipeline: Pipeline, X_train, y_train) -> tuple[bool, float]:
    """Latih model. Return (konvergen?, waktu training dalam detik)."""
    with warnings.catch_warnings(record=True) as caught:
        warnings.simplefilter("always", ConvergenceWarning)
        start = time.perf_counter()
        pipeline.fit(X_train, y_train)
        elapsed = time.perf_counter() - start
    converged = not any(issubclass(w.category, ConvergenceWarning) for w in caught)
    return converged, elapsed


# ================== [4] PERHITUNGAN METRIK EVALUASI =====================
def compute_metrics(y_true, y_pred) -> dict:
    """Semua rumus evaluasi ada di sini (memakai scikit-learn, rata-rata macro).

    accuracy  = benar / total          precision = TP / (TP + FP)
    recall    = TP / (TP + FN)         F1        = 2PR / (P + R)
    Cohen's Kappa = (po - pe) / (1 - pe)
    """
    common = {"labels": LABELS, "average": "macro", "zero_division": 0}
    report = classification_report(y_true, y_pred, labels=LABELS, output_dict=True, zero_division=0)
    return {
        "accuracy": float(accuracy_score(y_true, y_pred)),
        "precision_macro": float(precision_score(y_true, y_pred, **common)),
        "recall_macro": float(recall_score(y_true, y_pred, **common)),
        "f1_macro": float(f1_score(y_true, y_pred, **common)),
        "cohen_kappa": float(cohen_kappa_score(y_true, y_pred, labels=LABELS)),
        "labels": LABELS,
        "confusion_matrix": confusion_matrix(y_true, y_pred, labels=LABELS).tolist(),
        "classification_report": [
            {"label": c, "precision": report[c]["precision"], "recall": report[c]["recall"],
             "f1": report[c]["f1-score"], "support": int(report[c]["support"])}
            for c in LABELS
        ],
    }


# ==================== [6] ALUR TRAINING LENGKAP =========================
def save_model(db: Session, pipeline: Pipeline, info: dict) -> None:
    """Simpan model (joblib) ke database. Hanya model terbaru yang disimpan."""
    buffer = io.BytesIO()
    joblib.dump(pipeline, buffer)
    db.execute(delete(ModelRecord))
    db.add(ModelRecord(blob=buffer.getvalue(), sklearn_version=sklearn.__version__, info=info))
    db.commit()
    _cache.clear()


def train(db: Session, params: dict) -> dict:
    """Urutan: load data -> split -> build -> fit -> prediksi test -> metrik -> analisis -> simpan."""
    df, dataset_name, _ = dataset_service.load_active(db)
    X_train, X_test, y_train, y_test = split(df, params["test_size"], params["random_state"])
    pipeline = build_pipeline(params)
    converged, training_time = fit_pipeline(pipeline, X_train, y_train)

    start = time.perf_counter()
    y_pred = pipeline.predict(X_test)
    prediction_time = time.perf_counter() - start

    mlp = pipeline.named_steps["mlp"]
    info = {
        "dataset_name": dataset_name, "dataset_fingerprint": fingerprint(df), "params": params,
        "training_time": training_time, "prediction_time": prediction_time,
        "n_iter": int(mlp.n_iter_), "converged": converged,
        "train_count": len(X_train), "test_count": len(X_test),
        "encoded_features": len(pipeline.named_steps["encoder"].get_feature_names_out()),
        **compute_metrics(y_test, y_pred),
        "loss_curve": [float(v) for v in getattr(mlp, "loss_curve_", [])],  # kosong untuk lbfgs
    }
    info["analysis"] = analyse(info)
    save_model(db, pipeline, info)
    return status(db)


# ================== [7] STATUS & AKSES MODEL ============================
def latest(db: Session) -> ModelRecord | None:
    record = db.scalars(select(ModelRecord).order_by(ModelRecord.id.desc()).limit(1)).first()
    # Model dari versi scikit-learn lain tidak aman dimuat: anggap belum dilatih.
    if record and record.sklearn_version == sklearn.__version__:
        return record
    return None


def _describe(record: ModelRecord) -> dict:
    created = record.created_at if record.created_at.tzinfo else record.created_at.replace(tzinfo=timezone.utc)
    return {**record.info, "trained": True, "training": train_lock.locked(),
            "model_id": record.id, "trained_at": created.isoformat()}


def status(db: Session) -> dict:
    record = latest(db)
    if not record:
        return {"trained": False, "training": train_lock.locked()}
    df, _, _ = dataset_service.load_active(db)
    return {**_describe(record), "dataset_changed": fingerprint(df) != record.info["dataset_fingerprint"]}


def evaluation(db: Session) -> dict:
    if not latest(db):
        raise ModelNotTrained
    return status(db)


# ============================ [8] PREDIKSI ==============================
def predict(db: Session, features: dict[str, str]) -> tuple[str, dict[str, float], int]:
    record = latest(db)
    if not record:
        raise ModelNotTrained
    # id bisa terpakai ulang di SQLite, jadi waktu pembuatan ikut menjadi kunci cache.
    key = (record.id, record.created_at)
    pipeline = _cache.get(key)
    if pipeline is None:
        # Blob hanya berasal dari train() di atas, tidak pernah dari unggahan pengguna.
        pipeline = joblib.load(io.BytesIO(record.blob))
        _cache.clear()
        _cache[key] = pipeline
    row = pd.DataFrame([features], columns=FEATURES)
    proba = pipeline.predict_proba(row)[0]
    probabilities = {label: 0.0 for label in LABELS}
    probabilities.update({str(c): float(p) for c, p in zip(pipeline.classes_, proba)})
    return str(pipeline.predict(row)[0]), probabilities, record.id

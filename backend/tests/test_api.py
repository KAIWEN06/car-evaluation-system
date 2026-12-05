import os
import sys
import tempfile
from pathlib import Path

os.environ["DATABASE_URL"] = f"sqlite:///{Path(tempfile.mkdtemp()) / 'test.db'}"
os.environ["ADMIN_TOKEN"] = ""
sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from fastapi.testclient import TestClient  # noqa: E402

import config  # noqa: E402
from main import app  # noqa: E402
from services import ml_service  # noqa: E402

CAR = {"buying": "low", "maint": "low", "doors": "4", "persons": "4", "lug_boot": "big", "safety": "high"}


def test_full_flow():
    with TestClient(app) as client:
        assert client.get("/api/health").json()["model_trained"] is False
        assert client.get("/api/model/status").json()["trained"] is False
        assert client.get("/api/model/evaluation").status_code == 409
        assert client.post("/api/predict", json=CAR).status_code == 409

        info = client.get("/api/dataset").json()
        assert info["instances"] == 1728
        assert info["class_distribution"] == {"unacc": 1210, "acc": 384, "good": 69, "vgood": 65}
        assert client.get("/api/dataset/preview?class=vgood&search=low").json()["total"] > 0

        csv_bytes = client.get("/api/dataset/download").content
        assert client.post("/api/dataset/upload", files={"file": ("a.csv", csv_bytes)}).status_code == 200
        bad = client.post("/api/dataset/upload", files={"file": ("a.csv", b"x,y\n1,2")})
        assert bad.status_code == 422 and "Kolom tidak ditemukan" in bad.json()["detail"]
        headerless = csv_bytes.split(b"\n", 1)[1]
        assert client.post("/api/dataset/upload", files={"file": ("a.csv", headerless)}).json()["instances"] == 1728
        arff_bytes = config.DEFAULT_DATASET.read_bytes()
        assert client.post("/api/dataset/upload", files={"file": ("a.arff", arff_bytes)}).status_code == 200

        pre = client.post("/api/preprocessing", json={}).json()
        assert (pre["train_count"], pre["test_count"], pre["encoded_features"]) == (1382, 346, 21)
        assert pre["total_missing"] == 0 and pre["duplicate_rows"] == 0

        trained = client.post("/api/model/train", json={}).json()
        assert trained["trained"] and not trained["dataset_changed"]

        ev = client.get("/api/model/evaluation").json()
        assert sum(map(sum, ev["confusion_matrix"])) == 346
        diagonal = sum(ev["confusion_matrix"][i][i] for i in range(4))
        assert abs(ev["accuracy"] - diagonal / 346) < 1e-9
        print({k: ev[k] for k in ("accuracy", "precision_macro", "recall_macro", "f1_macro",
                                  "cohen_kappa", "training_time", "n_iter", "converged")})

        ml_service._cache.clear()  # paksa model dimuat ulang dari database
        pred = client.post("/api/predict", json=CAR).json()
        assert pred["result"] in ev["labels"] and abs(sum(pred["probabilities"].values()) - 1) < 1e-6
        assert client.post("/api/predict", json={**CAR, "doors": "9"}).status_code == 422

        assert client.get("/api/history?search=big").json()["total"] == 1
        assert "result" in client.get("/api/history/export").text
        config.ADMIN_TOKEN = "rahasia"
        assert client.delete("/api/history").status_code == 401
        assert client.delete("/api/history", headers={"X-Admin-Token": "rahasia"}).json() == {"deleted": 1}
        config.ADMIN_TOKEN = None

import test_api  # noqa: F401  (menyiapkan database uji dan sys.path)
from fastapi.testclient import TestClient

import config
from main import app
from utils import guard


def test_rate_limit_body_limit_and_fail_closed(monkeypatch):
    guard._hits.clear()
    monkeypatch.setattr(guard.time, "time", lambda: 1_000_000.0)
    with TestClient(app) as client:
        codes = [client.get("/api/history/export").status_code for _ in range(guard.LIMITS["heavy"] + 1)]
        assert codes[-2:] == [200, 429]

        origin = {"Origin": config.CORS_ORIGINS[0]}
        blocked = client.get("/api/history/export", headers=origin)
        assert blocked.headers["retry-after"] and blocked.headers["access-control-allow-origin"]

        assert client.post("/api/predict", content=b"x" * (guard.MAX_BODY + 1)).status_code == 413
        chunked = (b"x" * 1024 for _ in range(32))
        assert client.post("/api/predict", content=chunked).status_code == 413
        assert client.get("/api/history?page=99999999999999999999").status_code == 422
        assert client.get("/api/health").headers["x-content-type-options"] == "nosniff"

        monkeypatch.setattr(config, "HOSTED", True)
        monkeypatch.setattr(config, "ADMIN_TOKEN", None)
        assert client.delete("/api/history").status_code == 503
    guard._hits.clear()

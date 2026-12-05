"""Pembatas request, batas ukuran body, dan header keamanan (ASGI murni).

Hitungan disimpan di memori per proses. Di serverless (Vercel) tiap instance punya
hitungan sendiri, jadi ini lapisan kedua; serangan besar ditahan firewall hosting.
"""
import time

from starlette.datastructures import Headers, MutableHeaders
from starlette.responses import JSONResponse

import config

WINDOW = 60
MAX_KEYS = 10_000
# Batas per IP per menit. Cukup longgar untuk satu kelas yang berbagi IP Wi-Fi.
LIMITS = {"all": 240, "predict": 60, "heavy": 20, "admin": 10}
HEAVY_PATHS = {"/api/preprocessing", "/api/dataset/download", "/api/history/export"}
ADMIN_ROUTES = {("POST", "/api/dataset/upload"), ("POST", "/api/model/train"), ("DELETE", "/api/history")}
MAX_BODY = 16 * 1024
UPLOAD_PATH = "/api/dataset/upload"

_hits: dict[tuple[str, str], tuple[int, int]] = {}  # (ip, kelompok) -> (menit, jumlah)


def client_ip(scope, headers: Headers) -> str:
    # x-real-ip hanya dipercaya di Vercel, yang menimpanya; di tempat lain bisa dipalsukan.
    if config.ON_VERCEL and headers.get("x-real-ip"):
        return headers["x-real-ip"]
    return (scope.get("client") or ("unknown",))[0]


def allow(ip: str, group: str, now: float) -> bool:
    minute = int(now // WINDOW)
    if len(_hits) >= MAX_KEYS:
        for key in [k for k, v in _hits.items() if v[0] != minute]:
            del _hits[key]
        if len(_hits) >= MAX_KEYS:
            _hits.clear()
    start, count = _hits.get((ip, group), (minute, 0))
    count = count + 1 if start == minute else 1
    _hits[(ip, group)] = (minute, count)
    return count <= LIMITS[group]


class Guard:
    def __init__(self, app):
        self.app = app

    async def __call__(self, scope, receive, send):
        if scope["type"] != "http":
            return await self.app(scope, receive, send)
        headers = Headers(scope=scope)
        method, path = scope["method"], scope["path"].rstrip("/")

        async def send_secure(message):
            if message["type"] == "http.response.start":
                out = MutableHeaders(scope=message)
                out["X-Content-Type-Options"] = "nosniff"
                out["X-Frame-Options"] = "DENY"
                out["Referrer-Policy"] = "no-referrer"
            await send(message)

        async def reject(status, detail, extra=None):
            await JSONResponse({"detail": detail}, status, extra)(scope, receive, send_secure)

        now = time.time()
        ip = client_ip(scope, headers)
        groups = ["all"]
        if (method, path) in ADMIN_ROUTES:
            groups.append("admin")  # juga memperlambat tebak token
        elif path == "/api/predict":
            groups.append("predict")
        elif path in HEAVY_PATHS:
            groups.append("heavy")
        if not all(allow(ip, g, now) for g in groups):
            wait = WINDOW - int(now % WINDOW)
            return await reject(429, f"Terlalu banyak permintaan. Coba lagi dalam {wait} detik.",
                                {"Retry-After": str(wait)})

        # Sisa 64 KB untuk pembungkus multipart.
        limit = config.MAX_UPLOAD_BYTES + 64 * 1024 if path == UPLOAD_PATH else MAX_BODY
        too_large = "Ukuran permintaan terlalu besar (unggahan maksimal 2 MB)."
        length = headers.get("content-length", "")
        if length.isdigit() and int(length) > limit:
            return await reject(413, too_large)

        # Body tanpa Content-Length (chunked) dihitung sambil dibaca, sebelum diteruskan.
        chunks, size = [], 0
        while True:
            message = await receive()
            if message["type"] != "http.request":
                return
            chunks.append(message.get("body", b""))
            size += len(chunks[-1])
            if size > limit:
                return await reject(413, too_large)
            if not message.get("more_body"):
                break
        pending = [{"type": "http.request", "body": b"".join(chunks), "more_body": False}]

        async def replay():
            return pending.pop() if pending else await receive()

        await self.app(scope, replay, send_secure)

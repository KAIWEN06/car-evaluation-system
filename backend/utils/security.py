import secrets

from fastapi import Header, HTTPException

import config


def require_admin(x_admin_token: str | None = Header(default=None)):
    """Wajib di hosting publik; di lokal aktif hanya jika ADMIN_TOKEN diisi."""
    if config.HOSTED and not config.ADMIN_TOKEN:
        raise HTTPException(503, "Aksi admin dinonaktifkan: ADMIN_TOKEN belum diisi di server.")
    if config.ADMIN_TOKEN and not secrets.compare_digest(
        (x_admin_token or "").encode(), config.ADMIN_TOKEN.encode()
    ):
        raise HTTPException(401, "Token admin salah atau belum diisi (menu Tentang Sistem).")

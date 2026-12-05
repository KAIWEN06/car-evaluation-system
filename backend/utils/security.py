import secrets

from fastapi import Header, HTTPException

import config


def require_admin(x_admin_token: str | None = Header(default=None)):
    """Aktif hanya jika ADMIN_TOKEN diisi (disarankan pada deployment publik)."""
    if config.ADMIN_TOKEN and not secrets.compare_digest(
        (x_admin_token or "").encode(), config.ADMIN_TOKEN.encode()
    ):
        raise HTTPException(401, "Token admin salah atau belum diisi (menu Tentang Sistem).")

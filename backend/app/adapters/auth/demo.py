"""Auth de démo (local et tests) : pas d'e-mail, le lien est renvoyé directement.

Jeton sans secret : n'importe qui peut se connecter avec n'importe quel e-mail. Jamais en production
(container.py refuse de démarrer avec APP_ENV=production).
"""
from __future__ import annotations

import base64
import hashlib
from urllib.parse import quote

from ...domain.accounts import Session, Utilisateur

_PREFIX = "demo."


def _token(email: str) -> str:
    return _PREFIX + base64.urlsafe_b64encode(email.encode()).decode().rstrip("=")


def _email(token: str) -> str | None:
    if not token.startswith(_PREFIX):
        return None
    raw = token[len(_PREFIX):]
    try:
        return base64.urlsafe_b64decode(raw + "=" * (-len(raw) % 4)).decode()
    except (ValueError, UnicodeDecodeError):
        return None


class DemoAuthProvider:
    def send_magic_link(self, email: str, redirect_to: str) -> str | None:
        t = _token(email)
        return f"{redirect_to}#access_token={quote(t)}&refresh_token={quote(t)}&expires_in=3600"

    def user_from_token(self, access_token: str) -> Utilisateur | None:
        email = _email(access_token)
        if not email or "@" not in email:
            return None
        return Utilisateur(id="demo-" + hashlib.sha256(email.encode()).hexdigest()[:24], email=email)

    def refresh(self, refresh_token: str) -> Session | None:
        u = self.user_from_token(refresh_token)
        return Session(refresh_token, refresh_token, 3600, u) if u else None

    def delete_user(self, user_id: str) -> None:
        return None

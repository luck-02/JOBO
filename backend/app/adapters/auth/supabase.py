"""Auth Supabase (GoTrue) par lien magique, via son API REST.

- La clé publique (anon) sert à envoyer le lien, vérifier un jeton et le rafraîchir.
- La clé service_role sert seulement à supprimer un compte (RGPD). Les deux restent côté serveur.
"""
from __future__ import annotations

import hashlib
import threading
import time

import httpx

from ...domain.accounts import Session, Utilisateur
from ...domain.errors import UserFacingError

_CACHE_TTL = 60          # secondes : évite un appel à Supabase à chaque requête
_CACHE_MAX = 5000


class SupabaseAuthProvider:
    def __init__(self, url: str, anon_key: str, service_key: str = "",
                 transport: httpx.BaseTransport | None = None):
        if not url or not anon_key:
            raise ValueError("SUPABASE_URL et SUPABASE_ANON_KEY sont requis avec AUTH_PROVIDER=supabase")
        self._http = httpx.Client(base_url=url.rstrip("/") + "/auth/v1", timeout=10, transport=transport)
        self._anon = anon_key
        self._service = service_key
        self._cache: dict[str, tuple[float, Utilisateur]] = {}
        self._lock = threading.Lock()

    def _h(self, bearer: str | None = None) -> dict[str, str]:
        return {"apikey": self._anon, "Authorization": f"Bearer {bearer or self._anon}"}

    def send_magic_link(self, email: str, redirect_to: str) -> str | None:
        r = self._http.post("/otp", params={"redirect_to": redirect_to}, headers=self._h(),
                            json={"email": email, "create_user": True})
        if r.status_code == 429:
            raise UserFacingError("Trop de demandes, réessaie dans une minute")
        if r.status_code >= 400:
            raise UserFacingError("Impossible d'envoyer le lien pour le moment")
        return None

    def user_from_token(self, access_token: str) -> Utilisateur | None:
        key = hashlib.sha256(access_token.encode()).hexdigest()
        now = time.monotonic()
        with self._lock:
            hit = self._cache.get(key)
            if hit and hit[0] > now:
                return hit[1]
        try:
            r = self._http.get("/user", headers=self._h(access_token))
        except httpx.HTTPError:
            return None
        if r.status_code != 200:
            return None
        d = r.json()
        if not d.get("id"):
            return None
        u = Utilisateur(id=str(d["id"]), email=str(d.get("email") or ""))
        with self._lock:
            if len(self._cache) >= _CACHE_MAX:
                self._cache.clear()
            self._cache[key] = (now + _CACHE_TTL, u)
        return u

    def refresh(self, refresh_token: str) -> Session | None:
        try:
            r = self._http.post("/token", params={"grant_type": "refresh_token"}, headers=self._h(),
                                json={"refresh_token": refresh_token})
        except httpx.HTTPError:
            return None
        if r.status_code != 200:
            return None
        d = r.json()
        user = d.get("user") or {}
        if not d.get("access_token") or not user.get("id"):
            return None
        return Session(d["access_token"], d.get("refresh_token", ""), int(d.get("expires_in", 3600)),
                       Utilisateur(str(user["id"]), str(user.get("email") or "")))

    def delete_user(self, user_id: str) -> None:
        if not self._service:
            raise RuntimeError("SUPABASE_SERVICE_ROLE_KEY requis pour supprimer un compte")
        r = self._http.delete(f"/admin/users/{user_id}",
                              headers={"apikey": self._service, "Authorization": f"Bearer {self._service}"})
        if r.status_code not in (200, 204, 404):
            raise RuntimeError(f"Suppression du compte refusée par Supabase ({r.status_code})")
        with self._lock:
            self._cache.clear()

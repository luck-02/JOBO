"""Stockage des PDF générés dans Supabase Storage (bucket privé), via son API REST.

Utile quand le disque de l'hébergeur est éphémère (Render gratuit) : les fichiers survivent aux redémarrages.
La clé service_role reste côté serveur ; le bucket n'est jamais public, les PDF passent par /api/files.
"""
from __future__ import annotations

import re

import httpx

_KEY_RE = re.compile(r"^[A-Za-z0-9_.-]{1,64}/[A-Za-z0-9_.-]{1,160}$")


class SupabaseFileStorage:
    def __init__(self, url: str, service_key: str, bucket: str = "documents",
                 transport: httpx.BaseTransport | None = None):
        if not url or not service_key:
            raise ValueError("SUPABASE_URL et SUPABASE_SERVICE_ROLE_KEY sont requis avec STORAGE_PROVIDER=supabase")
        self._http = httpx.Client(base_url=url.rstrip("/") + "/storage/v1", timeout=20, transport=transport,
                                  headers={"apikey": service_key, "Authorization": f"Bearer {service_key}"})
        self._bucket = bucket

    def _path(self, key: str) -> str:
        if not _KEY_RE.match(key) or ".." in key:
            raise ValueError("clé invalide")
        return f"/object/{self._bucket}/{key}"

    def put(self, key: str, data: bytes) -> None:
        r = self._http.post(self._path(key), content=data,
                            headers={"Content-Type": "application/pdf", "x-upsert": "true"})
        r.raise_for_status()

    def get(self, key: str) -> bytes | None:
        try:
            r = self._http.get(self._path(key))
        except ValueError:
            return None
        return r.content if r.status_code == 200 else None

    def delete(self, key: str) -> None:
        try:
            self._http.delete(self._path(key))
        except ValueError:
            return

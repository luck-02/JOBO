"""Comptes et paliers : règles pures, sans dépendance technique.

Un invité est identifié par l'id anonyme de son navigateur. Un inscrit par « u:<id du fournisseur d'auth> ».
Le « : » est refusé dans l'id d'invité, donc personne ne peut se faire passer pour un inscrit.
"""
from __future__ import annotations

import re
from dataclasses import dataclass, replace
from enum import StrEnum

from .models import Profile
from .swipe import Preferences, Reaction
from .tracking import Candidature

PREFIXE_COMPTE = "u:"
_EMAIL_RE = re.compile(r"^[^@\s]{1,64}@[^@\s]{1,190}\.[A-Za-z]{2,24}$")


class Palier(StrEnum):
    INVITE = "invite"
    INSCRIT = "inscrit"
    PREMIUM = "premium"   # prévu, pas encore vendu


@dataclass(frozen=True)
class Utilisateur:
    """Ce que le fournisseur d'auth nous apprend sur une personne connectée."""
    id: str
    email: str


@dataclass(frozen=True)
class Session:
    access_token: str
    refresh_token: str
    expires_in: int
    utilisateur: Utilisateur


def owner_du_compte(user_id: str) -> str:
    return PREFIXE_COMPTE + user_id


def est_compte(owner_id: str) -> bool:
    return owner_id.startswith(PREFIXE_COMPTE)


def palier_de(owner_id: str) -> Palier:
    return Palier.INSCRIT if est_compte(owner_id) else Palier.INVITE


def sujet_quota(owner_id: str, ip: str) -> str:
    """Un inscrit est compté par compte (même s'il change de réseau), un invité par adresse IP."""
    return owner_id if est_compte(owner_id) else "ip:" + ip


def email_valide(email: str) -> str | None:
    e = email.strip().lower()
    return e if _EMAIL_RE.match(e) else None


# ---------- Rattachement des données d'un invité à son compte ----------
# Règle : ce qui existe déjà sur le compte gagne, le reste de l'invité est ajouté.

def profil_a_garder(compte: Profile | None, invite: Profile | None, owner: str) -> Profile | None:
    """Le profil de l'invité remplace celui du compte seulement si le compte n'a pas encore de CV."""
    if invite is None or (compte is not None and compte.is_onboarded()):
        return None
    if not invite.is_onboarded() and compte is not None:
        return None
    return replace(invite, owner_id=owner)


def preferences_a_garder(compte: Preferences | None, invite: Preferences | None) -> Preferences | None:
    return invite if compte is None and invite is not None else None


def reactions_a_ajouter(compte: list[Reaction], invite: list[Reaction], owner: str) -> list[Reaction]:
    deja = {r.offer_id for r in compte}
    return [replace(r, owner_id=owner) for r in invite if r.offer_id not in deja]


def candidatures_a_ajouter(compte: list[Candidature], invite: list[Candidature], owner: str) -> list[Candidature]:
    deja = {c.offer_id for c in compte if c.offer_id}
    return [replace(c, owner_id=owner) for c in invite if not c.offer_id or c.offer_id not in deja]

"""Catalogue d'offres réelles : règles de tri à l'import, sans aucune technique.

Les offres sont collectées chaque jour dans des sources officielles (France Travail, La bonne alternance),
puis rangées dans la base. Pour l'instant on écarte les offres publiées par des écoles ou des centres de
formation : souvent des « alternances » qui sont en fait une inscription à une formation.
"""
from __future__ import annotations

import re
from dataclasses import dataclass, field
from datetime import date, timedelta

from .ats import normalize
from .models import ContractType, Offer

# Une offre que l'on ne revoit plus dans sa source depuis ce délai est retirée du catalogue.
JOURS_SANS_NOUVELLES = 7
# Durée de vie par défaut quand la source ne donne pas de date d'expiration.
JOURS_DE_VIE_PAR_DEFAUT = 60


@dataclass
class OffreCollectee:
    """Une offre telle qu'une source la donne, avec les signaux qui servent au tri."""
    offer: Offer
    naf: str = ""                    # code NAF de l'employeur (ex. "85.59A")
    deleguee_a_un_cfa: bool = False  # La bonne alternance : offre gérée par un CFA pour l'entreprise


@dataclass
class Zone:
    """Ce que l'on va chercher dans une source : un département et un type de contrat."""
    departement: str
    contrat: ContractType


@dataclass
class BilanImport:
    collectees: int = 0
    ecoles_exclues: int = 0
    doublons: int = 0
    enregistrees: int = 0
    retirees: int = 0
    erreurs: list[str] = field(default_factory=list)


# Section P de la nomenclature NAF : enseignement (écoles, CFA, organismes de formation).
_NAF_ENSEIGNEMENT = "85"

# Mots qui, dans le NOM de l'employeur, désignent une école ou un organisme de formation.
_MOTS_ECOLE = (
    "ecole", "cfa", "campus", "academy", "academie", "business school", "school",
    "lycee", "universite", "iut", "greta", "afpa", "centre de formation", "organisme de formation",
    "formation", "formations", "iscod", "studi", "openclassrooms", "ifocop", "sup de vinci",
    "my digital school", "hitema", "ipssi", "esgi", "efab", "ipac", "aftral", "promotrans", "cesi",
)
_RE_MOTS_ECOLE = re.compile(r"\b(" + "|".join(re.escape(m) for m in _MOTS_ECOLE) + r")\b")

# Tournures, dans la DESCRIPTION, typiques d'une école qui recrute des élèves plutôt que d'un employeur.
_PHRASES_ECOLE = (
    "notre ecole", "notre cfa", "notre centre de formation", "notre organisme de formation",
    "nos entreprises partenaires", "l'une de nos entreprises partenaires", "pour le compte de nos partenaires",
    "frais de scolarite", "integrer notre formation", "rejoindre notre formation", "rejoins notre formation",
    "inscription a notre formation", "notre programme bachelor", "notre bachelor", "notre mba",
    "nous t'aidons a trouver ton entreprise", "nous vous aidons a trouver votre entreprise",
    "trouver une entreprise d'accueil",
)


def est_ecole(o: OffreCollectee) -> bool:
    """Vrai si l'offre vient d'une école ou d'un organisme de formation."""
    if o.deleguee_a_un_cfa:
        return True
    if o.naf.replace(".", "").strip()[:2] == _NAF_ENSEIGNEMENT:
        return True
    if _RE_MOTS_ECOLE.search(normalize(o.offer.entreprise)):
        return True
    desc = normalize(o.offer.description).replace("’", "'")
    return any(p in desc for p in _PHRASES_ECOLE)


def cle_doublon(offer: Offer) -> str:
    """Même intitulé, même entreprise, même lieu : c'est la même offre publiée deux fois."""
    return "|".join(normalize(x) for x in (offer.intitule, offer.entreprise, offer.lieu))


def date_expiration(offer: Offer, aujourd_hui: date) -> str:
    if offer.date_expiration:
        return offer.date_expiration
    base = _date(offer.date_publication) or aujourd_hui
    return (base + timedelta(days=JOURS_DE_VIE_PAR_DEFAUT)).isoformat()


def est_perimee(date_expiration_iso: str, vue_le_iso: str, aujourd_hui: date) -> bool:
    exp = _date(date_expiration_iso)
    vue = _date(vue_le_iso)
    if exp and exp < aujourd_hui:
        return True
    return bool(vue and vue < aujourd_hui - timedelta(days=JOURS_SANS_NOUVELLES))


def trier(collectees: list[OffreCollectee], aujourd_hui: date) -> tuple[list[Offer], BilanImport]:
    """Écarte écoles, doublons et offres expirées ; complète la date d'expiration."""
    bilan = BilanImport(collectees=len(collectees))
    vues: set[str] = set()
    gardees: list[Offer] = []
    for c in collectees:
        if est_ecole(c):
            bilan.ecoles_exclues += 1
            continue
        cle = cle_doublon(c.offer)
        if cle in vues:
            bilan.doublons += 1
            continue
        vues.add(cle)
        c.offer.date_expiration = date_expiration(c.offer, aujourd_hui)
        if _date(c.offer.date_expiration) and _date(c.offer.date_expiration) < aujourd_hui:
            continue
        gardees.append(c.offer)
    return gardees, bilan


def departement_depuis_code_postal(cp: str) -> str:
    cp = cp.strip()
    if not re.fullmatch(r"\d{5}", cp):
        return ""
    if cp.startswith("97"):
        return cp[:3]
    if cp.startswith("20"):
        return "2A" if int(cp) < 20200 else "2B"
    return cp[:2]


def _date(iso: str) -> date | None:
    try:
        return date.fromisoformat(iso[:10]) if iso else None
    except ValueError:
        return None

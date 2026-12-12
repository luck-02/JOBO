"""Adaptateur API La bonne alternance (offres d'alternance agrégées par l'État, gratuite).

Jeton à demander sur https://api.apprentissage.beta.gouv.fr (« Obtenir un jeton »), envoyé en Bearer.
Schéma de réponse : routes v3 « jobs/search » du dépôt public mission-apprentissage/labonnealternance.
"""
from __future__ import annotations

import re

import httpx

from ...domain.catalog import OffreCollectee, Zone, departement_depuis_code_postal
from ...domain.models import ContractType, Offer

DEFAULT_URL = "https://api.apprentissage.beta.gouv.fr/api/job/v1/search"

_TELETRAVAIL = {"onsite": "Sur site", "remote": "Télétravail complet", "hybrid": "Hybride"}
_RE_CP_VILLE = re.compile(r"\b(\d{5})\s+([^,\d]+)")


class LaBonneAlternanceFeed:
    nom = "La bonne alternance"

    def __init__(self, token: str, url: str = DEFAULT_URL, timeout: float = 30.0,
                 transport: httpx.BaseTransport | None = None):
        self._url = url or DEFAULT_URL
        self._http = httpx.Client(timeout=timeout, transport=transport,
                                  headers={"Authorization": f"Bearer {token}", "Accept": "application/json"})

    def collect(self, zone: Zone) -> list[OffreCollectee]:
        if zone.contrat != ContractType.ALTERNANCE:
            return []           # La bonne alternance ne publie que de l'alternance
        r = self._http.get(self._url, params={"departements": zone.departement})
        r.raise_for_status()
        return [self._map(j, zone.departement) for j in r.json().get("jobs", [])]

    @staticmethod
    def _map(j: dict, departement: str) -> OffreCollectee:
        ident = j.get("identifier") or {}
        wp = j.get("workplace") or {}
        loc = wp.get("location") or {}
        dom = wp.get("domain") or {}
        offer = j.get("offer") or {}
        contract = j.get("contract") or {}
        pub = offer.get("publication") or {}
        apply = j.get("apply") or {}

        adresse = (loc.get("address") or "").strip()
        trouves = list(_RE_CP_VILLE.finditer(adresse))
        m = trouves[-1] if trouves else None
        dep = departement_depuis_code_postal(m.group(1)) if m else ""
        ville = m.group(2).strip().title() if m else adresse
        lieu = f"{dep or departement} - {ville}" if ville else departement

        diplome = (offer.get("target_diploma") or {}).get("label") or ""
        duree = contract.get("duration")
        types = contract.get("type") or []
        description = (offer.get("description") or "").strip()
        acces = [a for a in offer.get("access_conditions") or [] if a]
        if acces:
            description += "\n\nConditions d'accès : " + " ; ".join(acces)

        o = Offer(
            id=f"lba-{ident.get('id', '')}",
            intitule=offer.get("title") or "",
            entreprise=wp.get("brand") or wp.get("name") or wp.get("legal_name") or "Entreprise non communiquée",
            lieu=lieu,
            contrat=ContractType.ALTERNANCE,
            date_publication=(pub.get("creation") or "")[:10],
            description=description,
            competences=[c for c in (offer.get("desired_skills") or []) + (offer.get("to_be_acquired_skills") or [])
                         if c],
            url=apply.get("url") or j.get("lba_url") or "",
            siret=wp.get("siret") or "",
            source=f"La bonne alternance ({ident['partner_label']})" if ident.get("partner_label")
            else "La bonne alternance",
            niveau=diplome,
            debut=(contract.get("start") or "")[:10],
            duree=", ".join(x for x in (" ou ".join(t for t in types if t), f"{duree} mois" if duree else "") if x),
            teletravail=_TELETRAVAIL.get(contract.get("remote") or "", ""),
            secteur=(dom.get("naf") or {}).get("label") or "",
            effectif=f"{wp['size']} salariés" if re.fullmatch(r"[\d\s+-]+", wp.get("size") or "") else "",
            entreprise_description=wp.get("description") or "",
            entreprise_site=wp.get("website") or "",
            nb_postes=int(offer.get("opening_count") or 0),
            date_expiration=(pub.get("expiration") or "")[:10],
        )
        return OffreCollectee(o, naf=(dom.get("naf") or {}).get("code") or "",
                              deleguee_a_un_cfa=bool(j.get("is_delegated")))

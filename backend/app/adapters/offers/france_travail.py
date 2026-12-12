"""Adaptateur API Offres d'emploi v2 de France Travail (gratuite, clés sur francetravail.io)."""
from __future__ import annotations

import time

import httpx

from ...domain.catalog import OffreCollectee, Zone
from ...domain.models import ContractType, Offer, OfferQuery, OfferSummary

TOKEN_URL = "https://entreprise.francetravail.fr/connexion/oauth2/access_token?realm=%2Fpartenaire"
API_URL = "https://api.francetravail.io/partenaire/offresdemploi/v2/offres"
SCOPE = "api_offresdemploiv2 o2dsoffre"

# natureContrat : E2 = apprentissage, FS = professionnalisation
_NATURE_ALTERNANCE = {"E2", "FS"}
DETAIL_URL = "https://candidat.francetravail.fr/offres/recherche/detail/"
PAGE = 150            # maximum autorisé par l'API pour un « range »


class FranceTravailOfferSource:
    nom = "France Travail"

    def __init__(self, client_id: str, client_secret: str, timeout: float = 10.0, max_par_zone: int = 450):
        self._max = max_par_zone
        self._id = client_id
        self._secret = client_secret
        self._http = httpx.Client(timeout=timeout)
        self._token: str | None = None
        self._token_exp = 0.0

    # --- auth OAuth2 client_credentials, token mis en cache ---
    def _auth(self) -> dict[str, str]:
        if not self._token or time.time() > self._token_exp - 30:
            r = self._http.post(TOKEN_URL, data={
                "grant_type": "client_credentials",
                "client_id": self._id,
                "client_secret": self._secret,
                "scope": SCOPE,
            })
            r.raise_for_status()
            data = r.json()
            self._token = data["access_token"]
            self._token_exp = time.time() + int(data.get("expires_in", 1499))
        return {"Authorization": f"Bearer {self._token}", "Accept": "application/json"}

    def search(self, query: OfferQuery) -> list[OfferSummary]:
        start = query.page * query.taille
        return [self._summary(o) for o in self._search_raw(query, start, query.taille)]

    def _search_raw(self, query: OfferQuery, start: int, taille: int) -> list[dict]:
        params: dict[str, str] = {"range": f"{start}-{start + taille - 1}", "sort": "1"}
        if query.mots_cles:
            params["motsCles"] = query.mots_cles
        if query.lieu:
            params["departement"] = query.lieu
        if query.contrat == ContractType.ALTERNANCE:
            params["natureContrat"] = "E2,FS"
        elif query.contrat == ContractType.CDI:
            params["typeContrat"] = "CDI"
        elif query.contrat == ContractType.CDD:
            params["typeContrat"] = "CDD"
        elif query.contrat == ContractType.STAGE:
            params["motsCles"] = (params.get("motsCles", "") + " stage").strip()

        r = self._http.get(f"{API_URL}/search", params=params, headers=self._auth())
        if r.status_code == 204:
            return []
        r.raise_for_status()
        return r.json().get("resultats", [])

    def collect(self, zone: Zone) -> list[OffreCollectee]:
        """Toutes les offres d'un département pour un type de contrat (pages de 150, plafonnées)."""
        out: list[OffreCollectee] = []
        query = OfferQuery(lieu=zone.departement, contrat=zone.contrat)
        for start in range(0, self._max, PAGE):
            page = self._search_raw(query, start, PAGE)
            for o in page:
                offer = self._full(o)
                if zone.contrat and offer.contrat != zone.contrat:
                    continue
                offer.id = f"ft-{o['id']}"
                out.append(OffreCollectee(offer, naf=o.get("codeNAF") or o.get("secteurActivite") or ""))
            if len(page) < PAGE:
                break
        return out

    def get(self, offer_id: str) -> Offer | None:
        r = self._http.get(f"{API_URL}/{offer_id}", headers=self._auth())
        if r.status_code in (204, 404):
            return None
        r.raise_for_status()
        return self._full(r.json())

    @classmethod
    def _full(cls, o: dict) -> Offer:
        """Offre complète : tout ce que l'API donne d'utile au candidat (jamais le nom du contact : RGPD)."""
        s = cls._summary(o)
        ent = o.get("entreprise") or {}
        sal = o.get("salaire") or {}
        salaire = " ; ".join(x for x in (sal.get("libelle"), sal.get("commentaire"),
                                          sal.get("complement1"), sal.get("complement2")) if x)
        temps = ", ".join(x for x in (o.get("dureeTravailLibelleConverti"), o.get("dureeTravailLibelle")) if x)
        niveaux = [f.get("niveauLibelle", "") for f in o.get("formations", []) if f.get("niveauLibelle")]
        competences = [c.get("libelle", "") for c in o.get("competences", []) if c.get("libelle")]
        competences += [q.get("libelle", "") for q in o.get("qualitesProfessionnelles", []) if q.get("libelle")]
        contact = o.get("contact") or {}
        url = (contact.get("urlPostulation") or (o.get("origineOffre") or {}).get("urlOrigine")
               or f"{DETAIL_URL}{o.get('id', '')}")
        return Offer(
            **s.__dict__,
            description=o.get("description", "") or "",
            competences=competences,
            url=url,
            siret=ent.get("siret", "") or "",
            source="France Travail",
            salaire=salaire,
            temps_travail=temps,
            experience=o.get("experienceLibelle", "") or "",
            niveau=" / ".join(niveaux) or (o.get("qualificationLibelle") or ""),
            duree=_duree(o.get("typeContratLibelle") or ""),
            secteur=o.get("secteurActiviteLibelle", "") or "",
            effectif=o.get("trancheEffectifEtab", "") or "",
            entreprise_description=ent.get("description", "") or "",
            entreprise_site=ent.get("url", "") or "",
            nb_postes=int(o.get("nombrePostes") or 0),
        )

    @staticmethod
    def _summary(o: dict) -> OfferSummary:
        nature = o.get("natureContrat", "") or ""
        type_c = (o.get("typeContrat") or "").upper()
        if o.get("alternance") or any(n in nature for n in ("apprentissage", "professionnalisation")):
            contrat = ContractType.ALTERNANCE
        elif type_c == "CDI":
            contrat = ContractType.CDI
        elif type_c == "CDD":
            contrat = ContractType.CDD
        elif "stage" in (o.get("intitule", "").lower()):
            contrat = ContractType.STAGE
        else:
            contrat = ContractType.AUTRE
        return OfferSummary(
            id=o["id"],
            intitule=o.get("intitule", ""),
            entreprise=(o.get("entreprise") or {}).get("nom", "") or "Entreprise non communiquée",
            lieu=(o.get("lieuTravail") or {}).get("libelle", ""),
            contrat=contrat,
            date_publication=(o.get("dateCreation") or "")[:10],
        )


def _duree(libelle_contrat: str) -> str:
    """« Contrat à durée déterminée - 12 Mois » -> « 12 mois »."""
    if " - " not in libelle_contrat:
        return ""
    return libelle_contrat.rsplit(" - ", 1)[1].strip().lower()

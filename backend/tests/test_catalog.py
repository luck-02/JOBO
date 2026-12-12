"""Catalogue d'offres réelles : tri des écoles, adaptateurs France Travail et La bonne alternance, import."""
import tempfile
from datetime import date

import httpx

from app.adapters.db.sqlalchemy_repo import SqlOfferCatalog
from app.adapters.offers.catalog import CatalogOfferSource
from app.adapters.offers.demo import DemoOfferSource
from app.adapters.offers.france_travail import FranceTravailOfferSource
from app.adapters.offers.la_bonne_alternance import LaBonneAlternanceFeed
from app.application.services import CatalogImportService
from app.domain.catalog import OffreCollectee, Zone, departement_depuis_code_postal, est_ecole, trier
from app.domain.models import ContractType, Offer, OfferQuery

TODAY = date(2026, 12, 12)


def _offer(id="x1", intitule="Alternance commercial", entreprise="ACME", lieu="44 - Nantes",
           description="Prospection B2B, rythme 3 jours entreprise / 2 jours école.", **kw) -> Offer:
    return Offer(id=id, intitule=intitule, entreprise=entreprise, lieu=lieu, contrat=ContractType.ALTERNANCE,
                 date_publication="2026-12-01", description=description, source="test", **kw)


def test_ecoles_exclues_mais_pas_les_entreprises_qui_parlent_d_ecole():
    assert not est_ecole(OffreCollectee(_offer()))
    assert est_ecole(OffreCollectee(_offer(entreprise="École Supérieure de Commerce Ouest")))
    assert est_ecole(OffreCollectee(_offer(entreprise="CFA des métiers")))
    assert est_ecole(OffreCollectee(_offer(entreprise="ISCOD")))
    assert est_ecole(OffreCollectee(_offer(), naf="85.59A"))
    assert est_ecole(OffreCollectee(_offer(), deleguee_a_un_cfa=True))
    assert est_ecole(OffreCollectee(_offer(description="Rejoins notre formation Bachelor, nos entreprises "
                                                        "partenaires recrutent !")))
    assert not est_ecole(OffreCollectee(_offer(entreprise="Schoolab Formula")))   # mot entier seulement


def test_tri_doublons_et_expiration():
    a = OffreCollectee(_offer("a"))
    b = OffreCollectee(_offer("b", lieu="44 - NANTES"))          # même offre publiée deux fois
    c = OffreCollectee(_offer("c", intitule="Stage data", date_expiration="2026-12-01"))
    d = OffreCollectee(_offer("d", entreprise="Campus Exemple"))
    gardees, bilan = trier([a, b, c, d], TODAY)
    assert [o.id for o in gardees] == ["a"]
    assert (bilan.doublons, bilan.ecoles_exclues) == (1, 1)
    assert gardees[0].date_expiration == "2027-01-30"             # publication + 60 jours
    assert departement_depuis_code_postal("97400") == "974" and departement_depuis_code_postal("20000") == "2A"


def test_france_travail_collect_infos_completes():
    def handler(req: httpx.Request) -> httpx.Response:
        if "access_token" in str(req.url):
            return httpx.Response(200, json={"access_token": "tok", "expires_in": 1499})
        assert req.url.params["departement"] == "44" and req.url.params["range"] == "0-149"
        return httpx.Response(206, json={"resultats": [{
            "id": "200ABC", "intitule": "Assistant commercial en alternance (H/F)", "alternance": True,
            "description": "Prospection et suivi clients.", "dateCreation": "2026-12-10T08:00:00Z",
            "entreprise": {"nom": "ACME", "description": "PME industrielle", "url": "https://acme.fr"},
            "lieuTravail": {"libelle": "44 - NANTES"}, "typeContratLibelle": "Contrat à durée déterminée - 24 Mois",
            "salaire": {"libelle": "Mensuel de 1200 Euros sur 12 mois", "complement1": "Tickets restaurant"},
            "dureeTravailLibelle": "35H Horaires normaux", "dureeTravailLibelleConverti": "Temps plein",
            "experienceLibelle": "Débutant accepté", "formations": [{"niveauLibelle": "Bac+2 ou équivalents"}],
            "competences": [{"libelle": "Prospecter"}], "qualitesProfessionnelles": [{"libelle": "Autonomie"}],
            "secteurActiviteLibelle": "Commerce de gros", "codeNAF": "46.69B", "trancheEffectifEtab": "20 à 49 salariés",
            "nombrePostes": 2, "contact": {"nom": "Mme Dupont", "urlPostulation": "https://acme.fr/postuler"},
        }]})

    src = FranceTravailOfferSource("id", "secret")
    src._http = httpx.Client(transport=httpx.MockTransport(handler))
    (c,) = src.collect(Zone("44", ContractType.ALTERNANCE))
    o = c.offer
    assert o.id == "ft-200ABC" and c.naf == "46.69B"
    assert o.salaire == "Mensuel de 1200 Euros sur 12 mois ; Tickets restaurant"
    assert o.temps_travail == "Temps plein, 35H Horaires normaux" and o.duree == "24 mois"
    assert o.niveau == "Bac+2 ou équivalents" and o.experience == "Débutant accepté"
    assert o.competences == ["Prospecter", "Autonomie"] and o.nb_postes == 2
    assert o.url == "https://acme.fr/postuler" and "Dupont" not in str(o)   # pas de nom de contact (RGPD)


LBA_JOB = {
    "identifier": {"id": "65f0c0ffee", "partner_label": "Hellowork", "partner_job_id": "h1"},
    "lba_url": "https://labonnealternance.apprentissage.beta.gouv.fr/emploi/x",
    "workplace": {"siret": "12345678900011", "brand": None, "name": "Boulangerie Martin", "legal_name": "MARTIN SARL",
                  "website": None, "description": "Artisan boulanger", "size": "10-19",
                  "location": {"address": "3 rue de la Paix 44000 NANTES", "geopoint": {"type": "Point",
                                                                                          "coordinates": [-1.55, 47.2]}},
                  "domain": {"idcc": None, "opco": None, "naf": {"code": "1071C", "label": "Boulangerie"}}},
    "apply": {"url": "https://exemple.fr/postuler", "phone": None, "recipient_id": None},
    "contract": {"start": "2027-01-05T00:00:00.000Z", "duration": 24, "type": ["Apprentissage"], "remote": "onsite",
                 "start_type": None, "start_is_flexible": None},
    "offer": {"title": "Apprenti boulanger", "description": "Fabrication du pain.", "rome_codes": ["D1102"],
              "target_diploma": {"european": "3", "label": "CAP, BEP"}, "desired_skills": ["Rigueur"],
              "to_be_acquired_skills": ["Pétrissage"], "access_conditions": ["Avoir 16 ans"],
              "publication": {"creation": "2026-12-09T10:00:00.000Z", "expiration": "2027-02-07T10:00:00.000Z"},
              "opening_count": 1, "status": "Active", "multicast": True, "to_applicant_questions": None},
    "is_delegated": False,
}


def test_la_bonne_alternance_collect():
    def handler(req: httpx.Request) -> httpx.Response:
        assert req.headers["Authorization"] == "Bearer jeton"
        assert req.url.params["departements"] == "44"
        return httpx.Response(200, json={"jobs": [LBA_JOB, {**LBA_JOB, "is_delegated": True}], "recruiters": [],
                                         "warnings": []})

    feed = LaBonneAlternanceFeed("jeton", transport=httpx.MockTransport(handler))
    assert feed.collect(Zone("44", ContractType.CDI)) == []
    c1, c2 = feed.collect(Zone("44", ContractType.ALTERNANCE))
    o = c1.offer
    assert o.id == "lba-65f0c0ffee" and o.entreprise == "Boulangerie Martin" and o.lieu == "44 - Nantes"
    assert o.niveau == "CAP, BEP" and o.duree == "Apprentissage, 24 mois" and o.teletravail == "Sur site"
    assert o.debut == "2027-01-05" and o.date_expiration == "2027-02-07" and "Avoir 16 ans" in o.description
    assert o.competences == ["Rigueur", "Pétrissage"] and c1.naf == "1071C" and o.effectif == "10-19 salariés"
    assert not est_ecole(c1) and est_ecole(c2)


class _Feed:
    nom = "faux"

    def __init__(self, offres, panne=False):
        self.offres, self.panne = offres, panne

    def collect(self, zone):
        if self.panne:
            raise httpx.ConnectError("hors ligne")
        return [OffreCollectee(o) for o in self.offres if o.lieu.startswith(zone.departement)]


def test_import_remplit_le_catalogue_et_la_recherche():
    cat = SqlOfferCatalog(f"sqlite:///{tempfile.mkdtemp()}/c.db")
    source = CatalogOfferSource(cat, DemoOfferSource())
    assert source.search(OfferQuery(contrat=ContractType.ALTERNANCE))[0].id.startswith("demo-")   # vide : démo

    offres = [_offer("ft-1", intitule="Alternance développeur Python", salaire="1 400 € brut"),
              _offer("ft-2", entreprise="École du Web"), _offer("ft-3", lieu="35 - Rennes", intitule="Alternance RH")]
    svc = CatalogImportService(cat, [_Feed(offres), _Feed([], panne=True)], today=lambda: TODAY)
    bilan = svc.run([Zone("44", ContractType.ALTERNANCE), Zone("35", ContractType.ALTERNANCE)])
    assert (bilan.collectees, bilan.ecoles_exclues, bilan.enregistrees) == (3, 1, 2) and len(bilan.erreurs) == 2

    assert {o.id for o in source.search(OfferQuery(contrat=ContractType.ALTERNANCE))} == {"ft-1", "ft-3"}
    assert [o.id for o in source.search(OfferQuery(lieu="44", mots_cles="python"))] == ["ft-1"]
    assert source.search(OfferQuery(contrat=ContractType.CDI)) == []
    assert source.get("ft-1").salaire == "1 400 € brut"
    assert source.get("demo-1") is not None            # les anciens liens de démo marchent encore

    # Une offre que la source ne donne plus disparaît au bout de 7 jours
    svc2 = CatalogImportService(cat, [_Feed([offres[0]])], today=lambda: date(2026, 12, 20))
    svc2.run([Zone("44", ContractType.ALTERNANCE)])
    assert cat.get("ft-3") is None and cat.get("ft-1") is not None

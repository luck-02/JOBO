"""Accompagnement : conseils, motivation, associations, métiers, filières, orientation, parcours.

Tout se calcule sans IA (coût nul). Les contenus viennent d'un port (`ContentSource`) : le domaine ne sait pas
s'ils sont dans des fichiers JSON, une base ou un CMS.
"""
from __future__ import annotations

from dataclasses import dataclass, field
from datetime import date
from enum import Enum


# ---------- Contenus ----------

@dataclass
class Article:
    """Article du blog de conseils."""
    slug: str
    titre: str
    categorie: str          # "candidature", "entretien", "entreprise", "orientation", "moral", "engagement"
    resume: str
    sections: list[dict] = field(default_factory=list)   # [{"titre": ..., "points": [...]}]
    minutes: int = 3


@dataclass
class Motivation:
    texte: str
    moment: str = "jour"    # "jour", "candidature", "refus"


@dataclass
class Association:
    """Structure qui aide à trouver un stage, une alternance ou un emploi."""
    nom: str
    aide: str               # ce qu'elle fait, en une phrase
    public: str             # pour qui
    contrats: list[str]     # "stage", "alternance", "cdi", "cdd", "orientation", "mentorat", "engagement"
    url: str
    mentorat: bool = False
    gratuit: bool = True
    ville: str = ""         # vide = partout en France ; sinon la ville où elle accueille (ex. "Nantes")
    adresse: str = ""


@dataclass
class Metier:
    slug: str
    titre: str
    domaine: str
    resume: str
    missions: list[str]
    qualites: list[str]
    formations: list[str]   # niveaux et diplômes qui y mènent
    profils: list[str]      # codes de profil d'orientation (voir Profil)
    alternance: bool = True


@dataclass
class Filiere:
    """Type de formation (BTS, BUT...) : ce que c'est, comment y entrer."""
    slug: str
    nom: str
    niveau: str             # "Bac+2", "Bac+3"...
    duree: str
    resume: str
    acces: str
    alternance: bool
    lien: str


@dataclass
class Aide:
    """Dispositif pour les jeunes (accès jeunes)."""
    nom: str
    pour_qui: str
    ce_que_ca_apporte: str
    url: str


# ---------- Orientation (quiz visuel) ----------

class Profil(str, Enum):
    """Six profils d'intérêts, inspirés du modèle de Holland (RIASEC). Indicatif, pas un test validé."""
    CONCRET = "concret"           # R : faire, fabriquer, réparer
    CURIEUX = "curieux"           # I : comprendre, analyser
    CREATIF = "creatif"           # A : imaginer, créer
    SOCIAL = "social"             # S : aider, transmettre
    LEADER = "leader"             # E : convaincre, diriger, vendre
    ORGANISE = "organise"         # C : organiser, gérer, vérifier


PROFIL_LABEL = {
    Profil.CONCRET: "Concret", Profil.CURIEUX: "Curieux", Profil.CREATIF: "Créatif",
    Profil.SOCIAL: "Social", Profil.LEADER: "Leader", Profil.ORGANISE: "Organisé",
}
PROFIL_DESCRIPTION = {
    Profil.CONCRET: "Tu aimes faire des choses de tes mains, voir un résultat concret, bouger.",
    Profil.CURIEUX: "Tu aimes comprendre comment ça marche, chercher, résoudre des problèmes.",
    Profil.CREATIF: "Tu aimes imaginer, créer, t'exprimer, sortir des cadres.",
    Profil.SOCIAL: "Tu aimes aider, écouter, expliquer, travailler avec les autres.",
    Profil.LEADER: "Tu aimes convaincre, prendre des décisions, lancer des projets.",
    Profil.ORGANISE: "Tu aimes que tout soit carré : organiser, planifier, vérifier.",
}


@dataclass
class QuestionOrientation:
    id: str
    texte: str
    emoji: str
    profil: Profil


@dataclass
class ResultatOrientation:
    scores: dict[str, int]          # profil -> % (0 à 100)
    dominants: list[str]            # 2 profils les plus forts
    metiers: list[Metier]           # métiers qui correspondent, les plus proches d'abord


REPONSE_MAX = 2   # 0 = pas moi, 1 = un peu, 2 = tout à fait moi


def resultat_orientation(questions: list[QuestionOrientation], reponses: dict[str, int],
                         metiers: list[Metier], nb_metiers: int = 8) -> ResultatOrientation:
    """Score par profil = points obtenus / points possibles. Les réponses inconnues ou hors bornes sont ignorées."""
    obtenus = {p: 0 for p in Profil}
    possibles = {p: 0 for p in Profil}
    par_id = {q.id: q for q in questions}
    for qid, val in reponses.items():
        q = par_id.get(qid)
        if q is None or not isinstance(val, int) or not 0 <= val <= REPONSE_MAX:
            continue
        obtenus[q.profil] += val
        possibles[q.profil] += REPONSE_MAX
    scores = {p.value: (round(100 * obtenus[p] / possibles[p]) if possibles[p] else 0) for p in Profil}
    ordre = sorted(Profil, key=lambda p: (-scores[p.value], list(Profil).index(p)))
    dominants = [p.value for p in ordre[:2] if scores[p.value] > 0]

    def proximite(m: Metier) -> tuple[int, int]:
        communs = [p for p in m.profils if p in dominants]
        rang = min((dominants.index(p) for p in communs), default=9)
        return (-len(communs), rang)

    proches = [m for m in metiers if any(p in dominants for p in m.profils)]
    proches.sort(key=proximite)
    return ResultatOrientation(scores=scores, dominants=dominants, metiers=proches[:nb_metiers])


# ---------- Motivation ----------

def message_du_jour(messages: list[Motivation], jour: date, moment: str = "jour") -> Motivation | None:
    """Le même message toute la journée pour tout le monde, un autre le lendemain."""
    choix = [m for m in messages if m.moment == moment] or [m for m in messages if m.moment == "jour"]
    if not choix:
        return None
    return choix[jour.toordinal() % len(choix)]


# ---------- Associations ----------

def _cle_ville(v: str) -> str:
    return v.strip().casefold()


def associations_pour(assos: list[Association], besoin: str = "", ville: str = "") -> list[Association]:
    """Filtre par besoin (stage, alternance, cdi, cdd, orientation, mentorat, engagement) et par ville.

    Avec une ville : les structures de cette ville d'abord, puis les nationales (accessibles partout).
    Sans ville : seulement les nationales, pour ne pas noyer la liste sous les structures locales.
    """
    if besoin == "mentorat":
        assos = [a for a in assos if a.mentorat]
    elif besoin:
        assos = [a for a in assos if besoin in a.contrats]
    v = _cle_ville(ville)
    locales = [a for a in assos if v and _cle_ville(a.ville) == v]
    return locales + [a for a in assos if not a.ville]


def villes(assos: list[Association]) -> list[str]:
    """Villes qui ont des structures locales, par ordre alphabétique."""
    return sorted({a.ville for a in assos if a.ville}, key=_cle_ville)


# ---------- Parcours accompagné ----------

@dataclass
class EtatParcours:
    """Ce qu'on sait de la personne, calculé à partir de ses données (aucune saisie en plus)."""
    cv_importe: bool
    lettre_type: bool
    offres_gardees: int          # favoris + candidatures
    candidatures_envoyees: int
    relances_a_faire: int
    entretiens: int


@dataclass
class EtapeParcours:
    id: str
    titre: str
    detail: str
    lien: str
    faite: bool


OBJECTIF_CANDIDATURES = 5


def etapes_parcours(e: EtatParcours) -> list[EtapeParcours]:
    return [
        EtapeParcours("orientation", "Savoir ce que tu cherches",
                      "Fais le quiz d'orientation et lis quelques fiches métiers.", "/conseils/orientation",
                      e.cv_importe or e.offres_gardees > 0),
        EtapeParcours("cv", "Importer ton CV", "Ton CV de base sert à adapter chaque candidature.",
                      "/bienvenue", e.cv_importe),
        EtapeParcours("lettre", "Ajouter ta lettre type",
                      "Facultatif : on s'en inspire pour garder ton ton dans chaque lettre.", "/profil", e.lettre_type),
        EtapeParcours("offres", "Garder des offres", "Swipe ou cherche des offres, garde celles qui te plaisent.",
                      "/", e.offres_gardees > 0),
        EtapeParcours("envoyer", f"Envoyer {OBJECTIF_CANDIDATURES} candidatures",
                      f"{min(e.candidatures_envoyees, OBJECTIF_CANDIDATURES)}/{OBJECTIF_CANDIDATURES} envoyées.",
                      "/suivi", e.candidatures_envoyees >= OBJECTIF_CANDIDATURES),
        EtapeParcours("relancer", "Relancer au bon moment",
                      (f"{e.relances_a_faire} relance(s) à faire." if e.relances_a_faire
                       else "Sans réponse au bout de 7 jours, relance par un message court."),
                      "/suivi", e.candidatures_envoyees > 0 and e.relances_a_faire == 0),
        EtapeParcours("entretien", "Préparer tes entretiens", "Lis la fiche entretien avant chaque rendez-vous.",
                      "/conseils/articles/preparer-entretien", e.entretiens > 0),
    ]


def prochaine_etape(etapes: list[EtapeParcours]) -> EtapeParcours | None:
    return next((x for x in etapes if not x.faite), None)

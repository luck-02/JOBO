"""Ports = interfaces dont le domaine a besoin.

Le domaine ne connaît que ces contrats. Changer de base de données, de modèle d'IA
ou de source d'offres revient à écrire un nouvel adaptateur, sans toucher au métier.
"""
from __future__ import annotations

from typing import Protocol

from .accounts import Session, Utilisateur
from .catalog import OffreCollectee, Zone
from .guide import Aide, Article, Association, Filiere, Metier, Motivation, QuestionOrientation
from .questions import Answer
from .swipe import Preferences, Reaction
from .tracking import Candidature
from .models import (
    CompanyInfo,
    CvContent,
    LetterContent,
    Offer,
    OfferQuery,
    OfferSummary,
    Profile,
)


class OfferSource(Protocol):
    """Fournit les offres (France Travail, démo, demain d'autres jobboards)."""

    def search(self, query: OfferQuery) -> list[OfferSummary]: ...

    def get(self, offer_id: str) -> Offer | None: ...


class OfferFeed(Protocol):
    """Source officielle que l'on interroge pour remplir le catalogue (France Travail, La bonne alternance)."""

    nom: str

    def collect(self, zone: Zone) -> list[OffreCollectee]: ...


class OfferCatalog(Protocol):
    """Catalogue des offres réelles en base ; sert aussi d'OfferSource pour la recherche et le swipe."""

    def search(self, query: OfferQuery) -> list[OfferSummary]: ...

    def get(self, offer_id: str) -> Offer | None: ...

    def upsert(self, offers: list[Offer], vue_le: str) -> int: ...

    def purge(self, aujourd_hui: str) -> int:
        """Retire les offres expirées ou que les sources ne donnent plus ; renvoie le nombre retiré."""
        ...

    def count(self) -> int: ...


class CompanyInfoSource(Protocol):
    """Données factuelles sur une entreprise (annuaire officiel, démo...)."""

    def find(self, nom: str, siret: str = "") -> CompanyInfo | None: ...


class DocumentWriter(Protocol):
    """Rédige le contenu (pas la mise en page) : IA ou version démo."""

    def write_cv(self, profile: Profile, offer: Offer, instructions: str = "",
                 answers: list[Answer] | None = None, feedback: str = "") -> CvContent:
        """feedback : consignes de correction issues de l'auto-évaluation ATS (versions 2 et 3)."""
        ...

    def write_letter(
        self, profile: Profile, offer: Offer, company: CompanyInfo | None, instructions: str = "",
        answers: list[Answer] | None = None,
    ) -> LetterContent: ...


class PdfRenderer(Protocol):
    """Transforme le contenu en PDF compatible ATS."""

    def render_cv(self, profile: Profile, cv: CvContent) -> bytes: ...

    def render_letter(self, profile: Profile, offer: Offer, letter: LetterContent) -> bytes: ...

    def extract_text(self, pdf: bytes) -> str: ...

    def page_count(self, pdf: bytes) -> int: ...


class ProfileRepository(Protocol):
    def get(self, owner_id: str) -> Profile | None: ...

    def save(self, profile: Profile) -> None: ...

    def delete(self, owner_id: str) -> None: ...


class FileStorage(Protocol):
    """Stockage des fichiers générés (disque local, S3, Supabase Storage...)."""

    def put(self, key: str, data: bytes) -> None: ...

    def get(self, key: str) -> bytes | None: ...

    def delete(self, key: str) -> None: ...


class UsageLimiter(Protocol):
    """Quotas : invités, inscrits, premium."""

    def check_and_consume(self, subject: str, limit: int) -> bool: ...

    def remaining(self, subject: str, limit: int) -> int: ...


class ImportedOfferRepository(Protocol):
    """Offres importées par lien ou texte (pour les retrouver lors de la génération)."""

    def save(self, owner_id: str, offer: Offer) -> None: ...

    def get(self, offer_id: str) -> Offer | None: ...

    def reassign(self, old_owner: str, new_owner: str) -> None: ...

    def list_owner(self, owner_id: str) -> list[Offer]: ...

    def delete_owner(self, owner_id: str) -> None: ...


class OfferLinkReader(Protocol):
    """Lit une annonce à partir d'un lien : renvoie l'offre si elle est structurée, sinon le texte brut."""

    def read(self, url: str) -> tuple[Offer | None, str]: ...


class OfferExtractor(Protocol):
    """Transforme le texte brut d'une annonce en offre structurée (IA ou heuristique)."""

    def extract(self, text: str, url: str = "") -> Offer: ...


class CvTextReader(Protocol):
    """Lit le texte d'un CV importé (PDF, DOCX)."""

    def read(self, filename: str, data: bytes) -> str: ...


class CvParser(Protocol):
    """Structure un CV texte en profil (identité, expériences, formations...)."""

    def parse(self, text: str) -> Profile: ...


class CandidatureRepository(Protocol):
    """Stockage du CRM (onglet Suivi)."""

    def save(self, c: "Candidature") -> None: ...

    def get(self, cand_id: str) -> "Candidature | None": ...

    def list(self, owner_id: str) -> "list[Candidature]": ...

    def find_by_offer(self, owner_id: str, offer_id: str) -> "Candidature | None": ...

    def delete(self, cand_id: str) -> None: ...


class ReactionRepository(Protocol):
    """Réactions du swipe (postuler, pas pour moi, favori). Une seule réaction par offre et par personne."""

    def save(self, r: "Reaction") -> None: ...

    def get(self, owner_id: str, offer_id: str) -> "Reaction | None": ...

    def list(self, owner_id: str) -> "list[Reaction]": ...

    def delete(self, owner_id: str, offer_id: str) -> None: ...


class PreferencesRepository(Protocol):
    """Préférences de recherche structurées (contrats, départements, mots-clés)."""

    def get(self, owner_id: str) -> "Preferences | None": ...

    def save(self, owner_id: str, p: "Preferences") -> None: ...

    def delete(self, owner_id: str) -> None: ...


class AuthProvider(Protocol):
    """Comptes par lien magique (Supabase en prod, démo en local et en test)."""

    def send_magic_link(self, email: str, redirect_to: str) -> str | None:
        """Envoie le lien par e-mail. En démo, renvoie le lien au lieu de l'envoyer."""
        ...

    def user_from_token(self, access_token: str) -> "Utilisateur | None": ...

    def refresh(self, refresh_token: str) -> "Session | None": ...

    def delete_user(self, user_id: str) -> None: ...


class ContentSource(Protocol):
    """Contenus éditoriaux de l'accompagnement (fichiers JSON aujourd'hui, un CMS demain)."""

    def articles(self) -> "list[Article]": ...

    def motivations(self) -> "list[Motivation]": ...

    def associations(self) -> "list[Association]": ...

    def aides(self) -> "list[Aide]": ...

    def metiers(self) -> "list[Metier]": ...

    def filieres(self) -> "list[Filiere]": ...

    def questions_orientation(self) -> "list[QuestionOrientation]": ...

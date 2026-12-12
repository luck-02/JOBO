"""Câblage : le SEUL endroit qui choisit les adaptateurs. Changer de techno = changer ici."""
from __future__ import annotations

from dataclasses import dataclass
from pathlib import Path

from .application.services import (
    AccountService, CompanyService, GenerationService, GuideService, ImportService, OfferService, OnboardingService, ProfileService,
    SwipeService, TrackingService,
)
from .config import Settings
from .domain.accounts import Palier

DEFAULT_CONTENT_DIR = Path(__file__).resolve().parent / "content"


@dataclass
class Container:
    offers: OfferService
    profiles: ProfileService
    companies: CompanyService
    generation: GenerationService
    imports: ImportService
    onboarding: OnboardingService
    tracking: TrackingService
    storage: object
    swipe: SwipeService
    accounts: AccountService
    guide: GuideService


def build(settings: Settings) -> Container:
    if settings.offers_provider == "france_travail":
        from .adapters.offers.france_travail import FranceTravailOfferSource
        offer_source = FranceTravailOfferSource(settings.france_travail_client_id,
                                                settings.france_travail_client_secret)
    elif settings.offers_provider == "catalog":
        from .adapters.db.sqlalchemy_repo import SqlOfferCatalog
        from .adapters.offers.catalog import CatalogOfferSource
        from .adapters.offers.demo import DemoOfferSource
        _prepare_sqlite(settings)
        offer_source = CatalogOfferSource(SqlOfferCatalog(settings.database_url), DemoOfferSource())
    else:
        from .adapters.offers.demo import DemoOfferSource
        offer_source = DemoOfferSource()

    if settings.writer_provider == "anthropic":
        from .adapters.llm.anthropic_extractors import AnthropicCvParser, AnthropicOfferExtractor
        from .adapters.llm.anthropic_writer import AnthropicWriter
        writer = AnthropicWriter(settings.anthropic_api_key, settings.anthropic_model)
        extractor = AnthropicOfferExtractor(settings.anthropic_api_key, settings.anthropic_model)
        cv_parser = AnthropicCvParser(settings.anthropic_api_key, settings.anthropic_model)
    else:
        from .adapters.cv.reader import DemoCvParser
        from .adapters.llm.demo_writer import DemoWriter
        from .adapters.offers.extract import HeuristicOfferExtractor
        writer = DemoWriter()
        extractor = HeuristicOfferExtractor()
        cv_parser = DemoCvParser()

    from .adapters.company.annuaire import AnnuaireEntreprisesSource, DemoCompanySource
    company_source = AnnuaireEntreprisesSource() if settings.company_provider == "annuaire" else DemoCompanySource()

    from .adapters.cv.reader import PdfDocxCvReader
    from .adapters.db.sqlalchemy_repo import (
        SqlDailyLimiter,
        SqlCandidatureRepository, SqlImportedOfferRepository, SqlPreferencesRepository, SqlProfileRepository,
        SqlReactionRepository,
    )
    from .adapters.web.fetcher import SafePageFetcher, WebOfferLinkReader
    from .adapters.infra import LocalFileStorage
    from .adapters.pdf.weasyprint_renderer import WeasyPrintRenderer

    _prepare_sqlite(settings)

    imported = SqlImportedOfferRepository(settings.database_url)
    offers = OfferService(offer_source, imported)
    profiles = ProfileService(SqlProfileRepository(settings.database_url))
    ft = offer_source if settings.offers_provider == "france_travail" else None
    imports = ImportService(WebOfferLinkReader(SafePageFetcher(), ft), extractor, imported)
    onboarding = OnboardingService(profiles, PdfDocxCvReader(), cv_parser)
    companies = CompanyService(company_source)
    if settings.storage_provider == "supabase":
        from .adapters.storage_supabase import SupabaseFileStorage
        storage = SupabaseFileStorage(settings.supabase_url, settings.supabase_service_role_key,
                                      settings.supabase_bucket)
    else:
        storage = LocalFileStorage(settings.storage_dir)
    tracking = TrackingService(SqlCandidatureRepository(settings.database_url))
    generation = GenerationService(
        offers=offers, profiles=profiles, companies=companies, writer=writer,
        renderer=WeasyPrintRenderer(settings.cv_accent_color), storage=storage,
        limiter=SqlDailyLimiter(settings.database_url),
        limits={Palier.INVITE: settings.guest_generation_limit, Palier.INSCRIT: settings.daily_generation_limit,
                Palier.PREMIUM: settings.premium_generation_limit},
        max_iterations=settings.max_cv_iterations, tracking=tracking,
    )
    reactions = SqlReactionRepository(settings.database_url)
    prefs = SqlPreferencesRepository(settings.database_url)
    swipe = SwipeService(offers, profiles, tracking, reactions, prefs)
    accounts = AccountService(_auth(settings), profiles.repo, prefs, reactions, tracking.repo, imported, storage)
    from .adapters.content.json_content import JsonContentSource
    guide = GuideService(JsonContentSource(settings.content_dir or DEFAULT_CONTENT_DIR), tracking, swipe, profiles)
    return Container(offers, profiles, companies, generation, imports, onboarding, tracking, storage, swipe,
                     accounts, guide)


def _auth(settings: Settings):
    if settings.auth_provider == "supabase":
        from .adapters.auth.supabase import SupabaseAuthProvider
        return SupabaseAuthProvider(settings.supabase_url, settings.supabase_anon_key,
                                    settings.supabase_service_role_key)
    if settings.app_env == "production":
        raise RuntimeError("AUTH_PROVIDER=demo interdit en production : n'importe qui pourrait se connecter")
    from .adapters.auth.demo import DemoAuthProvider
    return DemoAuthProvider()


def _prepare_sqlite(settings: Settings) -> None:
    if settings.database_url.startswith("sqlite:///./"):
        Path(settings.database_url.removeprefix("sqlite:///")).parent.mkdir(parents=True, exist_ok=True)


def build_catalog_import(settings: Settings):
    """Câblage du job d'import : une source par clé présente dans .env."""
    from .adapters.db.sqlalchemy_repo import SqlOfferCatalog
    from .application.services import CatalogImportService

    feeds = []
    if settings.france_travail_client_id and settings.france_travail_client_secret:
        from .adapters.offers.france_travail import FranceTravailOfferSource
        feeds.append(FranceTravailOfferSource(settings.france_travail_client_id,
                                              settings.france_travail_client_secret, timeout=30.0,
                                              max_par_zone=settings.import_max_par_zone))
    if settings.lba_api_token:
        from .adapters.offers.la_bonne_alternance import LaBonneAlternanceFeed
        feeds.append(LaBonneAlternanceFeed(settings.lba_api_token, settings.lba_api_url))
    _prepare_sqlite(settings)
    return CatalogImportService(SqlOfferCatalog(settings.database_url), feeds)

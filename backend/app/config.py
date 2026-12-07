from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    # Offres : "demo" ou "france_travail"
    offers_provider: str = "demo"
    france_travail_client_id: str = ""
    france_travail_client_secret: str = ""

    # Rédaction : "demo" ou "anthropic"
    writer_provider: str = "demo"
    anthropic_api_key: str = ""
    anthropic_model: str = "claude-haiku-5-5"

    # Fiche entreprise : "demo" ou "annuaire"
    company_provider: str = "annuaire"

    database_url: str = "sqlite:///./data/app.db"
    storage_dir: str = "./data/files"
    storage_provider: str = "local"       # "local" (disque) ou "supabase" (bucket privé)
    supabase_bucket: str = "documents"

    # Comptes : "demo" (local, tests) ou "supabase"
    app_env: str = "development"          # "production" interdit l'auth de démo
    auth_provider: str = "demo"
    supabase_url: str = ""
    supabase_anon_key: str = ""
    supabase_service_role_key: str = ""
    frontend_url: str = "http://localhost:3000"   # où renvoie le lien magique

    # Générations CV/lettre par jour et par palier
    guest_generation_limit: int = 1
    daily_generation_limit: int = 5       # inscrit
    premium_generation_limit: int = 20    # prévu, pas encore vendu
    max_cv_iterations: int = 3
    client_ip_header: str = ""            # vide = IP de la connexion
    cors_origins: str = "http://localhost:3000"
    cv_accent_color: str = "#1d4ed8"
    content_dir: str = ""                 # vide = contenus livrés avec l'appli (app/content)

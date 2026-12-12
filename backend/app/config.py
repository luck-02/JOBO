from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    # Offres : "demo", "france_travail" (en direct) ou "catalog" (offres réelles importées en base chaque jour)
    offers_provider: str = "demo"
    france_travail_client_id: str = ""
    france_travail_client_secret: str = ""
    # Import du catalogue (python -m app.jobs.import_offers) : sources actives selon les clés présentes
    lba_api_token: str = ""
    lba_api_url: str = ""                 # vide = URL officielle
    import_departements: str = "44,35,49,85,56,29,22,53,72,75,92,93,94,69,33,31,13,59,67,34,06,38"
    import_contrats: str = "alternance,stage,cdi"
    import_max_par_zone: int = 300        # offres France Travail max par département et contrat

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

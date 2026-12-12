"""Remplit la base avec les vraies offres (France Travail, La bonne alternance), sans les écoles.

    cd backend && python -m app.jobs.import_offers                       # zones de IMPORT_DEPARTEMENTS
    cd backend && python -m app.jobs.import_offers --departements 44,35 --contrats alternance

Lancé chaque jour par .github/workflows/import-offres.yml. Code de sortie 1 si aucune source n'a répondu.
"""
from __future__ import annotations

import argparse
import sys

from ..config import Settings
from ..container import build_catalog_import
from ..domain.catalog import Zone
from ..domain.models import ContractType


def main(argv: list[str] | None = None) -> int:
    settings = Settings()
    p = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    p.add_argument("--departements", default=settings.import_departements)
    p.add_argument("--contrats", default=settings.import_contrats)
    args = p.parse_args(argv)

    service = build_catalog_import(settings)
    if not service.feeds:
        print("Aucune source configurée : renseigne FRANCE_TRAVAIL_CLIENT_ID/SECRET et/ou LBA_API_TOKEN.")
        return 1
    zones = [Zone(d.strip().upper(), ContractType(c.strip()))
             for d in args.departements.split(",") if d.strip()
             for c in args.contrats.split(",") if c.strip()]
    bilan = service.run(zones)
    print(f"Sources : {', '.join(f.nom for f in service.feeds)} ; {len(zones)} zones")
    print(f"Collectées {bilan.collectees} | écoles exclues {bilan.ecoles_exclues} | doublons {bilan.doublons} | "
          f"enregistrées {bilan.enregistrees} | retirées {bilan.retirees} | en base {service.catalog.count()}")
    for e in bilan.erreurs:
        print("Erreur :", e)
    return 1 if bilan.erreurs and not bilan.enregistrees else 0


if __name__ == "__main__":
    sys.exit(main())

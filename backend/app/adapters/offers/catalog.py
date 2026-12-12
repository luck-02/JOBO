"""Offres du catalogue en base ; tant que le catalogue est vide (premier import pas encore fait),
on montre les offres de démo pour que l'appli ne soit jamais vide."""
from __future__ import annotations

from ...domain.models import Offer, OfferQuery, OfferSummary
from ...domain.ports import OfferCatalog, OfferSource


class CatalogOfferSource:
    def __init__(self, catalog: OfferCatalog, secours: OfferSource):
        self._catalog = catalog
        self._secours = secours

    def _vide(self) -> bool:
        return self._catalog.count() == 0

    def search(self, query: OfferQuery) -> list[OfferSummary]:
        return self._secours.search(query) if self._vide() else self._catalog.search(query)

    def get(self, offer_id: str) -> Offer | None:
        return self._catalog.get(offer_id) or self._secours.get(offer_id)

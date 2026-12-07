"""Stockage des profils via SQLAlchemy : SQLite en local, PostgreSQL (Supabase, Neon...) en prod,
en changeant seulement DATABASE_URL."""
from __future__ import annotations

import json
from dataclasses import asdict

from datetime import date

from sqlalchemy import JSON, Column, Date, DateTime, Integer, String, create_engine, func, update
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session, declarative_base

from ...domain.models import ContractType, Experience, Formation, Offer, Profile
from ...domain.swipe import Preferences, Raison, Reaction, TypeReaction
from ...domain.tracking import Candidature, Etape, Statut

Base = declarative_base()


class ProfileRow(Base):
    __tablename__ = "profiles"
    owner_id = Column(String(64), primary_key=True)
    data = Column(JSON, nullable=False)
    updated_at = Column(DateTime, server_default=func.now(), onupdate=func.now())


def profile_from_dict(d: dict) -> Profile:
    d = dict(d)
    d["experiences"] = [Experience(**e) for e in d.get("experiences", [])]
    d["formations"] = [Formation(**f) for f in d.get("formations", [])]
    return Profile(**d)


class SqlProfileRepository:
    def __init__(self, url: str):
        kwargs = {"connect_args": {"check_same_thread": False}} if url.startswith("sqlite") else {}
        self._engine = create_engine(url, **kwargs)
        Base.metadata.create_all(self._engine)

    def get(self, owner_id: str) -> Profile | None:
        with Session(self._engine) as s:
            row = s.get(ProfileRow, owner_id)
            if not row:
                return None
            data = row.data if isinstance(row.data, dict) else json.loads(row.data)
            return profile_from_dict(data)

    def save(self, profile: Profile) -> None:
        with Session(self._engine) as s:
            row = s.get(ProfileRow, profile.owner_id)
            if row:
                row.data = asdict(profile)
            else:
                s.add(ProfileRow(owner_id=profile.owner_id, data=asdict(profile)))
            s.commit()

    def delete(self, owner_id: str) -> None:
        with Session(self._engine) as s:
            s.query(ProfileRow).filter_by(owner_id=owner_id).delete()
            s.commit()


class ImportedOfferRow(Base):
    __tablename__ = "imported_offers"
    id = Column(String(40), primary_key=True)
    owner_id = Column(String(64), index=True, nullable=False)
    data = Column(JSON, nullable=False)
    created_at = Column(DateTime, server_default=func.now())


class SqlImportedOfferRepository:
    def __init__(self, url: str):
        kwargs = {"connect_args": {"check_same_thread": False}} if url.startswith("sqlite") else {}
        self._engine = create_engine(url, **kwargs)
        Base.metadata.create_all(self._engine)

    def save(self, owner_id: str, offer: Offer) -> None:
        with Session(self._engine) as s:
            s.merge(ImportedOfferRow(id=offer.id, owner_id=owner_id, data=asdict(offer)))
            s.commit()

    def get(self, offer_id: str) -> Offer | None:
        with Session(self._engine) as s:
            row = s.get(ImportedOfferRow, offer_id)
            if not row:
                return None
            d = dict(row.data)
            d["contrat"] = ContractType(d["contrat"])
            return Offer(**d)

    def reassign(self, old_owner: str, new_owner: str) -> None:
        with Session(self._engine) as s:
            s.query(ImportedOfferRow).filter_by(owner_id=old_owner).update({"owner_id": new_owner})
            s.commit()

    def delete_owner(self, owner_id: str) -> None:
        with Session(self._engine) as s:
            s.query(ImportedOfferRow).filter_by(owner_id=owner_id).delete()
            s.commit()

    def list_owner(self, owner_id: str) -> list[Offer]:
        with Session(self._engine) as s:
            ids = [r.id for r in s.query(ImportedOfferRow).filter_by(owner_id=owner_id).all()]
        return [o for o in (self.get(i) for i in ids) if o]


class CandidatureRow(Base):
    __tablename__ = "candidatures"
    id = Column(String(40), primary_key=True)
    owner_id = Column(String(64), index=True, nullable=False)
    offer_id = Column(String(64), index=True, default="")
    data = Column(JSON, nullable=False)
    updated_at = Column(DateTime, server_default=func.now(), onupdate=func.now())


def _cand_from_dict(d: dict) -> Candidature:
    d = dict(d)
    d["statut"] = Statut(d["statut"])
    d["historique"] = [Etape(e["date"], Statut(e["statut"])) for e in d.get("historique", [])]
    return Candidature(**d)


class SqlCandidatureRepository:
    def __init__(self, url: str):
        kwargs = {"connect_args": {"check_same_thread": False}} if url.startswith("sqlite") else {}
        self._engine = create_engine(url, **kwargs)
        Base.metadata.create_all(self._engine)

    def save(self, c: Candidature) -> None:
        with Session(self._engine) as s:
            s.merge(CandidatureRow(id=c.id, owner_id=c.owner_id, offer_id=c.offer_id, data=asdict(c)))
            s.commit()

    def get(self, cand_id: str) -> Candidature | None:
        with Session(self._engine) as s:
            row = s.get(CandidatureRow, cand_id)
            return _cand_from_dict(row.data) if row else None

    def list(self, owner_id: str) -> list[Candidature]:
        with Session(self._engine) as s:
            rows = s.query(CandidatureRow).filter_by(owner_id=owner_id).all()
            return sorted((_cand_from_dict(r.data) for r in rows), key=lambda c: c.date_creation, reverse=True)

    def find_by_offer(self, owner_id: str, offer_id: str) -> Candidature | None:
        with Session(self._engine) as s:
            row = s.query(CandidatureRow).filter_by(owner_id=owner_id, offer_id=offer_id).first()
            return _cand_from_dict(row.data) if row else None

    def delete(self, cand_id: str) -> None:
        with Session(self._engine) as s:
            row = s.get(CandidatureRow, cand_id)
            if row:
                s.delete(row)
                s.commit()


def _engine(url: str):
    kwargs = {"connect_args": {"check_same_thread": False}} if url.startswith("sqlite") else {}
    engine = create_engine(url, **kwargs)
    Base.metadata.create_all(engine)
    return engine


class ReactionRow(Base):
    __tablename__ = "reactions"
    owner_id = Column(String(64), primary_key=True)
    offer_id = Column(String(64), primary_key=True)
    data = Column(JSON, nullable=False)
    updated_at = Column(DateTime, server_default=func.now(), onupdate=func.now())


def _reaction_from_dict(d: dict) -> Reaction:
    d = dict(d)
    d["type"] = TypeReaction(d["type"])
    d["raison"] = Raison(d["raison"]) if d.get("raison") else None
    return Reaction(**d)


class SqlReactionRepository:
    def __init__(self, url: str):
        self._engine = _engine(url)

    def save(self, r: Reaction) -> None:
        with Session(self._engine) as s:
            s.merge(ReactionRow(owner_id=r.owner_id, offer_id=r.offer_id, data=json.loads(json.dumps(asdict(r)))))
            s.commit()

    def get(self, owner_id: str, offer_id: str) -> Reaction | None:
        with Session(self._engine) as s:
            row = s.get(ReactionRow, (owner_id, offer_id))
            return _reaction_from_dict(row.data) if row else None

    def list(self, owner_id: str) -> list[Reaction]:
        with Session(self._engine) as s:
            rows = s.query(ReactionRow).filter_by(owner_id=owner_id).all()
            return sorted((_reaction_from_dict(r.data) for r in rows), key=lambda r: r.horodatage, reverse=True)

    def delete(self, owner_id: str, offer_id: str) -> None:
        with Session(self._engine) as s:
            row = s.get(ReactionRow, (owner_id, offer_id))
            if row:
                s.delete(row)
                s.commit()


class PreferencesRow(Base):
    __tablename__ = "preferences"
    owner_id = Column(String(64), primary_key=True)
    data = Column(JSON, nullable=False)


class SqlPreferencesRepository:
    def __init__(self, url: str):
        self._engine = _engine(url)

    def get(self, owner_id: str) -> Preferences | None:
        with Session(self._engine) as s:
            row = s.get(PreferencesRow, owner_id)
            if not row:
                return None
            d = dict(row.data)
            return Preferences([ContractType(c) for c in d.get("contrats", [])], list(d.get("departements", [])),
                               d.get("mots_cles", ""))

    def save(self, owner_id: str, p: Preferences) -> None:
        with Session(self._engine) as s:
            s.merge(PreferencesRow(owner_id=owner_id, data={
                "contrats": [c.value for c in p.contrats], "departements": p.departements, "mots_cles": p.mots_cles}))
            s.commit()

    def delete(self, owner_id: str) -> None:
        with Session(self._engine) as s:
            s.query(PreferencesRow).filter_by(owner_id=owner_id).delete()
            s.commit()


class UsageRow(Base):
    __tablename__ = "usage"
    subject = Column(String(128), primary_key=True)
    day = Column(Date, primary_key=True)
    count = Column(Integer, nullable=False, default=0)


class SqlDailyLimiter:
    """Quota par jour et par sujet, gardé en base : survit aux redémarrages et marche avec plusieurs instances.
    L'incrément est conditionnel (count < limite) dans une seule requête, donc sans course entre deux requêtes."""

    def __init__(self, url: str, today=date.today):
        self._engine = _engine(url)
        self._today = today

    def check_and_consume(self, subject: str, limit: int) -> bool:
        day = self._today()
        with Session(self._engine) as s:
            if s.get(UsageRow, (subject, day)) is None:
                try:
                    s.add(UsageRow(subject=subject, day=day, count=0))
                    s.commit()
                except IntegrityError:      # créée en même temps par une autre requête
                    s.rollback()
            res = s.execute(update(UsageRow)
                            .where(UsageRow.subject == subject, UsageRow.day == day, UsageRow.count < limit)
                            .values(count=UsageRow.count + 1))
            s.commit()
            return res.rowcount == 1

    def remaining(self, subject: str, limit: int) -> int:
        with Session(self._engine) as s:
            row = s.get(UsageRow, (subject, self._today()))
            return max(0, limit - (row.count if row else 0))

    def reset(self) -> None:
        """Tests et administration : remet tous les compteurs à zéro."""
        with Session(self._engine) as s:
            s.query(UsageRow).delete()
            s.commit()

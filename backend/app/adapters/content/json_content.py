"""Contenus de l'accompagnement lus dans des fichiers JSON (modifiables sans toucher au code)."""
from __future__ import annotations

import json
from functools import cache
from pathlib import Path

from ...domain.guide import (
    Aide, Article, Association, Filiere, Metier, Motivation, Profil, QuestionOrientation,
)

DEFAULT_DIR = Path(__file__).resolve().parents[2] / "content"


class JsonContentSource:
    def __init__(self, directory: str | Path = DEFAULT_DIR):
        self._dir = Path(directory)

    def _load(self, name: str) -> list[dict]:
        return _read(self._dir / f"{name}.json")

    def articles(self) -> list[Article]:
        return [Article(**d) for d in self._load("articles")]

    def motivations(self) -> list[Motivation]:
        return [Motivation(**d) for d in self._load("motivation")]

    def associations(self) -> list[Association]:
        return [Association(**d) for d in self._load("associations")]

    def aides(self) -> list[Aide]:
        return [Aide(**d) for d in self._load("aides")]

    def metiers(self) -> list[Metier]:
        return [Metier(**d) for d in self._load("metiers")]

    def filieres(self) -> list[Filiere]:
        return [Filiere(**d) for d in self._load("filieres")]

    def questions_orientation(self) -> list[QuestionOrientation]:
        return [QuestionOrientation(**{**d, "profil": Profil(d["profil"])}) for d in self._load("orientation")]


@cache
def _read(path: Path) -> list[dict]:
    """Lu une fois par processus : les contenus changent au déploiement, pas en cours de route."""
    with path.open(encoding="utf-8") as f:
        return json.load(f)

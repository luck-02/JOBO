# Plan MVP TraverseLaRue
Périmètre validé par Noé le 29/11/2026 (comptes, paliers, test bout en bout, RGPD, Tips, mise en ligne).

## Phases

### Phase 1 : vrais comptes
Vérifié quand : un invité swipe, se connecte par lien magique, retrouve ses swipes et son profil sur un autre navigateur.

#### Étape 1.1 : port d'authentification + adaptateurs (Taille : S)
- Critères : port `AuthProvider` (envoyer le lien, vérifier un jeton → id utilisateur) ; adaptateur Supabase (httpx) ; adaptateur démo (lien affiché en dev) ; choix dans `container.py` via `AUTH_PROVIDER`.
- Vérification : `cd backend && pytest -q`
- Fichiers : `domain/ports.py`, `adapters/auth/`, `container.py`, `config.py`, `tests/test_app.py`
- Seams : test adaptateur avec `httpx.MockTransport`
- Bloqué par : aucune

#### Étape 1.2 : identité dans l'API (Taille : S)
- Critères : dépendance `owner` : jeton `Authorization: Bearer` valide → id compte, sinon `X-Client-Id` = invité ; routes `/api/auth/lien`, `/api/auth/session`, `/api/me`.
- Vérification : `cd backend && pytest -q`
- Fichiers : `api/main.py`, `application/services.py`
- Seams : TestClient FastAPI
- Bloqué par : 1.1

#### Étape 1.3 : rattacher les données invité au compte (Taille : M)
- Critères : à la connexion, profil, réactions, préférences, candidatures et offres importées passent de l'id invité au compte ; règle : ce qui existe déjà sur le compte gagne, le reste est ajouté ; jamais les données d'un autre invité (l'id invité doit venir du même navigateur que la demande).
- Vérification : `cd backend && pytest -q`
- Fichiers : `domain/accounts.py`, `application/services.py`, `adapters/db/sqlalchemy_repo.py`
- Seams : service avec dépôts SQLite en mémoire
- Bloqué par : 1.2

#### Étape 1.4 : front connexion (Taille : M)
- Critères : page `/connexion` (e-mail → « regarde ta boîte »), page de retour qui garde la session, `api.ts` envoie le jeton ; panneau « compte requis » du swipe → `/connexion` puis `/bienvenue` ; bouton déconnexion dans Profil.
- Vérification : `cd frontend && npm run build`
- Fichiers : `frontend/lib/api.ts`, `frontend/app/connexion/`, `frontend/components/SwipeDeck.tsx`, `frontend/app/profil/page.tsx`
- Bloqué par : 1.2

### Phase 2 : paliers invité / inscrit
#### Étape 2.1 : règles de palier (Taille : S)
- Critères : `domain/plans.py` (limites par palier, premium prévu mais non vendu) ; quota compté par compte pour un inscrit, par IP pour un invité ; `/api/quota` renvoie le palier.
- Vérification : `cd backend && pytest -q`
- Bloqué par : 1.2

### Phase 3 : test de bout en bout
#### Étape 3.1 : Playwright en mode démo (Taille : M)
- Critères : invité swipe → compte requis → connexion (auth démo) → import CV → postuler → CV généré → visible dans Suivi.
- Vérification : `cd frontend && npx playwright test --trace off`
- Bloqué par : 1.4, 2.1

### Phase 4 : RGPD minimum
#### Étape 4.1 : export et suppression (Taille : M)
- Critères : `GET /api/me/export` (JSON de toutes ses données) ; `DELETE /api/me` (données, fichiers, compte d'auth) ; boutons dans Profil.
- Vérification : `cd backend && pytest -q`
- Bloqué par : 1.3
#### Étape 4.2 : mentions légales et confidentialité (Taille : S)
- Critères : 2 pages statiques, lien en pied de Profil et sur `/connexion`.
- Bloqué par : aucune

### Phase 5 : Tips
#### Étape 5.1 : 5 fiches statiques (Taille : S)
- Critères : entretien, LinkedIn, CV, recommandation, premiers jours en entreprise ; texte court, tutoiement.
- Bloqué par : aucune

### Phase 6 : mise en ligne
#### Étape 6.1 : prêt pour la prod (Taille : M)
- Critères : Postgres testé, variables documentées, IP réelle derrière proxy, CORS prod, guide de déploiement pas à pas.
- Bloqué par : 1.3, 2.1, 4.1
#### Étape 6.2 : mode réel vérifié (Taille : S)
- Critères : une recherche France Travail et une génération Anthropic réelles réussissent avec les clés de Noé.
- Bloqué par : 6.1 et les comptes créés par Noé (action humaine à confirmer)

## Journal des décisions
| Décision | Choix | Pourquoi |
| --- | --- | --- |
| Périmètre | Comptes, paliers, e2e, RGPD, Tips, mise en ligne | Validé par Noé le 29/11/2026 |
| Appel d'auth | Passe par notre API (pas de SDK d'auth dans le front) | Respecte « le front n'appelle l'API que via api.ts », clés côté serveur |
| Invités | L'id anonyme reste pour invité, rattaché au compte à la connexion | On ne perd pas les swipes faits avant le compte |
| Fournisseur de comptes | Supabase (auth + Postgres) | Choix de Noé le 29/11/2026 |
| Quotas | Invité 1, inscrit 5 générations/jour | Choix de Noé le 29/11/2026 |
| Id d'un inscrit | `u:<id Supabase>` | « : » interdit dans X-Client-Id : impossible d'usurper un compte |

## Pas encore spécifié
- Hébergement : question posée à Noé le 29/11/2026, sans réponse.
- Phase 6 : brouillard, revu au démarrage (dépend de l'hébergeur choisi).

## Toujours / Jamais
- Toujours : architecture hexagonale, un test par adaptateur, mode démo qui marche sans clé.
- Jamais dans ce MVP : paiement, B2B écoles, notifications push ou e-mail (hors lien magique), app native, nouvelles sources d'offres. Ne pas toucher aux chaînes JOBO/TraverseLaRue (renommage fait ailleurs).

## Avancement
| Phase | Statut |
| --- | --- |
| 1 Comptes | Fait (30/11) : lien magique Supabase/démo, rattachement invité, front connexion |
| 2 Paliers | Fait : invité 1, inscrit 5 générations/jour |
| 3 E2E | Fait : `npm run e2e` passe en mode démo |
| 4 RGPD | Fait : export, suppression ; pages confidentialité et mentions (placeholders à compléter) |
| 5 Tips | Fait : 5 fiches statiques |
| 6 Mise en ligne | Prêt (01/12) : Postgres testé (44 tests), quotas en base, PDF dans Supabase Storage, render.yaml, DEPLOIEMENT.md. Reste : comptes à créer par Noé |
| Pages légales | Reportées par Noé le 01/12 (placeholders en place) |

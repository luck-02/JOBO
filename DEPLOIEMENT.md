# Mise en ligne (Supabase + Render + Vercel)

Compte gratuit partout. Compter environ 30 minutes. Ordre important : Supabase, puis Render, puis Vercel.

## 1. Supabase (comptes, base, fichiers)
1. supabase.com > New project, région **Frankfurt** (ou Paris si proposée). Garder le mot de passe de la base.
2. *Project Settings > API* : noter `Project URL`, la clé `anon` et la clé `service_role` (secrète).
3. *Connect > Session pooler* : copier la chaîne et la réécrire en `postgresql+psycopg://...` = `DATABASE_URL`.
4. *Storage > New bucket* : nom `documents`, **privé**.
5. *Authentication > Sign In / Providers > Email* : laisser activé.
6. Avant d'ouvrir à du monde : *Authentication > SMTP* avec Brevo ou Resend (l'e-mail par défaut est très limité).

## 2. Render (API)
1. render.com > New > **Blueprint** > choisir ce repo : `render.yaml` est lu.
2. Saisir les valeurs demandées (Supabase, `DATABASE_URL`, clés France Travail et Anthropic).
   `FRONTEND_URL` et `CORS_ORIGINS` : mettre une valeur provisoire, on la corrige après l'étape 3.
3. Vérifier `https://<api>.onrender.com/api/health`.

## 3. Vercel (site)
1. vercel.com > Add New > Project > ce repo, **Root Directory = `frontend`**.
2. Variable `NEXT_PUBLIC_API_URL` = l'adresse Render.
3. Une fois déployé : mettre l'adresse Vercel dans `FRONTEND_URL` et `CORS_ORIGINS` sur Render,
   et dans Supabase *Authentication > URL Configuration* : `Site URL` = adresse Vercel, *Redirect URLs* +=
   `https://<site>.vercel.app/connexion/retour`.

## 4. Vérifier
Sur le site : swiper en invité, se connecter par e-mail, importer un CV, postuler, générer, ouvrir le PDF,
redémarrer le service Render, vérifier que le PDF et le quota sont toujours là.

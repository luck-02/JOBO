// Client HTTP du front. Seul fichier qui connaît l'URL et le format de l'API.
export const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000";

export type Contrat = "alternance" | "stage" | "cdi" | "cdd" | "autre";

export interface OfferSummary {
  id: string; intitule: string; entreprise: string; lieu: string; contrat: Contrat; date_publication: string;
}
export interface Keyword { terme: string; niveau: "obligatoire" | "important" | "bonus"; occurrences: number; couverture: "oui" | "partiel" | "non" }
export interface Analysis { score_adequation: number; mots_cles: Keyword[]; points_forts: string[]; ecarts: string[] }
export interface Offer extends OfferSummary {
  description: string; competences: string[]; url: string; source: string;
  // Infos complètes des offres réelles (vides pour une offre importée par lien ou de démo)
  salaire?: string; temps_travail?: string; experience?: string; niveau?: string; debut?: string; duree?: string;
  teletravail?: string; secteur?: string; effectif?: string; entreprise_description?: string;
  entreprise_site?: string; nb_postes?: number; date_publication: string; date_expiration?: string;
  analyse: Analysis;
  profil_connu: boolean;   // profil déjà rempli : l'adéquation peut s'afficher avant les questions
  matching: { score: number; atouts: string[]; manques: string[] };
}
export interface Experience {
  poste: string; entreprise: string; ville: string; debut: string; fin: string; type: string;
  missions: string[]; outils: string[];
}
export interface Formation { diplome: string; ecole: string; debut: string; fin: string; details: string }
export interface Profile {
  prenom: string; nom: string; email: string; telephone: string; ville: string; linkedin: string;
  recherche: string; disponibilite: string; experiences: Experience[]; formations: Formation[];
  competences: string[]; qualites: string[]; langues: string[]; interets: string[];
  a_un_cv?: boolean; onboarded?: boolean; lettre_base?: string;
}
export interface Question { id: string; question: string; exemple: string; options: string[]; multiple: boolean }
export interface AtsCheck { label: string; points: number; max_points: number; detail: string }
export interface Generation {
  id: string; files: Record<string, string>; urls: Record<string, string>;
  analyse: Analysis | null; iterations: number; seuils_atteints: boolean; candidature_id: string;
  ats: null | {
    score: number; couverture_obligatoires: number; couverture_mots_cles: number; mots_cles: Keyword[];
    mots_cles_trouves: string[]; mots_cles_manquants: string[];
    checks: AtsCheck[]; expressions_a_eviter: string[]; bourrage: string[];
  };
}
export type Statut = "brouillon" | "a_envoyer" | "envoyee" | "relancee" | "entretien" | "offre" | "refus" | "abandon";
export interface Candidature {
  id: string; intitule: string; entreprise: string; lieu: string; url: string; offer_id: string; statut: Statut;
  date_creation: string; date_envoi: string; relance_prevue: string; relance_due: boolean; contact: string; notes: string;
  fichiers: Record<string, string>; score_ats: number | null; adequation: number | null;
  historique: { date: string; statut: Statut }[];
  reponses: { question: string; reponse: string }[];
}
export interface CrmStats {
  total: number; par_statut: Record<Statut, number>; envoyees: number; taux_reponse: number; taux_entretien: number;
  relances_a_faire: number; cette_semaine: number;
}
export const STATUT_LABEL: Record<Statut, string> = {
  brouillon: "Brouillon", a_envoyer: "À envoyer", envoyee: "Envoyée", relancee: "Relancée", entretien: "Entretien",
  offre: "Offre reçue", refus: "Refus", abandon: "Abandon",
};

export interface Company {
  nom: string; siren: string; activite: string; date_creation: string; effectif: string; adresse: string;
  dirigeants: string[]; categorie: string; source: string;
}

export type TypeReaction = "postuler" | "passer" | "favori";
export type Raison = "metier" | "lieu" | "contrat" | "entreprise";
export const RAISON_LABEL: Record<Raison, string> = {
  metier: "Le métier", lieu: "Le lieu", contrat: "Le contrat", entreprise: "L'entreprise",
};
export interface Reaction {
  offer_id: string; type: TypeReaction; date: string; horodatage: string;
  intitule: string; entreprise: string; lieu: string; contrat: Contrat;
  raison: Raison | null; rappel_le: string; rappel_actif: boolean; rappel_du: boolean;
}
export interface Preferences { contrats: Contrat[]; departements: string[]; mots_cles: string }

/** Erreur HTTP avec son code (ex. 401 = compte requis). */
export class ApiError extends Error {
  constructor(message: string, public status: number) { super(message); }
}

let memoryId: string | null = null;

// Identifiant anonyme du navigateur (POC). Remplacé par un vrai compte en V1.
export function clientId(): string {
  try {
    let id = localStorage.getItem("client_id");
    if (!id) {
      id = crypto.randomUUID();
      localStorage.setItem("client_id", id);
    }
    return id;
  } catch {
    memoryId ??= crypto.randomUUID();
    return memoryId;
  }
}

// ---------- Session (compte par lien magique) ----------
export interface AuthSession { access_token: string; refresh_token: string; expires_at: number }
export interface Me { connecte: boolean; email: string; palier: "invite" | "inscrit" | "premium"; onboarded: boolean }

function readSession(): AuthSession | null {
  try { return JSON.parse(localStorage.getItem("session") ?? "null"); } catch { return null; }
}
function writeSession(s: AuthSession | null) {
  try { s ? localStorage.setItem("session", JSON.stringify(s)) : localStorage.removeItem("session"); } catch {}
}

let refreshing: Promise<boolean> | null = null;
async function refreshSession(): Promise<boolean> {
  const s = readSession();
  if (!s?.refresh_token) return false;
  refreshing ??= fetch(`${API_URL}/api/auth/refresh`, {
    method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ refresh_token: s.refresh_token }),
  }).then(async (r) => {
    if (!r.ok) { writeSession(null); return false; }
    const d = await r.json();
    writeSession({ access_token: d.access_token, refresh_token: d.refresh_token, expires_at: Date.now() + d.expires_in * 1000 });
    return true;
  }).catch(() => false).finally(() => { refreshing = null; });
  return refreshing;
}

async function call<T>(path: string, init: RequestInit = {}, retry = true): Promise<T> {
  const isForm = init.body instanceof FormData;
  let s = readSession();
  if (s && s.expires_at - Date.now() < 60_000 && await refreshSession()) s = readSession();
  const res = await fetch(`${API_URL}${path}`, {
    ...init,
    headers: {
      ...(isForm ? {} : { "Content-Type": "application/json" }), "X-Client-Id": clientId(),
      ...(s ? { Authorization: `Bearer ${s.access_token}` } : {}), ...(init.headers ?? {}),
    },
  });
  if (res.status === 401 && s && retry) {
    // Jeton refusé : on tente un rafraîchissement, sinon on repasse en invité
    if (await refreshSession()) return call<T>(path, init, false);
    writeSession(null);
  }
  if (!res.ok) {
    let msg = `Erreur ${res.status}`;
    try { msg = (await res.json()).detail ?? msg; } catch {}
    throw new ApiError(typeof msg === "string" ? msg : "Requête invalide", res.status);
  }
  return res.json() as Promise<T>;
}

export const auth = {
  connecte: () => readSession() !== null,
  sendLink: (email: string) =>
    call<{ envoye: boolean; lien_demo: string | null }>("/api/auth/lien", { method: "POST", body: JSON.stringify({ email }) }),
  /** Retour du lien magique : garde la session et rattache au compte ce que ce navigateur a fait en invité. */
  open: async (access_token: string, refresh_token: string, expires_in: number) => {
    writeSession({ access_token, refresh_token, expires_at: Date.now() + expires_in * 1000 });
    try { return await call<{ email: string; palier: string }>("/api/auth/session", { method: "POST" }, false); }
    catch (e) { writeSession(null); throw e; }
  },
  me: () => call<Me>("/api/me"),
  logout: () => writeSession(null),
  exportData: () => call<Record<string, unknown>>("/api/me/export"),
  /** Supprime tout (données, fichiers, compte) puis repasse en invité. */
  deleteAccount: async () => {
    await call<{ ok: boolean }>("/api/me", { method: "DELETE" });
    writeSession(null);
  },
};

export const api = {
  search: (q: string, lieu: string, contrat: string) =>
    call<OfferSummary[]>(`/api/offers?${new URLSearchParams({ q, lieu, contrat })}`),
  offer: (id: string) => call<Offer>(`/api/offers/${encodeURIComponent(id)}`),
  company: (id: string) => call<Company>(`/api/offers/${encodeURIComponent(id)}/company`),
  profile: () => call<Profile>("/api/profile"),
  saveProfile: (p: Profile) => call<Profile>("/api/profile", { method: "PUT", body: JSON.stringify(p) }),
  importOffer: (url: string, texte: string) =>
    call<{ id: string; intitule: string; entreprise: string }>("/api/offers/import", {
      method: "POST", body: JSON.stringify({ url, texte }),
    }),
  questions: (id: string, n = 10) => call<Question[]>(`/api/offers/${encodeURIComponent(id)}/questions?n=${n}`),
  analyse: (id: string, reponses: { question: string; reponse: string }[]) =>
    call<Analysis>(`/api/offers/${encodeURIComponent(id)}/analyse`, {
      method: "POST", body: JSON.stringify({ reponses }),
    }),
  uploadCv: (file: File) => {
    const fd = new FormData();
    fd.append("file", file);
    return call<{ experiences: number; formations: number; nom: string }>("/api/onboarding/cv", { method: "POST", body: fd });
  },
  candidatures: () => call<Candidature[]>("/api/candidatures"),
  crmStats: () => call<CrmStats>("/api/candidatures/stats"),
  addCandidature: (c: { intitule: string; entreprise: string; lieu?: string; url?: string; statut?: Statut }) =>
    call<Candidature>("/api/candidatures", { method: "POST", body: JSON.stringify(c) }),
  updateCandidature: (id: string, patch: Partial<Pick<Candidature, "statut" | "notes" | "contact" | "relance_prevue">>) =>
    call<Candidature>(`/api/candidatures/${encodeURIComponent(id)}`, { method: "PATCH", body: JSON.stringify(patch) }),
  deleteCandidature: (id: string) =>
    call<{ ok: boolean }>(`/api/candidatures/${encodeURIComponent(id)}`, { method: "DELETE" }),
  preferences: () => call<Preferences>("/api/preferences"),
  savePreferences: (p: Preferences) => call<Preferences>("/api/preferences", { method: "PUT", body: JSON.stringify(p) }),
  pile: () => call<OfferSummary[]>("/api/swipe/pile"),
  react: (offer_id: string, type: TypeReaction) =>
    call<Reaction>("/api/swipe/reactions", { method: "POST", body: JSON.stringify({ offer_id, type }) }),
  raison: (offer_id: string, raison: Raison | null) =>
    call<Reaction>(`/api/swipe/reactions/${encodeURIComponent(offer_id)}/raison`, { method: "PATCH", body: JSON.stringify({ raison }) }),
  rappel: (offer_id: string, actif: boolean) =>
    call<Reaction>(`/api/swipe/reactions/${encodeURIComponent(offer_id)}/rappel`, { method: "PATCH", body: JSON.stringify({ actif }) }),
  undo: (offer_id: string) =>
    call<{ ok: boolean }>(`/api/swipe/reactions/${encodeURIComponent(offer_id)}`, { method: "DELETE" }),
  brouillon: (offer_id: string, reponses: { question: string; reponse: string }[]) =>
    call<Candidature>(`/api/swipe/reactions/${encodeURIComponent(offer_id)}/brouillon`, { method: "POST", body: JSON.stringify({ reponses }) }),
  passees: () => call<Reaction[]>("/api/swipe/passees"),
  favoris: () => call<Reaction[]>("/api/swipe/favoris"),
  quota: () => call<{ restant: number; limite: number; palier: string }>("/api/quota"),
  generate: (id: string, kinds: string[], instructions: string, reponses: { question: string; reponse: string }[]) =>
    call<Generation>(`/api/offers/${encodeURIComponent(id)}/generate`, {
      method: "POST", body: JSON.stringify({ kinds, instructions, reponses }),
    }),
};

// ---------- Accompagnement (conseils, orientation, parcours) ----------
export interface ArticleResume { slug: string; titre: string; categorie: string; resume: string; minutes: number }
export interface Article extends ArticleResume { sections: { titre: string; points: string[] }[] }
export interface Motivation { texte: string; moment: string }
export interface Association {
  nom: string; aide: string; public: string; contrats: string[]; url: string; mentorat: boolean; gratuit: boolean;
  ville: string; adresse: string;
}
export interface Aide { nom: string; pour_qui: string; ce_que_ca_apporte: string; url: string }
export interface Metier {
  slug: string; titre: string; domaine: string; resume: string; missions: string[]; qualites: string[];
  formations: string[]; profils: string[]; alternance: boolean;
}
export interface Filiere {
  slug: string; nom: string; niveau: string; duree: string; resume: string; acces: string; alternance: boolean; lien: string;
}
export interface ProfilOrientation { code: string; label: string; description: string }
export interface QuestionOrientation { id: string; texte: string; emoji: string }
export interface ResultatOrientation {
  scores: Record<string, number>; dominants: string[]; profils: ProfilOrientation[]; metiers: Metier[];
}
export interface EtapeParcours { id: string; titre: string; detail: string; lien: string; faite: boolean }

export const CATEGORIE_LABEL: Record<string, string> = {
  candidature: "Candidater", entretien: "Entretien", entreprise: "En entreprise", orientation: "Orientation", moral: "Moral", engagement: "Engagement",
};

export const guide = {
  articles: (categorie = "") => call<ArticleResume[]>(`/api/guide/articles?${new URLSearchParams({ categorie })}`),
  article: (slug: string) => call<Article>(`/api/guide/articles/${encodeURIComponent(slug)}`),
  motivation: (moment = "jour") => call<Motivation>(`/api/guide/motivation?${new URLSearchParams({ moment })}`),
  associations: (besoin = "", ville = "") =>
    call<Association[]>(`/api/guide/associations?${new URLSearchParams({ besoin, ville })}`),
  villes: () => call<string[]>("/api/guide/villes"),
  aides: () => call<Aide[]>("/api/guide/aides"),
  metiers: (profil = "") => call<Metier[]>(`/api/guide/metiers?${new URLSearchParams({ profil })}`),
  filieres: () => call<Filiere[]>("/api/guide/filieres"),
  questions: () => call<{ questions: QuestionOrientation[]; profils: ProfilOrientation[] }>("/api/orientation/questions"),
  resultat: (reponses: Record<string, number>) =>
    call<ResultatOrientation>("/api/orientation/resultat", { method: "POST", body: JSON.stringify({ reponses }) }),
  parcours: () => call<{ etapes: EtapeParcours[]; faites: number; total: number }>("/api/parcours"),
  saveLettre: (texte: string) =>
    call<{ lettre_base: string }>("/api/profile/lettre", { method: "PUT", body: JSON.stringify({ texte }) }),
  uploadLettre: (file: File) => {
    const fd = new FormData();
    fd.append("file", file);
    return call<{ lettre_base: string }>("/api/onboarding/lettre", { method: "POST", body: fd });
  },
};

export const CONTRAT_LABEL: Record<string, string> = {
  alternance: "Alternance", stage: "Stage", cdi: "CDI", cdd: "CDD", autre: "Autre",
};

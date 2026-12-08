// Réglages d'apparence et d'accessibilité : gardés sur l'appareil (localStorage), jamais envoyés au serveur.
// Chaque réglage devient un attribut data-* sur <html>, que globals.css traduit en variables CSS.

export type Apparence = {
  ambiance: "pop" | "neon" | "calme" | "soleil" | "nuit" | "carnet" | "bonbon";
  theme: "auto" | "clair" | "sombre";
  couleur: "violet" | "rose" | "vert" | "bleu" | "orange";
  style: "pop" | "sobre";
  texte: "normal" | "grand" | "tres-grand";
  contraste: "normal" | "eleve";
  animations: "auto" | "reduites";
  police: "normale" | "lisible";
};

export const DEFAUT: Apparence = {
  ambiance: "pop", theme: "auto", couleur: "violet", style: "pop", texte: "normal", contraste: "normal", animations: "auto", police: "normale",
};

export const CLE = "tlr-apparence";

// Pop et Calme suivent le thème et la couleur choisis ; les autres ambiances ont une palette fixe.
export const AMBIANCES_LIBRES: Apparence["ambiance"][] = ["pop", "calme"];
const TOUJOURS_SOMBRE = ["neon", "nuit"];
const FONDS: Partial<Record<Apparence["ambiance"], string>> = {
  neon: "#0E0E11", nuit: "#0A1630", calme: "#F6F8F7", soleil: "#FFF1E6", carnet: "#FBF7EE", bonbon: "#FFF0F7",
};

function ambianceSombre(a: Apparence): boolean {
  if (TOUJOURS_SOMBRE.includes(a.ambiance)) return true;
  if (!AMBIANCES_LIBRES.includes(a.ambiance)) return false;
  return a.theme === "sombre" || (a.theme === "auto" && matchMedia("(prefers-color-scheme: dark)").matches);
}

export function lire(): Apparence {
  try { return { ...DEFAUT, ...JSON.parse(localStorage.getItem(CLE) || "{}") }; } catch { return DEFAUT; }
}

export function appliquer(a: Apparence) {
  const h = document.documentElement;
  // Néon est toujours sombre ; Néon et Calme utilisent les contours fins du style sobre.
  const sombre = ambianceSombre(a);
  h.dataset.ambiance = a.ambiance;
  h.dataset.theme = sombre ? "sombre" : "clair";
  h.dataset.couleur = a.couleur;
  h.dataset.style = a.ambiance === "pop" ? a.style : "sobre";
  h.dataset.texte = a.texte;
  h.dataset.contraste = a.contraste;
  h.dataset.animations = a.animations;
  h.dataset.police = a.police;
  const fond = FONDS[a.ambiance] ?? (sombre ? "#121022" : "#F1EDFF");
  document.querySelector('meta[name="theme-color"]')?.setAttribute("content", fond);
}

export function enregistrer(a: Apparence) {
  localStorage.setItem(CLE, JSON.stringify(a));
  appliquer(a);
}

// Script exécuté avant l'affichage (dans <head>) : évite un flash de mauvais thème au chargement.
export const SCRIPT_AVANT_AFFICHAGE = `(function(){try{var d=${JSON.stringify(DEFAUT)};var a=Object.assign({},d,JSON.parse(localStorage.getItem("${CLE}")||"{}"));var h=document.documentElement;var s=a.ambiance==="neon"||a.ambiance==="nuit"||((a.ambiance==="pop"||a.ambiance==="calme")&&(a.theme==="sombre"||(a.theme==="auto"&&matchMedia("(prefers-color-scheme: dark)").matches)));h.dataset.theme=s?"sombre":"clair";["ambiance","couleur","texte","contraste","animations","police"].forEach(function(k){h.dataset[k]=a[k];});h.dataset.style=a.ambiance==="pop"?a.style:"sobre";}catch(e){}})();`;

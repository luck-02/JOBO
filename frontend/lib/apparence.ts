// Réglages d'apparence et d'accessibilité : gardés sur l'appareil (localStorage), jamais envoyés au serveur.
// Chaque réglage devient un attribut data-* sur <html>, que globals.css traduit en variables CSS.

export type Apparence = {
  theme: "auto" | "clair" | "sombre";
  couleur: "violet" | "rose" | "vert" | "bleu" | "orange";
  style: "pop" | "sobre";
  texte: "normal" | "grand" | "tres-grand";
  contraste: "normal" | "eleve";
  animations: "auto" | "reduites";
  police: "normale" | "lisible";
};

export const DEFAUT: Apparence = {
  theme: "auto", couleur: "violet", style: "pop", texte: "normal", contraste: "normal", animations: "auto", police: "normale",
};

export const CLE = "tlr-apparence";

export function lire(): Apparence {
  try { return { ...DEFAUT, ...JSON.parse(localStorage.getItem(CLE) || "{}") }; } catch { return DEFAUT; }
}

export function appliquer(a: Apparence) {
  const h = document.documentElement;
  const sombre = a.theme === "sombre" || (a.theme === "auto" && matchMedia("(prefers-color-scheme: dark)").matches);
  h.dataset.theme = sombre ? "sombre" : "clair";
  h.dataset.couleur = a.couleur;
  h.dataset.style = a.style;
  h.dataset.texte = a.texte;
  h.dataset.contraste = a.contraste;
  h.dataset.animations = a.animations;
  h.dataset.police = a.police;
  document.querySelector('meta[name="theme-color"]')?.setAttribute("content", sombre ? "#121022" : "#F1EDFF");
}

export function enregistrer(a: Apparence) {
  localStorage.setItem(CLE, JSON.stringify(a));
  appliquer(a);
}

// Script exécuté avant l'affichage (dans <head>) : évite un flash de mauvais thème au chargement.
export const SCRIPT_AVANT_AFFICHAGE = `(function(){try{var d=${JSON.stringify(DEFAUT)};var a=Object.assign({},d,JSON.parse(localStorage.getItem("${CLE}")||"{}"));var h=document.documentElement;var s=a.theme==="sombre"||(a.theme==="auto"&&matchMedia("(prefers-color-scheme: dark)").matches);h.dataset.theme=s?"sombre":"clair";["couleur","style","texte","contraste","animations","police"].forEach(function(k){h.dataset[k]=a[k];});}catch(e){}})();`;

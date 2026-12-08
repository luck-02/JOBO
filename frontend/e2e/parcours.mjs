// Test de bout en bout du parcours principal, en mode démo (aucune clé, aucun e-mail).
// Prérequis : API sur :8000 (AUTH_PROVIDER=demo) et front sur :3000. Lancement : npm run e2e
import { chromium, devices } from "playwright";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const BASE = process.env.E2E_BASE_URL ?? "http://localhost:3000";
const CV = process.env.E2E_CV ?? new URL("./cv-demo.pdf", import.meta.url).pathname;

const browser = await chromium.launch();
const page = await (await browser.newContext({ ...devices["iPhone 13"] })).newPage();
const step = (s) => console.log("•", s);

try {
  step("Invité : la pile s'affiche, postuler demande un compte");
  await page.goto(BASE + "/");
  await page.getByRole("button", { name: "Pas pour moi" }).click();          // un swipe gauche en invité
  await page.getByText("Offre masquée").waitFor();
  await page.getByRole("button", { name: "Postuler" }).click();
  await page.getByRole("link", { name: "Créer mon compte" }).click();

  step("Connexion par lien magique (démo)");
  await page.getByPlaceholder("ton.email@exemple.fr").fill(`e2e-${Date.now()}@example.com`);
  await page.getByRole("button", { name: "Recevoir mon lien" }).click();
  await page.getByRole("link", { name: "Mode démo : ouvrir le lien" }).click();
  await page.waitForURL("**/bienvenue");

  step("Import du CV de base");
  await page.locator('input[type="file"]').setInputFiles({ name: "cv.pdf", mimeType: "application/pdf", buffer: readFileSync(CV) });
  await page.getByText("CV lu ✔").waitFor();

  step("Compléter le profil (en démo, le CV n'est lu que pour le nom, l'e-mail et le téléphone)");
  await page.getByRole("link", { name: "Vérifier mon profil" }).click();
  await page.getByRole("button", { name: "+ Ajouter une formation" }).click();
  await page.getByPlaceholder("Diplôme", { exact: true }).fill("Bachelor Commerce");
  await page.getByPlaceholder("École", { exact: true }).fill("École Exemple");
  await page.getByRole("button", { name: "Enregistrer" }).last().click();
  await page.getByText("Profil enregistré ✔").waitFor();

  step("Le swipe fait en invité est gardé sur le compte");
  await page.goto(BASE + "/offres-passees");
  await page.locator(".card, li").first().waitFor();

  step("Postuler puis générer CV + lettre");
  await page.goto(BASE + "/");
  await page.getByRole("button", { name: "Postuler" }).click();
  await page.getByRole("button", { name: /Générer CV \+ lettre/ }).click();
  await page.getByText("C'est prêt ✓").waitFor({ timeout: 60_000 });

  step("La candidature est dans le Suivi");
  await page.goto(BASE + "/suivi");
  await page.getByText(/À envoyer/).first().waitFor();

  step("Export puis suppression du compte");
  await page.goto(BASE + "/profil");
  await page.getByText("Mes données", { exact: true }).click();
  const [dl] = await Promise.all([page.waitForEvent("download"), page.getByRole("button", { name: "Exporter mes données" }).click()]);
  const data = JSON.parse(readFileSync(await dl.path(), "utf8"));
  assert.ok(data.candidatures.length === 1 && data.swipes.length >= 2, "export incomplet");
  await page.getByRole("button", { name: "Supprimer mon compte" }).click();
  await page.getByRole("button", { name: "Oui, tout supprimer" }).click();
  await page.waitForURL(BASE + "/");
  assert.equal(await page.evaluate(() => localStorage.getItem("session")), null);
  console.log("OK : parcours complet");
} catch (e) {
  await page.screenshot({ path: "e2e/echec.png", fullPage: true });
  console.error("ÉCHEC (capture : e2e/echec.png)", e.message);
  process.exitCode = 1;
} finally {
  await browser.close();
}

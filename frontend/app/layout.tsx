import type { Metadata, Viewport } from "next";
import Link from "next/link";
import BottomNav from "../components/BottomNav";
import Icon from "../components/Icon";
import { SCRIPT_AVANT_AFFICHAGE } from "../lib/apparence";
import "./globals.css";

export const metadata: Metadata = {
  title: "TraverseLaRue – ton stage, ton alternance, en quelques swipes",
  description: "Swipe des offres de stage et d'alternance, et repars avec un CV et une lettre adaptés à chacune.",
};

export const viewport: Viewport = { width: "device-width", initialScale: 1, themeColor: "#5B2EE0" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fr" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: SCRIPT_AVANT_AFFICHAGE }} />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        {/* eslint-disable-next-line @next/next/no-page-custom-font */}
        <link rel="stylesheet"
              href="https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:opsz,wght@12..96,600;12..96,800&family=Inter:wght@400;500;600;700&family=Atkinson+Hyperlegible:wght@400;700&family=Archivo+Black&family=Plus+Jakarta+Sans:wght@500;700;800&family=Space+Grotesk:wght@500;700&family=Caveat:wght@700&family=Fredoka:wght@500;600&display=swap" />
      </head>
      <body>
        <a href="#contenu" className="skip">Aller au contenu</a>
        <header className="topbar">
          <Link href="/" className="logo" aria-label="TraverseLaRue, accueil">traverse<span>la rue</span></Link>
          <span className="badge">bêta</span>
          <Link href="/reglages" className="topbar-reglages" aria-label="Apparence et accessibilité"><Icon name="reglages" /></Link>
        </header>
        <BottomNav />
        <main className="container" id="contenu" tabIndex={-1}>{children}</main>
      </body>
    </html>
  );
}

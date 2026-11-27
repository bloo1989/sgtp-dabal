import type { Metadata } from "next";
import type { ReactNode } from "react";
import "./globals.css";

export const metadata: Metadata = {
  title: "SGTP-DABAL — Gestion Location d'Engins & Comptabilité",
  description:
    "SGTP-DABAL — Société Générale des Travaux Publics. Application de gestion de location d'engins, clients, locations et caisse (entrées/sorties). Pour nous, Vous servir.",
  icons: { icon: "/favicon.svg" },
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="fr">
      <body className="bg-slate-100 text-slate-900 antialiased">{children}</body>
    </html>
  );
}

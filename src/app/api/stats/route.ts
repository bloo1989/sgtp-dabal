
import { NextResponse } from "next/server";
import { db } from "@/db";
import { clients, engins, locations, mouvements } from "@/db/schema";
import { requireUser, unauthorized } from "@/lib/api-guard";
import { seedIfEmpty } from "@/lib/seed";

export const dynamic = "force-dynamic";

export async function GET() {
  const user = await requireUser();
  if (!user) return unauthorized();

  await seedIfEmpty();

  // PROFIL LECTURE : aucune donnée financière ou de location
  // n'est transmise au navigateur.
  if (user.role === "lecture") {
    const [allClients, allEngins] = await Promise.all([
      db.select().from(clients),
      db.select().from(engins),
    ]);

    return NextResponse.json({
      user: {
        nom: user.nom,
        username: user.username,
        role: user.role,
        mustChangePassword: user.mustChangePassword,
      },
      financesMasquees: true,
      nbClients: allClients.length,
      nbEngins: allEngins.length,
      nbEnginsDisponibles: allEngins.filter((e) => e.statut === "disponible").length,
      nbEnginsEnLocation: allEngins.filter((e) => e.statut === "en_location").length,
      nbEnginsMaintenance: allEngins.filter((e) => e.statut === "maintenance").length,

      // Valeurs neutres pour préserver la compatibilité de l'interface.
      nbLocationsEnCours: 0,
      solde: 0,
      totalEntrees: 0,
      totalSorties: 0,
      entreesMois: 0,
      sortiesMois: 0,
      mensuel: [],

      clients: allClients,
      engins: allEngins.map((e) => ({
        ...e,
        tarifJournalier: 0,
      })),
      locations: [],
      mouvements: [],
    });
  }

  // ADMINISTRATEUR ET COMPTABLE : données complètes.
  const [allClients, allEngins, allLocations, allMouvements] = await Promise.all([
    db.select().from(clients),
    db.select().from(engins),
    db.select().from(locations),
    db.select().from(mouvements),
  ]);

  const solde = allMouvements.reduce(
    (s, m) => s + (m.type === "entree" ? m.montant : -m.montant),
    0
  );

  const totalEntrees = allMouvements
    .filter((m) => m.type === "entree")
    .reduce((s, m) => s + m.montant, 0);

  const totalSorties = allMouvements
    .filter((m) => m.type === "sortie")
    .reduce((s, m) => s + m.montant, 0);

  const now = new Date();
  const moisActuel = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;

  const entreesMois = allMouvements
    .filter((m) => m.type === "entree" && m.date.startsWith(moisActuel))
    .reduce((s, m) => s + m.montant, 0);

  const sortiesMois = allMouvements
    .filter((m) => m.type === "sortie" && m.date.startsWith(moisActuel))
    .reduce((s, m) => s + m.montant, 0);

  const mensuel: { mois: string; entrees: number; sorties: number }[] = [];

  for (let i = 5; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
    const label = d.toLocaleDateString("fr-FR", { month: "short" });

    mensuel.push({
      mois: label,
      entrees: allMouvements
        .filter((m) => m.type === "entree" && m.date.startsWith(key))
        .reduce((s, m) => s + m.montant, 0),
      sorties: allMouvements
        .filter((m) => m.type === "sortie" && m.date.startsWith(key))
        .reduce((s, m) => s + m.montant, 0),
    });
  }

  return NextResponse.json({
    user: {
      nom: user.nom,
      username: user.username,
      role: user.role,
      mustChangePassword: user.mustChangePassword,
    },
    financesMasquees: false,
    nbClients: allClients.length,
    nbEngins: allEngins.length,
    nbEnginsDisponibles: allEngins.filter((e) => e.statut === "disponible").length,
    nbEnginsEnLocation: allEngins.filter((e) => e.statut === "en_location").length,
    nbEnginsMaintenance: allEngins.filter((e) => e.statut === "maintenance").length,
    nbLocationsEnCours: allLocations.filter((l) => l.statut === "en_cours").length,
    solde,
    totalEntrees,
    totalSorties,
    entreesMois,
    sortiesMois,
    mensuel,
    clients: allClients,
    engins: allEngins,
    locations: allLocations,
    mouvements: allMouvements,
  });
}

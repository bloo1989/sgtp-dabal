import { NextResponse } from "next/server";
import { db } from "@/db";
import { clients, engins, locations, mouvements } from "@/db/schema";
import { requireAdmin, unauthorized } from "@/lib/api-guard";

export const dynamic = "force-dynamic";

/**
 * Export complet des données (sauvegarde applicative).
 * Réservé à l'administrateur authentifié — aucune donnée n'est publique.
 */
export async function GET() {
  const user = await requireAdmin();
  if (!user) return unauthorized();

  const [allClients, allEngins, allLocations, allMouvements] = await Promise.all([
    db.select().from(clients),
    db.select().from(engins),
    db.select().from(locations),
    db.select().from(mouvements),
  ]);

  const payload = {
    application: "SGTP-DABAL",
    version: 1,
    genereLe: new Date().toISOString(),
    generePar: user.username,
    tables: {
      clients: allClients,
      engins: allEngins,
      locations: allLocations,
      mouvements: allMouvements,
    },
  };

  const date = new Date().toISOString().slice(0, 10);
  return new NextResponse(JSON.stringify(payload, null, 2), {
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Content-Disposition": `attachment; filename="sgtp-dabal-sauvegarde-${date}.json"`,
      "Cache-Control": "no-store",
    },
  });
}

import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { locations, engins, mouvements } from "@/db/schema";
import { desc, eq } from "drizzle-orm";
import { requireFinance, unauthorized } from "@/lib/api-guard";

export const dynamic = "force-dynamic";

export async function GET() {
  const user = await requireFinance();
  if (!user) return unauthorized();
  const rows = await db.select().from(locations).orderBy(desc(locations.id));
  return NextResponse.json(rows);
}

export async function POST(req: NextRequest) {
  const user = await requireFinance();
  if (!user) return unauthorized();

  const body = await req.json();
  const clientId = Number(body.clientId);
  const enginId = Number(body.enginId);
  const dateDebut = String(body.dateDebut ?? "");
  const dateFin = String(body.dateFin ?? "");
  if (!clientId || !enginId || !dateDebut || !dateFin) {
    return NextResponse.json({ error: "Client, engin et dates sont requis" }, { status: 400 });
  }

  const [engin] = await db.select().from(engins).where(eq(engins.id, enginId));
  const jours = Math.max(1, Math.round((new Date(dateFin).getTime() - new Date(dateDebut).getTime()) / 86400000) + 1);
  const montantTotal = Number(body.montantTotal ?? (engin ? engin.tarifJournalier * jours : 0));
  const avance = Number(body.avance ?? 0);

  if (!Number.isFinite(montantTotal) || montantTotal < 0 || !Number.isFinite(avance) || avance < 0) {
    return NextResponse.json({ error: "Montants invalides" }, { status: 400 });
  }

  const [row] = await db
    .insert(locations)
    .values({ clientId, enginId, dateDebut, dateFin, montantTotal, avance, statut: "en_cours" })
    .returning();

  await db.update(engins).set({ statut: "en_location" }).where(eq(engins.id, enginId));

  if (avance > 0) {
    await db.insert(mouvements).values({
      type: "entree",
      montant: avance,
      motif: `Avance location #${row.id} — ${engin?.nom ?? ""}`,
      categorie: "Location",
      date: dateDebut,
    });
  }

  return NextResponse.json(row, { status: 201 });
}

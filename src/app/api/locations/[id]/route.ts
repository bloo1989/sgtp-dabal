import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { locations, engins } from "@/db/schema";
import { eq } from "drizzle-orm";
import { requireFinance, unauthorized } from "@/lib/api-guard";

export const dynamic = "force-dynamic";

export async function PUT(req: NextRequest, ctx: { params: Promise<{ id: string }> }) {
  const user = await requireFinance();
  if (!user) return unauthorized();

  const { id } = await ctx.params;
  const body = await req.json();
  const [row] = await db
    .update(locations)
    .set({
      clientId: Number(body.clientId),
      enginId: Number(body.enginId),
      dateDebut: String(body.dateDebut),
      dateFin: String(body.dateFin),
      montantTotal: Number(body.montantTotal ?? 0),
      avance: Number(body.avance ?? 0),
      statut: String(body.statut ?? "en_cours"),
    })
    .where(eq(locations.id, Number(id)))
    .returning();

  if (row.statut === "terminee" || row.statut === "annulee") {
    await db.update(engins).set({ statut: "disponible" }).where(eq(engins.id, row.enginId));
  } else {
    await db.update(engins).set({ statut: "en_location" }).where(eq(engins.id, row.enginId));
  }

  return NextResponse.json(row);
}

export async function DELETE(_req: NextRequest, ctx: { params: Promise<{ id: string }> }) {
  const user = await requireFinance();
  if (!user) return unauthorized();

  const { id } = await ctx.params;
  const [row] = await db.select().from(locations).where(eq(locations.id, Number(id)));
  await db.delete(locations).where(eq(locations.id, Number(id)));
  if (row) {
    await db.update(engins).set({ statut: "disponible" }).where(eq(engins.id, row.enginId));
  }
  return NextResponse.json({ ok: true });
}

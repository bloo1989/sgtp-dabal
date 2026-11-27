import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { mouvements } from "@/db/schema";
import { eq } from "drizzle-orm";
import { requireAdmin, unauthorized } from "@/lib/api-guard";

export const dynamic = "force-dynamic";

/** Suppression d'une écriture de caisse : réservée à l'administrateur. */
export async function DELETE(_req: NextRequest, ctx: { params: Promise<{ id: string }> }) {
  const user = await requireAdmin();
  if (!user) return unauthorized();

  const { id } = await ctx.params;
  await db.delete(mouvements).where(eq(mouvements.id, Number(id)));
  return NextResponse.json({ ok: true });
}

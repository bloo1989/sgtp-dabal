import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { mouvements } from "@/db/schema";
import { desc } from "drizzle-orm";
import { requireFinance, unauthorized } from "@/lib/api-guard";

export const dynamic = "force-dynamic";

export async function GET() {
  const user = await requireFinance();
  if (!user) return unauthorized();
  const rows = await db.select().from(mouvements).orderBy(desc(mouvements.date), desc(mouvements.id));
  return NextResponse.json(rows);
}

export async function POST(req: NextRequest) {
  const user = await requireFinance();
  if (!user) return unauthorized();

  const body = await req.json();
  const type = String(body.type ?? "");
  const montant = Number(body.montant ?? 0);
  if (type !== "entree" && type !== "sortie") {
    return NextResponse.json({ error: "Type invalide (entree/sortie)" }, { status: 400 });
  }
  if (!Number.isFinite(montant) || montant <= 0) {
    return NextResponse.json({ error: "Montant invalide" }, { status: 400 });
  }
  const [row] = await db
    .insert(mouvements)
    .values({
      type,
      montant,
      motif: String(body.motif ?? "").slice(0, 500),
      categorie: String(body.categorie ?? "Divers"),
      date: String(body.date ?? new Date().toISOString().slice(0, 10)),
    })
    .returning();
  return NextResponse.json(row, { status: 201 });
}

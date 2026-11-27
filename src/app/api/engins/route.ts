import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { engins } from "@/db/schema";
import { desc } from "drizzle-orm";
import { requireUser, unauthorized } from "@/lib/api-guard";

export const dynamic = "force-dynamic";

export async function GET() {
  const user = await requireUser();
  if (!user) return unauthorized();
  const rows = await db.select().from(engins).orderBy(desc(engins.id));
  return NextResponse.json(rows);
}

export async function POST(req: NextRequest) {
  const user = await requireUser();
  if (!user) return unauthorized();
  if (user.role === "lecture") return NextResponse.json({ error: "Droits insuffisants" }, { status: 403 });

  const body = await req.json();
  const nom = String(body.nom ?? "").trim();
  if (!nom) return NextResponse.json({ error: "Le nom de l'engin est requis" }, { status: 400 });
  const [row] = await db
    .insert(engins)
    .values({
      nom,
      type: String(body.type ?? "Engin"),
      reference: String(body.reference ?? ""),
      tarifJournalier: Number(body.tarifJournalier ?? 0),
      statut: String(body.statut ?? "disponible"),
    })
    .returning();
  return NextResponse.json(row, { status: 201 });
}

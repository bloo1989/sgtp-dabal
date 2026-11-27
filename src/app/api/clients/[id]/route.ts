import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { clients } from "@/db/schema";
import { eq } from "drizzle-orm";
import { requireUser, unauthorized } from "@/lib/api-guard";

export const dynamic = "force-dynamic";

export async function PUT(req: NextRequest, ctx: { params: Promise<{ id: string }> }) {
  const user = await requireUser();
  if (!user) return unauthorized();
  if (user.role === "lecture") return NextResponse.json({ error: "Droits insuffisants" }, { status: 403 });

  const { id } = await ctx.params;
  const body = await req.json();
  const [row] = await db
    .update(clients)
    .set({
      nom: String(body.nom ?? ""),
      telephone: String(body.telephone ?? ""),
      email: String(body.email ?? ""),
      adresse: String(body.adresse ?? ""),
    })
    .where(eq(clients.id, Number(id)))
    .returning();
  return NextResponse.json(row);
}

export async function DELETE(_req: NextRequest, ctx: { params: Promise<{ id: string }> }) {
  const user = await requireUser();
  if (!user) return unauthorized();
  if (user.role === "lecture") return NextResponse.json({ error: "Droits insuffisants" }, { status: 403 });

  const { id } = await ctx.params;
  await db.delete(clients).where(eq(clients.id, Number(id)));
  return NextResponse.json({ ok: true });
}

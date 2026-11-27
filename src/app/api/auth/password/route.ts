import { NextRequest, NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { users } from "@/db/schema";
import {
  createSession,
  hashPassword,
  revokeAllSessions,
  validatePasswordPolicy,
  verifyPassword,
} from "@/lib/auth";
import { requireUser, unauthorized } from "@/lib/api-guard";

export const dynamic = "force-dynamic";

export async function PUT(req: NextRequest) {
  const current = await requireUser();
  if (!current) return unauthorized();

  const body = await req.json().catch(() => ({}));
  const currentPassword = String(body.currentPassword ?? "");
  const newPassword = String(body.newPassword ?? "");

  const [user] = await db.select().from(users).where(eq(users.id, current.id)).limit(1);
  if (!user) return unauthorized();

  if (!(await verifyPassword(currentPassword, user.passwordHash))) {
    return NextResponse.json({ error: "Mot de passe actuel incorrect." }, { status: 400 });
  }

  const policyError = validatePasswordPolicy(newPassword);
  if (policyError) return NextResponse.json({ error: policyError }, { status: 400 });

  if (await verifyPassword(newPassword, user.passwordHash)) {
    return NextResponse.json({ error: "Le nouveau mot de passe doit être différent de l'actuel." }, { status: 400 });
  }

  await db
    .update(users)
    .set({ passwordHash: await hashPassword(newPassword), mustChangePassword: false })
    .where(eq(users.id, user.id));

  // Toutes les autres sessions sont révoquées, puis une nouvelle est émise.
  await revokeAllSessions(user.id);
  await createSession(user.id);

  return NextResponse.json({ ok: true });
}


import { NextRequest, NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { users } from "@/db/schema";
import {
  createSession,
  ensureAdminUser,
  verifyPassword,
} from "@/lib/auth";
import {
  checkRateLimit,
  clearFailures,
  registerFailure,
} from "@/lib/rate-limit";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  const ip = (req.headers.get("x-forwarded-for") ?? "local")
    .split(",")[0]
    .trim();

  const rateLimitKey = `login:${ip}`;
  const limit = checkRateLimit(rateLimitKey);

  if (!limit.allowed) {
    return NextResponse.json(
      {
        error: `Trop de tentatives. Réessayez dans ${limit.retryAfterMin} minute(s).`,
      },
      { status: 429 }
    );
  }

  let body: { username?: string; password?: string };

  try {
    body = await req.json();
  } catch {
    return NextResponse.json(
      { error: "Requête invalide." },
      { status: 400 }
    );
  }

  const username = String(body.username ?? "").trim().toLowerCase();
  const password = String(body.password ?? "");

  if (!username || !password) {
    registerFailure(rateLimitKey);

    return NextResponse.json(
      { error: "Identifiant et mot de passe requis." },
      { status: 400 }
    );
  }

  await ensureAdminUser();

  const [user] = await db
    .select()
    .from(users)
    .where(eq(users.username, username))
    .limit(1);

  // Même réponse pour un compte inexistant, désactivé ou un mauvais mot de passe.
  if (
    !user ||
    !user.isActive ||
    !(await verifyPassword(password, user.passwordHash))
  ) {
    registerFailure(rateLimitKey);

    return NextResponse.json(
      { error: "Identifiant ou mot de passe incorrect." },
      { status: 401 }
    );
  }

  clearFailures(rateLimitKey);

  await createSession(user.id);

  return NextResponse.json({
    ok: true,
    user: {
      username: user.username,
      nom: user.nom,
      role: user.role,
      mustChangePassword: user.mustChangePassword,
    },
  });
}

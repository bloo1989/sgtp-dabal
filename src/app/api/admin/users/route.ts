
import { NextRequest, NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { users } from "@/db/schema";
import {
  hashPassword,
  validatePasswordPolicy,
} from "@/lib/auth";
import { requireAdmin, unauthorized } from "@/lib/api-guard";

export const dynamic = "force-dynamic";

const ROLES = ["admin", "comptable", "lecture"] as const;

type UserRole = (typeof ROLES)[number];

/**
 * GET : liste des utilisateurs.
 * Réservé aux administrateurs.
 * Aucun mot de passe ni hash n'est retourné.
 */
export async function GET() {
  const admin = await requireAdmin();
  if (!admin) return unauthorized();

  try {
    const allUsers = await db
      .select({
        id: users.id,
        username: users.username,
        nom: users.nom,
        role: users.role,
        isActive: users.isActive,
        mustChangePassword: users.mustChangePassword,
        lastLoginAt: users.lastLoginAt,
        createdAt: users.createdAt,
      })
      .from(users);

    return NextResponse.json({ users: allUsers });
  } catch {
    return NextResponse.json(
      { error: "Impossible de récupérer les utilisateurs." },
      { status: 500 }
    );
  }
}

/**
 * POST : création d'un compte utilisateur.
 * Le nouveau compte doit changer son mot de passe à la première connexion.
 */
export async function POST(req: NextRequest) {
  const admin = await requireAdmin();
  if (!admin) return unauthorized();

  try {
    const body = await req.json();

    const nom = String(body.nom ?? "").trim();
    const username = String(body.username ?? "").trim().toLowerCase();
    const password = String(body.password ?? "");
    const role = String(body.role ?? "");

    if (nom.length < 2 || nom.length > 100) {
      return NextResponse.json(
        { error: "Le nom doit contenir entre 2 et 100 caractères." },
        { status: 400 }
      );
    }

    if (!/^[a-z0-9._-]{3,40}$/.test(username)) {
      return NextResponse.json(
        {
          error:
            "Identifiant invalide : utilisez 3 à 40 caractères parmi les lettres, chiffres, points, tirets et underscores.",
        },
        { status: 400 }
      );
    }

    if (!ROLES.includes(role as UserRole)) {
      return NextResponse.json(
        { error: "Rôle invalide." },
        { status: 400 }
      );
    }

    const passwordError = validatePasswordPolicy(password);

    if (passwordError) {
      return NextResponse.json(
        { error: passwordError },
        { status: 400 }
      );
    }

    const existing = await db
      .select({ id: users.id })
      .from(users)
      .where(eq(users.username, username))
      .limit(1);

    if (existing.length > 0) {
      return NextResponse.json(
        { error: "Cet identifiant est déjà utilisé." },
        { status: 409 }
      );
    }

    const passwordHash = await hashPassword(password);

    const [createdUser] = await db
      .insert(users)
      .values({
        nom,
        username,
        passwordHash,
        role,
        isActive: true,
        mustChangePassword: true,
      })
      .returning({
        id: users.id,
        nom: users.nom,
        username: users.username,
        role: users.role,
        isActive: users.isActive,
        mustChangePassword: users.mustChangePassword,
        createdAt: users.createdAt,
      });

    return NextResponse.json(
      { message: "Compte créé avec succès.", user: createdUser },
      { status: 201 }
    );
  } catch (error) {
    console.error("Erreur création utilisateur :", error);

    return NextResponse.json(
      { error: "Impossible de créer le compte utilisateur." },
      { status: 500 }
    );
  }
}

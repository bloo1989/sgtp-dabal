
import { NextRequest, NextResponse } from "next/server";
import { and, eq, ne } from "drizzle-orm";
import { db } from "@/db";
import { users } from "@/db/schema";
import { revokeAllSessions } from "@/lib/auth";
import { requireAdmin, unauthorized } from "@/lib/api-guard";

export const dynamic = "force-dynamic";

const ROLES = ["admin", "comptable", "lecture"] as const;
type UserRole = (typeof ROLES)[number];

type RouteContext = {
  params: Promise<{ id: string }>;
};

/**
 * PATCH : modification d'un compte utilisateur.
 * Réservé aux administrateurs.
 */
export async function PATCH(
  req: NextRequest,
  context: RouteContext
) {
  const admin = await requireAdmin();
  if (!admin) return unauthorized();

  try {
    const { id: rawId } = await context.params;
    const id = Number(rawId);

    if (!Number.isSafeInteger(id) || id <= 0) {
      return NextResponse.json(
        { error: "Identifiant utilisateur invalide." },
        { status: 400 }
      );
    }

    const body = await req.json();

    const [target] = await db
      .select({
        id: users.id,
        role: users.role,
        isActive: users.isActive,
      })
      .from(users)
      .where(eq(users.id, id))
      .limit(1);

    if (!target) {
      return NextResponse.json(
        { error: "Utilisateur introuvable." },
        { status: 404 }
      );
    }

    const updates: {
      nom?: string;
      username?: string;
      role?: UserRole;
      isActive?: boolean;
    } = {};

    if (body.nom !== undefined) {
      const nom = String(body.nom).trim();

      if (nom.length < 2 || nom.length > 100) {
        return NextResponse.json(
          { error: "Le nom doit contenir entre 2 et 100 caractères." },
          { status: 400 }
        );
      }

      updates.nom = nom;
    }

    if (body.username !== undefined) {
      const username = String(body.username).trim().toLowerCase();

      if (!/^[a-z0-9._-]{3,40}$/.test(username)) {
        return NextResponse.json(
          { error: "Identifiant invalide." },
          { status: 400 }
        );
      }

      const existing = await db
        .select({ id: users.id })
        .from(users)
        .where(
          and(
            eq(users.username, username),
            ne(users.id, id)
          )
        )
        .limit(1);

      if (existing.length > 0) {
        return NextResponse.json(
          { error: "Cet identifiant est déjà utilisé." },
          { status: 409 }
        );
      }

      updates.username = username;
    }

    if (body.role !== undefined) {
      if (!ROLES.includes(body.role as UserRole)) {
        return NextResponse.json(
          { error: "Rôle invalide." },
          { status: 400 }
        );
      }

      updates.role = body.role as UserRole;
    }

    if (body.isActive !== undefined) {
      if (typeof body.isActive !== "boolean") {
        return NextResponse.json(
          { error: "Le statut du compte est invalide." },
          { status: 400 }
        );
      }

      updates.isActive = body.isActive;
    }

    // Empêcher l'administrateur de se bloquer lui-même.
    if (id === admin.id) {
      if (updates.role !== undefined && updates.role !== "admin") {
        return NextResponse.json(
          { error: "Vous ne pouvez pas retirer votre propre rôle administrateur." },
          { status: 403 }
        );
      }

      if (updates.isActive === false) {
        return NextResponse.json(
          { error: "Vous ne pouvez pas désactiver votre propre compte." },
          { status: 403 }
        );
      }
    }

    // Ne jamais désactiver ou rétrograder le dernier administrateur actif.
    const willLoseAdmin =
      target.role === "admin" &&
      target.isActive &&
      (updates.role !== undefined && updates.role !== "admin" ||
        updates.isActive === false);

    if (willLoseAdmin) {
      const activeAdmins = await db
        .select({ id: users.id })
        .from(users)
        .where(
          and(
            eq(users.role, "admin"),
            eq(users.isActive, true)
          )
        );

      if (activeAdmins.length <= 1) {
        return NextResponse.json(
          { error: "Impossible de désactiver ou rétrograder le dernier administrateur actif." },
          { status: 409 }
        );
      }
    }

    if (Object.keys(updates).length === 0) {
      return NextResponse.json(
        { error: "Aucune modification fournie." },
        { status: 400 }
      );
    }

    await db
      .update(users)
      .set(updates)
      .where(eq(users.id, id));

    if (updates.isActive === false) {
      await revokeAllSessions(id);
    }

    const [updatedUser] = await db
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
      .from(users)
      .where(eq(users.id, id))
      .limit(1);

    return NextResponse.json({
      message: "Utilisateur modifié avec succès.",
      user: updatedUser,
    });
  } catch (error) {
    console.error("Erreur modification utilisateur :", error);

    return NextResponse.json(
      { error: "Impossible de modifier cet utilisateur." },
      { status: 500 }
    );
  }
}

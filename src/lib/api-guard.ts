import "server-only";
import { NextResponse } from "next/server";
import { getSessionUser, type SessionUser } from "@/lib/auth";

/** Réponse 401 standardisée (aucune donnée métier n'est divulguée). */
export function unauthorized(): NextResponse {
  return NextResponse.json({ error: "Authentification requise" }, { status: 401 });
}

/**
 * À appeler au début de CHAQUE route API métier.
 * Usage : `const user = await requireUser(); if (!user) return unauthorized();`
 */
export async function requireUser(): Promise<SessionUser | null> {
  try {
    return await getSessionUser();
  } catch {
    return null;
  }
}

/** Les données financières (caisse, locations) sont réservées aux rôles autorisés. */
export async function requireFinance(): Promise<SessionUser | null> {
  const user = await requireUser();
  if (!user) return null;
  return user.role === "lecture" ? null : user;
}

/** Réservé aux administrateurs (export de sauvegarde, gestion des comptes). */
export async function requireAdmin(): Promise<SessionUser | null> {
  const user = await requireUser();
  if (!user || user.role !== "admin") return null;
  return user;
}

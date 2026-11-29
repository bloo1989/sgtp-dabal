
import "server-only";
import { cookies, headers } from "next/headers";
import { randomBytes, createHash, scrypt, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";
import { and, eq, gt, lt } from "drizzle-orm";
import { db } from "@/db";
import { sessions, users } from "@/db/schema";

const scryptAsync = promisify(scrypt);

export const SESSION_COOKIE = "sgtp_session";
export const SESSION_DAYS = 7;

/**
 * Hachage sécurisé du mot de passe avec scrypt et un sel aléatoire.
 */
export async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(16).toString("hex");
  const derived = (await scryptAsync(password, salt, 64)) as Buffer;

  return `scrypt$${salt}$${derived.toString("hex")}`;
}

/**
 * Vérification du mot de passe à temps constant.
 */
export async function verifyPassword(
  password: string,
  stored: string
): Promise<boolean> {
  const [scheme, salt, hash] = stored.split("$");

  if (scheme !== "scrypt" || !salt || !hash) {
    return false;
  }

  const derived = (await scryptAsync(password, salt, 64)) as Buffer;
  const expected = Buffer.from(hash, "hex");

  if (expected.length !== derived.length) {
    return false;
  }

  return timingSafeEqual(derived, expected);
}

/**
 * Calcule l'empreinte SHA-256 du jeton de session.
 */
function hashToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

/**
 * Informations de l'utilisateur connecté.
 */
export interface SessionUser {
  id: number;
  username: string;
  nom: string;
  role: string;
  mustChangePassword: boolean;
}

/**
 * Création d'une session sécurisée.
 */
export async function createSession(userId: number): Promise<void> {
  // Vérifier que le compte existe et qu'il est actif.
  const [user] = await db
    .select({ id: users.id })
    .from(users)
    .where(and(eq(users.id, userId), eq(users.isActive, true)))
    .limit(1);

  if (!user) {
    throw new Error("Compte inexistant ou désactivé.");
  }

  const token = randomBytes(32).toString("hex");
  const expiresAt = new Date(Date.now() + SESSION_DAYS * 86_400_000);

  await db.insert(sessions).values({
    tokenHash: hashToken(token),
    userId,
    expiresAt,
  });

  // Suppression des sessions expirées.
  await db.delete(sessions).where(lt(sessions.expiresAt, new Date()));

  // Mise à jour de la dernière connexion.
  await db
    .update(users)
    .set({ lastLoginAt: new Date() })
    .where(eq(users.id, userId));

  const hdrs = await headers();

  const isHttps =
    (hdrs.get("x-forwarded-proto") ?? "")
      .split(",")[0]
      .trim() === "https";

  const jar = await cookies();

  jar.set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: isHttps,
    path: "/",
    expires: expiresAt,
  });
}

/**
 * Destruction de la session actuelle.
 */
export async function destroySession(): Promise<void> {
  const jar = await cookies();
  const token = jar.get(SESSION_COOKIE)?.value;

  if (token) {
    await db
      .delete(sessions)
      .where(eq(sessions.tokenHash, hashToken(token)));
  }

  jar.delete(SESSION_COOKIE);
}

/**
 * Récupération de l'utilisateur connecté.
 *
 * Un compte désactivé ne peut plus utiliser ses anciennes sessions.
 */
export async function getSessionUser(): Promise<SessionUser | null> {
  const jar = await cookies();
  const token = jar.get(SESSION_COOKIE)?.value;

  if (!token) {
    return null;
  }

  const rows = await db
    .select({
      id: users.id,
      username: users.username,
      nom: users.nom,
      role: users.role,
      mustChangePassword: users.mustChangePassword,
    })
    .from(sessions)
    .innerJoin(users, eq(sessions.userId, users.id))
    .where(
      and(
        eq(sessions.tokenHash, hashToken(token)),
        gt(sessions.expiresAt, new Date()),
        eq(users.isActive, true)
      )
    )
    .limit(1);

  return rows[0] ?? null;
}

/**
 * Révocation de toutes les sessions d'un utilisateur.
 */
export async function revokeAllSessions(userId: number): Promise<void> {
  await db.delete(sessions).where(eq(sessions.userId, userId));
}

/**
 * Création du compte administrateur initial
 * uniquement si aucun utilisateur n'existe.
 */
export async function ensureAdminUser(): Promise<void> {
  const existing = await db
    .select({ id: users.id })
    .from(users)
    .limit(1);

  if (existing.length > 0) {
    return;
  }

  const username =
    (process.env.ADMIN_USERNAME ?? "admin").trim() || "admin";

  const password = process.env.ADMIN_INITIAL_PASSWORD;

  if (!password || password.length < 12) {
    throw new Error(
      "ADMIN_INITIAL_PASSWORD doit être défini et contenir au moins 12 caractères."
    );
  }

  await db
    .insert(users)
    .values({
      username,
      nom: "Administrateur",
      passwordHash: await hashPassword(password),
      role: "admin",
      mustChangePassword: true,
      isActive: true,
    })
    .onConflictDoNothing();
}

/**
 * Politique minimale de sécurité des mots de passe.
 */
export function validatePasswordPolicy(password: string): string | null {
  if (password.length < 10) {
    return "Le mot de passe doit contenir au moins 10 caractères.";
  }

  if (!/[a-z]/.test(password)) {
    return "Il doit contenir au moins une minuscule.";
  }

  if (!/[A-Z]/.test(password)) {
    return "Il doit contenir au moins une majuscule.";
  }

  if (!/[0-9]/.test(password)) {
    return "Il doit contenir au moins un chiffre.";
  }

  if (
    password.toLowerCase() === "password" ||
    password.toLowerCase().includes("sgtpdabal")
  ) {
    return "Ce mot de passe est trop évident. Choisissez-en un autre.";
  }

  return null;
}

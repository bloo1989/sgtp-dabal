
import { ensureAdminUser } from "@/lib/auth";

/**
 * Initialise uniquement le compte administrateur.
 * Aucune donnée fictive n'est ajoutée à la base.
 */
export async function seedIfEmpty(): Promise<void> {
  await ensureAdminUser();
}

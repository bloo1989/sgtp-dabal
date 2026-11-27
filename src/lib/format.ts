/** Formatage monétaire en Ariary (Ar) */
export function formatAr(n: number | string | null | undefined): string {
  const v = Number(n ?? 0);
  if (Number.isNaN(v)) return "0 Ar";
  return new Intl.NumberFormat("fr-FR", { maximumFractionDigits: 0 }).format(v) + " Ar";
}

/** Formatage date ISO (YYYY-MM-DD) → 12/05/2026 */
export function formatDate(iso: string | Date | null | undefined): string {
  if (!iso) return "—";
  const d = typeof iso === "string" ? new Date(iso + "T00:00:00") : iso;
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleDateString("fr-FR", { day: "2-digit", month: "2-digit", year: "numeric" });
}

/** Date du jour au format YYYY-MM-DD */
export function todayISO(): string {
  const d = new Date();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${d.getFullYear()}-${m}-${day}`;
}

/** Nombre de jours entre deux dates ISO (minimum 1) */
export function nbJours(debut: string, fin: string): number {
  const a = new Date(debut + "T00:00:00").getTime();
  const b = new Date(fin + "T00:00:00").getTime();
  const diff = Math.round((b - a) / 86400000) + 1;
  return diff > 0 ? diff : 1;
}

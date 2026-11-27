
import { db } from "@/db";
import { users } from "@/db/schema";
import { Logo } from "@/components/Logo";
import LoginForm from "./LoginForm";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Connexion — SGTP-DABAL",
  robots: { index: false, follow: false },
};

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>;
}) {
  const { next } = await searchParams;

  // Détection du premier démarrage ou du changement obligatoire du mot de passe.
  let premierDemarrage = false;

  try {
    const rows = await db
      .select({
        mustChange: users.mustChangePassword,
      })
      .from(users)
      .limit(1);

    premierDemarrage = rows.length === 0 || rows[0].mustChange;
  } catch (error) {
    console.error("Erreur lors de la vérification du compte utilisateur :", error);
    premierDemarrage = false;
  }

  // On accepte uniquement les chemins internes pour éviter les redirections ouvertes.
  const destination =
    next && next.startsWith("/") && !next.startsWith("//") ? next : "/";

  return (
    <main className="relative flex min-h-screen items-center justify-center overflow-hidden bg-ink px-4 py-10">
      {/* Décoration */}
      <div className="pointer-events-none absolute -left-32 -top-32 h-96 w-96 rounded-full bg-brand/15 blur-3xl" />

      <div className="pointer-events-none absolute -bottom-40 -right-32 h-96 w-96 rounded-full bg-brand/10 blur-3xl" />

      <div
        className="pointer-events-none absolute inset-0 opacity-[0.06]"
        style={{
          backgroundImage:
            "repeating-linear-gradient(45deg, #eab308 0, #eab308 2px, transparent 2px, transparent 22px)",
        }}
      />

      <div className="relative w-full max-w-md">
        {/* Logo */}
        <div className="mb-6 rounded-2xl bg-white p-4 shadow-2xl shadow-black/40">
          <Logo className="mx-auto h-16 w-full" />
        </div>

        {/* Formulaire de connexion */}
        <div className="rounded-3xl border border-white/10 bg-white p-7 shadow-2xl shadow-black/40 sm:p-8">
          <div className="mb-6 text-center">
            <h1 className="text-2xl font-black tracking-tight text-ink">
              Espace sécurisé
            </h1>

            <p className="mt-1 text-sm text-slate-500">
              Accès réservé au personnel autorisé de SGTP-DABAL
            </p>
          </div>

          <LoginForm
            next={destination}
            premierDemarrage={premierDemarrage}
          />

          <div className="mt-6 rounded-xl bg-slate-50 p-3 text-center text-[11px] leading-relaxed text-slate-500">
            🔒 Connexion sécurisée · Vos données (clients, locations et caisse)
            ne sont accessibles qu'après authentification.
          </div>
        </div>

        {/* Pied de page */}
        <p className="mt-5 text-center text-xs text-slate-500">
          <span className="font-black text-white">SGTP-DABAL</span>
          {" "}· Société Générale des Travaux Publics
        </p>

        <p className="mt-1 text-center font-serif text-xs italic text-brand">
          Pour nous, Vous servir
        </p>
      </div>
    </main>
  );
}

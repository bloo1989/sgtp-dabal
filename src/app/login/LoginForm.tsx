"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Eye, EyeOff, LogIn, Loader2, ShieldAlert, KeyRound } from "lucide-react";

export default function LoginForm({
  next,
  premierDemarrage,
}: {
  next: string;
  premierDemarrage: boolean;
}) {
  const router = useRouter();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [show, setShow] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, password }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error ?? "Connexion impossible.");
        setBusy(false);
        return;
      }
      router.replace(next);
      router.refresh();
    } catch {
      setError("Serveur injoignable. Vérifiez votre connexion.");
      setBusy(false);
    }
  }

  return (
    <>
      {premierDemarrage && (
  <div className="mb-5 rounded-xl border border-brand/40 bg-brand/10 p-3.5 text-xs text-ink">
    <p className="flex items-center gap-1.5 font-black">
      <ShieldAlert size={14} /> Première connexion
    </p>
    <p className="mt-1 leading-relaxed text-slate-600">
      Utilisez les identifiants administrateur qui vous ont été communiqués
      par le responsable de l'application. Vous devrez modifier votre mot
      de passe après votre première connexion.
    </p>
  </div>
)}

      <form onSubmit={submit} className="space-y-4" autoComplete="on">
        <div>
          <label htmlFor="username" className="mb-1.5 block text-xs font-bold uppercase tracking-wide text-slate-500">
            Identifiant
          </label>
          <input
            id="username"
            name="username"
            autoComplete="username"
            autoFocus
            required
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm font-medium text-ink outline-none transition focus:border-brand focus:bg-white focus:ring-2 focus:ring-brand/30"
            placeholder="admin"
          />
        </div>

        <div>
          <label htmlFor="password" className="mb-1.5 block text-xs font-bold uppercase tracking-wide text-slate-500">
            Mot de passe
          </label>
          <div className="relative">
            <input
              id="password"
              name="password"
              type={show ? "text" : "password"}
              autoComplete="current-password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 pr-12 text-sm font-medium text-ink outline-none transition focus:border-brand focus:bg-white focus:ring-2 focus:ring-brand/30"
              placeholder="••••••••••"
            />
            <button
              type="button"
              onClick={() => setShow((s) => !s)}
              aria-label={show ? "Masquer le mot de passe" : "Afficher le mot de passe"}
              className="absolute right-2 top-1/2 -translate-y-1/2 rounded-lg p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
            >
              {show ? <EyeOff size={17} /> : <Eye size={17} />}
            </button>
          </div>
        </div>

        {error && (
          <div className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-3 text-sm font-medium text-rose-700">
            <KeyRound size={16} className="mt-0.5 shrink-0" /> {error}
          </div>
        )}

        <button
          type="submit"
          disabled={busy}
          className="flex w-full items-center justify-center gap-2 rounded-xl bg-brand px-5 py-3.5 text-sm font-black text-ink shadow-lg shadow-brand/30 transition hover:bg-brand-dark disabled:opacity-60"
        >
          {busy ? <><Loader2 size={17} className="animate-spin" /> Vérification…</> : <><LogIn size={17} /> Se connecter</>}
        </button>
      </form>
    </>
  );
}

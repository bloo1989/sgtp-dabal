"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  LayoutDashboard, Users, Truck, ClipboardList, Wallet, Plus, Search,
  Pencil, Trash2, X, TrendingUp, TrendingDown, Banknote, CalendarDays,
  Printer, Download, RefreshCw, CheckCircle2, AlertTriangle, Clock,
  FileText, Phone, Mail, MapPin, Tractor, Wrench, CircleDollarSign,
  ArrowUpRight, ArrowDownRight, Receipt, LogOut, KeyRound, ShieldCheck, DatabaseBackup, Loader2, UserCog,
} from "lucide-react";
import { Logo, LogoMark } from "@/components/Logo";
import UserManagement from "@/components/UserManagement";
import { formatAr, formatDate, todayISO, nbJours } from "@/lib/format";

// ─── Types ──────────────────────────────────────────────────────────────────
type View = "dashboard" | "clients" | "engins" | "locations" | "caisse" | "users";

interface Client { id: number; nom: string; telephone: string; email: string; adresse: string; createdAt: string | null }
interface Engin { id: number; nom: string; type: string; reference: string; tarifJournalier: number; statut: string; createdAt: string | null }
interface LocationRow { id: number; clientId: number; enginId: number; dateDebut: string; dateFin: string; montantTotal: number; avance: number; statut: string; createdAt: string | null }
interface Mouvement { id: number; type: string; montant: number; motif: string; categorie: string; date: string; createdAt: string | null }
interface SessionInfo { nom: string; username: string; role: string; mustChangePassword: boolean }
interface Stats {
  user: SessionInfo;
  financesMasquees: boolean;
  nbClients: number; nbEngins: number; nbEnginsDisponibles: number; nbEnginsEnLocation: number;
  nbEnginsMaintenance: number; nbLocationsEnCours: number; solde: number; totalEntrees: number;
  totalSorties: number; entreesMois: number; sortiesMois: number;
  mensuel: { mois: string; entrees: number; sorties: number }[];
  clients: Client[]; engins: Engin[]; locations: LocationRow[]; mouvements: Mouvement[];
}

const ENGIN_TYPES = ["Excavatrice", "Chargeur", "Grue", "Camion", "Bulldozer", "Niveauuse", "Compacteur", "Autre"];
const CATEGORIES = ["Location", "Vente", "Carburant", "Maintenance", "Salaires", "Loyer", "Divers"];

// ─── Petits composants ──────────────────────────────────────────────────────
function Badge({ children, tone }: { children: React.ReactNode; tone: string }) {
  const tones: Record<string, string> = {
    gold: "bg-brand/15 text-brand-deep",
    blue: "bg-blue-100 text-blue-700",
    rose: "bg-rose-100 text-rose-700",
    violet: "bg-violet-100 text-violet-700",
    slate: "bg-slate-100 text-slate-600",
    amber: "bg-amber-100 text-amber-700",
  };
  return <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold ${tones[tone] ?? tones.slate}`}>{children}</span>;
}

const btnPrimary = "flex items-center gap-2 rounded-xl bg-brand px-4 py-2.5 text-sm font-black text-ink shadow-lg shadow-brand/30 transition hover:bg-brand-dark";
const btnGhost = "flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm font-bold text-slate-600 hover:bg-slate-50";

function Modal({ title, onClose, children, wide }: { title: string; onClose: () => void; children: React.ReactNode; wide?: boolean }) {
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-ink/60 p-0 backdrop-blur-sm sm:items-center sm:p-4" onClick={onClose}>
      <div
        className={`max-h-[92vh] w-full overflow-y-auto rounded-t-3xl bg-white shadow-2xl sm:rounded-3xl ${wide ? "max-w-2xl" : "max-w-lg"}`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-slate-100 bg-white px-6 py-4">
          <h3 className="flex items-center gap-2.5 text-lg font-black text-ink">
            <span className="inline-block h-5 w-1.5 rounded-full bg-brand" />
            {title}
          </h3>
          <button onClick={onClose} className="rounded-full p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-700"><X size={20} /></button>
        </div>
        <div className="px-6 py-5">{children}</div>
      </div>
    </div>
  );
}

const inputCls = "w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 outline-none transition focus:border-brand focus:bg-white focus:ring-2 focus:ring-brand/30";
const labelCls = "mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-500";

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return <div><label className={labelCls}>{label}</label>{children}</div>;
}

function EmptyState({ icon, titre, texte }: { icon: React.ReactNode; titre: string; texte: string }) {
  return (
    <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-14 text-center">
      <div className="mb-3 rounded-full bg-slate-900 p-3 text-brand">{icon}</div>
      <p className="font-bold text-slate-700">{titre}</p>
      <p className="mt-1 max-w-sm text-sm text-slate-400">{texte}</p>
    </div>
  );
}

// ─── Page principale ────────────────────────────────────────────────────────
export default function Home() {
  const router = useRouter();
  const [view, setView] = useState<View>("dashboard");
  const [stats, setStats] = useState<Stats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [toast, setToast] = useState("");

  // Modales
  const [clientModal, setClientModal] = useState<Client | null | "new">(null);
  const [enginModal, setEnginModal] = useState<Engin | null | "new">(null);
  const [locationModal, setLocationModal] = useState<LocationRow | null | "new">(null);
  const [mouvementModal, setMouvementModal] = useState(false);
  const [passwordModal, setPasswordModal] = useState(false);
  const [confirm, setConfirm] = useState<{ titre: string; texte: string; onOk: () => void } | null>(null);

  // Recherches / filtres
  const [qClients, setQClients] = useState("");
  const [qEngins, setQEngins] = useState("");
  const [filtreEngin, setFiltreEngin] = useState("tous");
  const [qLocations, setQLocations] = useState("");
  const [filtreLocation, setFiltreLocation] = useState("tous");
  const [filtreCaisse, setFiltreCaisse] = useState<"tous" | "entree" | "sortie">("tous");
  const [qCaisse, setQCaise] = useState("");

  async function loadAll() {
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/stats", { cache: "no-store" });
      if (res.status === 401) {
        // Session absente ou expirée → retour à l'écran de connexion.
        router.replace("/login");
        return;
      }
      if (!res.ok) throw new Error("Erreur de chargement");
      setStats(await res.json());
    } catch {
      setError("Impossible de contacter le serveur. Vérifiez que la base de données est démarrée.");
    } finally {
      setLoading(false);
    }
  }

  async function logout() {
    try {
      await fetch("/api/auth/logout", { method: "POST" });
    } finally {
      router.replace("/login");
    }
  }

  useEffect(() => {
    // Chargement initial des données protégées.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void loadAll();
  }, []);

  function showToast(msg: string) {
    setToast(msg);
    setTimeout(() => setToast(""), 3200);
  }

  async function api(path: string, method: string, body?: unknown) {
    const res = await fetch(path, {
      method,
      headers: { "Content-Type": "application/json" },
      body: body ? JSON.stringify(body) : undefined,
    });
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      throw new Error(data.error ?? "Erreur serveur");
    }
    return res.json();
  }

  const clients = stats?.clients ?? [];
  const engins = stats?.engins ?? [];
  const locations = stats?.locations ?? [];
  const mouvements = stats?.mouvements ?? [];

  const clientById = useMemo(() => new Map(clients.map((c) => [c.id, c])), [clients]);
  const enginById = useMemo(() => new Map(engins.map((e) => [e.id, e])), [engins]);

  const solde = stats?.solde ?? 0;
  const maxMensuel = useMemo(() => Math.max(1, ...((stats?.mensuel ?? []).flatMap((m) => [m.entrees, m.sorties]))), [stats]);

  const clientsFiltres = clients.filter((c) => (c.nom + c.telephone + c.adresse).toLowerCase().includes(qClients.toLowerCase()));
  const enginsFiltres = engins.filter(
    (e) => (filtreEngin === "tous" || e.statut === filtreEngin) && (e.nom + e.type + e.reference).toLowerCase().includes(qEngins.toLowerCase())
  );
  const locationsFiltres = locations.filter((l) => {
    const c = clientById.get(l.clientId)?.nom ?? "";
    const e = enginById.get(l.enginId)?.nom ?? "";
    return (filtreLocation === "tous" || l.statut === filtreLocation) && (c + e + String(l.id)).toLowerCase().includes(qLocations.toLowerCase());
  });
  const mouvementsFiltres = mouvements.filter(
    (m) => (filtreCaisse === "tous" || m.type === filtreCaisse) && (m.motif + m.categorie).toLowerCase().includes(qCaisse.toLowerCase())
  );

  const locationsEnCours = locations.filter((l) => l.statut === "en_cours");
  const mouvementsRecents = [...mouvements].slice(0, 6);

  function exportCSV() {
    const lignes = ["Date;Type;Catégorie;Motif;Montant (Ar)"];
    for (const m of mouvementsFiltres) {
      lignes.push([m.date, m.type === "entree" ? "Entrée" : "Sortie", m.categorie, `"${m.motif.replace(/"/g, '""')}"`, m.montant].join(";"));
    }
    const blob = new Blob(["\uFEFF" + lignes.join("\n")], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url; a.download = "caisse-sgtp-dabal.csv"; a.click();
    URL.revokeObjectURL(url);
  }

  const navItems: { id: View; label: string; icon: React.ReactNode; badge?: number }[] = [
    { id: "dashboard", label: "Tableau de bord", icon: <LayoutDashboard size={19} /> },
    { id: "clients", label: "Clients", icon: <Users size={19} />, badge: clients.length },
    { id: "engins", label: "Engins", icon: <Truck size={19} />, badge: engins.length },
    { id: "locations", label: "Locations", icon: <ClipboardList size={19} />, badge: locationsEnCours.length },
    { id: "caisse", label: "Caisse", icon: <Wallet size={19} /> },
    ...(stats?.user?.role === "admin"
      ? [{ id: "users" as View, label: "Gestion des utilisateurs", icon: <UserCog size={19} /> }]
      : []),
  ];

  const titres: Record<View, string> = {
    dashboard: "Tableau de bord",
    clients: "Gestion des clients",
    engins: "Parc d'engins",
    locations: "Locations en cours & historique",
    caisse: "Entrées & sorties de caisse",
    users: "Gestion des utilisateurs",
  };

  return (
    <div className="min-h-screen bg-slate-100 text-slate-900">
      <div className="flex min-h-screen">
        {/* ── Sidebar ─ */}
        <aside className="print:hidden fixed inset-y-0 left-0 z-40 hidden w-64 flex-col bg-ink text-white lg:flex">
          <div className="border-b border-white/10 px-4 py-5">
            <div className="rounded-2xl bg-white p-2.5 shadow-lg shadow-black/30">
              <Logo className="h-14 w-full" />
            </div>
          </div>

          <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4">
            {navItems.map((item) => (
              <button
                key={item.id}
                onClick={() => setView(item.id)}
                className={`flex w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-bold transition ${
                  view === item.id ? "bg-brand text-ink shadow-lg shadow-brand/20" : "text-slate-300 hover:bg-white/10 hover:text-white"
                }`}
              >
                {item.icon}
                <span className="flex-1 text-left">{item.label}</span>
                {item.badge !== undefined && item.badge > 0 && (
                  <span className={`rounded-full px-2 py-0.5 text-[11px] font-black ${view === item.id ? "bg-ink/15 text-ink" : "bg-white/10 text-slate-300"}`}>{item.badge}</span>
                )}
              </button>
            ))}
          </nav>

          <div className="border-t border-white/10 px-4 py-4">
            <div className="rounded-2xl bg-white/5 p-4">
              <p className="text-[11px] font-bold uppercase tracking-widest text-slate-400">Solde de caisse</p>
              <p className={`mt-1 truncate text-xl font-black ${solde >= 0 ? "text-brand" : "text-rose-400"}`}>{formatAr(solde)}</p>
              <p className="mt-1 text-xs text-slate-400">{stats?.nbLocationsEnCours ?? 0} location(s) en cours</p>
            </div>
            <div className="mt-3 flex items-center gap-3 rounded-2xl border border-brand/30 bg-brand/10 p-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-brand text-xs font-black text-ink">
                {(stats?.user?.nom || stats?.user?.username || "AD").slice(0, 2).toUpperCase()}
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-bold text-white">{stats?.user?.nom || stats?.user?.username || "Administrateur"}</p>
                <p className="flex items-center gap-1 truncate text-[11px] uppercase tracking-wide text-brand">
                  <ShieldCheck size={10} /> {stats?.user?.role ?? "admin"} · connecté
                </p>
              </div>
              <button onClick={logout} title="Se déconnecter" className="rounded-lg p-1.5 text-slate-300 hover:bg-white/10 hover:text-white">
                <LogOut size={15} />
              </button>
            </div>

            <div className="mt-3 flex items-center gap-3 rounded-2xl bg-white/5 p-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white/10 font-black text-white">YB</div>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-bold text-white">Yannick Bloo</p>
                <p className="truncate text-[11px] uppercase tracking-wide text-slate-400">Ingénieur concepteur</p>
                <a href="tel:0757222027" className="mt-0.5 flex items-center gap-1.5 text-xs font-bold text-brand hover:underline">
                  <Phone size={11} /> 075 72 220 27
                </a>
              </div>
            </div>
            <p className="mt-3 text-center font-serif text-xs italic text-slate-500">Pour nous, Vous servir</p>
          </div>
        </aside>

        {/* ── Contenu ─ */}
        <div className="flex-1 lg:pl-64">
          {/* Topbar */}
          <header className="print:hidden sticky top-0 z-30 border-b border-slate-200 bg-white/90 backdrop-blur">
            <div className="flex items-center gap-3 px-4 py-3 sm:px-6">
              <LogoMark className="h-10 w-10 shrink-0 lg:hidden" />
              <div className="min-w-0 flex-1">
                <h1 className="truncate text-base font-black tracking-tight text-ink sm:text-lg">{titres[view]}</h1>
                <p className="hidden text-xs text-slate-400 sm:block">{new Date().toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long", year: "numeric" })}</p>
              </div>
              <button onClick={loadAll} className="rounded-xl border border-slate-200 p-2.5 text-slate-500 hover:bg-slate-50" title="Actualiser">
                <RefreshCw size={17} className={loading ? "animate-spin" : ""} />
              </button>
              <button
                onClick={() => setLocationModal("new")}
                className={`${btnPrimary} hidden md:flex`}
              >
                <Plus size={17} /> Nouvelle location
              </button>

              {/* Compte connecté */}
              <div className="flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white pl-1.5 pr-1">
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-ink text-[11px] font-black text-brand">
                  {(stats?.user?.nom || stats?.user?.username || "AD").slice(0, 2).toUpperCase()}
                </div>
                <div className="hidden pr-1 leading-tight sm:block">
                  <p className="max-w-[110px] truncate text-xs font-bold text-ink">{stats?.user?.nom || stats?.user?.username}</p>
                  <p className="flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wide text-slate-400">
                    <ShieldCheck size={10} className="text-brand-dark" /> {stats?.user?.role ?? "admin"}
                  </p>
                </div>
                <button onClick={() => setPasswordModal(true)} title="Changer mon mot de passe" className="rounded-lg p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-700">
                  <KeyRound size={16} />
                </button>
                <button onClick={logout} title="Se déconnecter" className="rounded-lg p-2 text-slate-400 hover:bg-rose-50 hover:text-rose-600">
                  <LogOut size={16} />
                </button>
              </div>
            </div>
            {/* Nav mobile */}
            <div className="flex gap-1 overflow-x-auto px-3 pb-2 lg:hidden">
              {navItems.map((item) => (
                <button
                  key={item.id}
                  onClick={() => setView(item.id)}
                  className={`flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-bold ${view === item.id ? "bg-brand text-ink" : "bg-slate-100 text-slate-600"}`}
                >
                  {item.icon} {item.label}
                </button>
              ))}
            </div>
          </header>

          <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6">
            {error && (
              <div className="mb-4 flex items-center gap-3 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700">
                <AlertTriangle size={18} /> {error}
              </div>
            )}

            {stats?.user?.mustChangePassword && (
              <div className="mb-4 flex flex-wrap items-center gap-3 rounded-2xl border border-brand/40 bg-brand/10 px-4 py-3 text-sm text-ink">
                <KeyRound size={18} className="shrink-0" />
                <p className="flex-1 font-medium">
                  <b>Sécurité :</b> vous utilisez encore le mot de passe par défaut. Changez-le pour protéger
                  les données de l&apos;entreprise.
                </p>
                <button onClick={() => setPasswordModal(true)} className="rounded-xl bg-ink px-4 py-2 text-xs font-black text-brand hover:bg-slate-800">
                  Changer maintenant
                </button>
              </div>
            )}

            {loading && !stats ? (
              <div className="flex flex-col items-center justify-center py-24 text-slate-400">
                <RefreshCw size={28} className="animate-spin" />
                <p className="mt-3 text-sm font-medium">Chargement des données…</p>
              </div>
            ) : stats ? (
              <>
                {view === "dashboard" && (
                  <Dashboard
                    stats={stats}
                    maxMensuel={maxMensuel}
                    locationsEnCours={locationsEnCours}
                    mouvementsRecents={mouvementsRecents}
                    clientById={clientById}
                    enginById={enginById}
                    onGo={setView}
                    onNewLocation={() => setLocationModal("new")}
                    onNewMouvement={() => setMouvementModal(true)}
                  />
                )}

                {view === "users" && stats.user.role === "admin" && (
                  <UserManagement />
                )}

                {view === "clients" && (
                  <section>
                    <div className="mb-4 flex flex-wrap items-center gap-3">
                      <div className="relative flex-1 sm:max-w-xs">
                        <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                        <input value={qClients} onChange={(e) => setQClients(e.target.value)} placeholder="Rechercher un client…" className={`${inputCls} pl-9`} />
                      </div>
                      <button onClick={() => setClientModal("new")} className={`${btnPrimary} ml-auto`}>
                        <Plus size={16} /> Nouveau client
                      </button>
                    </div>
                    {clientsFiltres.length === 0 ? (
                      <EmptyState icon={<Users size={24} />} titre="Aucun client" texte="Ajoutez votre premier client pour commencer à enregistrer des locations." />
                    ) : (
                      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                        {clientsFiltres.map((c) => {
                          const nbLoc = locations.filter((l) => l.clientId === c.id).length;
                          const total = locations.filter((l) => l.clientId === c.id).reduce((s, l) => s + l.montantTotal, 0);
                          return (
                            <div key={c.id} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:shadow-md">
                              <div className="flex items-start justify-between">
                                <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-brand/15 font-black text-brand-deep">{c.nom.charAt(0).toUpperCase()}</div>
                                <div className="flex gap-1">
                                  <button onClick={() => setClientModal(c)} className="rounded-lg p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-700" title="Modifier"><Pencil size={15} /></button>
                                  <button onClick={() => setConfirm({ titre: "Supprimer ce client ?", texte: `« ${c.nom} » et ses locations associées seront supprimés.`, onOk: async () => { await api(`/api/clients/${c.id}`, "DELETE"); showToast("Client supprimé"); loadAll(); } })} className="rounded-lg p-2 text-slate-400 hover:bg-rose-50 hover:text-rose-600" title="Supprimer"><Trash2 size={15} /></button>
                                </div>
                              </div>
                              <h3 className="mt-3 font-bold text-slate-900">{c.nom}</h3>
                              <div className="mt-2 space-y-1 text-sm text-slate-500">
                                {c.telephone && <p className="flex items-center gap-2"><Phone size={13} /> {c.telephone}</p>}
                                {c.email && <p className="flex items-center gap-2"><Mail size={13} /> {c.email}</p>}
                                {c.adresse && <p className="flex items-center gap-2"><MapPin size={13} /> {c.adresse}</p>}
                              </div>
                              <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3 text-xs">
                                <span className="font-semibold text-slate-500">{nbLoc} location(s)</span>
                                <span className="font-black text-brand-deep">{formatAr(total)}</span>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </section>
                )}

                {view === "engins" && (
                  <section>
                    <div className="mb-4 flex flex-wrap items-center gap-3">
                      <div className="relative flex-1 sm:max-w-xs">
                        <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                        <input value={qEngins} onChange={(e) => setQEngins(e.target.value)} placeholder="Rechercher un engin…" className={`${inputCls} pl-9`} />
                      </div>
                      <div className="flex gap-1 rounded-xl bg-slate-200/70 p-1">
                        {[
                          { v: "tous", l: "Tous" },
                          { v: "disponible", l: "Disponibles" },
                          { v: "en_location", l: "En location" },
                          { v: "maintenance", l: "Maintenance" },
                        ].map((f) => (
                          <button key={f.v} onClick={() => setFiltreEngin(f.v)} className={`rounded-lg px-3 py-1.5 text-xs font-bold ${filtreEngin === f.v ? "bg-white text-ink shadow" : "text-slate-500"}`}>{f.l}</button>
                        ))}
                      </div>
                      <button onClick={() => setEnginModal("new")} className={`${btnPrimary} ml-auto`}>
                        <Plus size={16} /> Nouvel engin
                      </button>
                    </div>
                    {enginsFiltres.length === 0 ? (
                      <EmptyState icon={<Truck size={24} />} titre="Aucun engin" texte="Ajoutez vos engins (excavatrices, chargeurs, camions…) avec leur tarif journalier." />
                    ) : (
                      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                        {enginsFiltres.map((e) => (
                          <div key={e.id} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:shadow-md">
                            <div className="flex items-start justify-between">
                              <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-ink text-brand"><Tractor size={20} /></div>
                              <div className="flex items-center gap-1">
                                <Badge tone={e.statut === "disponible" ? "gold" : e.statut === "en_location" ? "violet" : "rose"}>
                                  {e.statut === "disponible" ? "Disponible" : e.statut === "en_location" ? "En location" : "Maintenance"}
                                </Badge>
                                <button onClick={() => setEnginModal(e)} className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"><Pencil size={14} /></button>
                                <button onClick={() => setConfirm({ titre: "Supprimer cet engin ?", texte: `« ${e.nom} » sera définitivement supprimé.`, onOk: async () => { await api(`/api/engins/${e.id}`, "DELETE"); showToast("Engin supprimé"); loadAll(); } })} className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"><Trash2 size={14} /></button>
                              </div>
                            </div>
                            <h3 className="mt-3 font-bold text-slate-900">{e.nom}</h3>
                            <p className="text-sm text-slate-400">{e.type} {e.reference && `· Réf. ${e.reference}`}</p>
                            <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3">
                              <span className="text-xs font-semibold uppercase tracking-wide text-slate-400">Tarif / jour</span>
                              <span className="font-black text-brand-deep">{formatAr(e.tarifJournalier)}</span>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </section>
                )}

                {view === "locations" && (
                  <section>
                    <div className="mb-4 flex flex-wrap items-center gap-3">
                      <div className="relative flex-1 sm:max-w-xs">
                        <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                        <input value={qLocations} onChange={(e) => setQLocations(e.target.value)} placeholder="Rechercher (client, engin, n°)…" className={`${inputCls} pl-9`} />
                      </div>
                      <div className="flex gap-1 rounded-xl bg-slate-200/70 p-1">
                        {[
                          { v: "tous", l: "Toutes" },
                          { v: "en_cours", l: "En cours" },
                          { v: "terminee", l: "Terminées" },
                          { v: "annulee", l: "Annulées" },
                        ].map((f) => (
                          <button key={f.v} onClick={() => setFiltreLocation(f.v)} className={`rounded-lg px-3 py-1.5 text-xs font-bold ${filtreLocation === f.v ? "bg-white text-ink shadow" : "text-slate-500"}`}>{f.l}</button>
                        ))}
                      </div>
                      <button onClick={() => setLocationModal("new")} className={`${btnPrimary} ml-auto`}>
                        <Plus size={16} /> Nouvelle location
                      </button>
                    </div>
                    {locationsFiltres.length === 0 ? (
                      <EmptyState icon={<ClipboardList size={24} />} titre="Aucune location" texte="Créez une location : choisissez un client et un engin, les dates et le montant se calculent automatiquement." />
                    ) : (
                      <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-sm">
                        <table className="w-full min-w-[820px] text-sm">
                          <thead>
                            <tr className="border-b border-slate-100 text-left text-xs uppercase tracking-wide text-slate-400">
                              <th className="px-4 py-3 font-semibold">N°</th>
                              <th className="px-4 py-3 font-semibold">Client</th>
                              <th className="px-4 py-3 font-semibold">Engin</th>
                              <th className="px-4 py-3 font-semibold">Période</th>
                              <th className="px-4 py-3 text-right font-semibold">Montant</th>
                              <th className="px-4 py-3 text-right font-semibold">Avance</th>
                              <th className="px-4 py-3 text-right font-semibold">Reste</th>
                              <th className="px-4 py-3 font-semibold">Statut</th>
                              <th className="px-4 py-3 text-right font-semibold">Actions</th>
                            </tr>
                          </thead>
                          <tbody>
                            {locationsFiltres.map((l) => {
                              const reste = l.montantTotal - l.avance;
                              return (
                                <tr key={l.id} className="border-b border-slate-50 transition hover:bg-slate-50/70">
                                  <td className="px-4 py-3 font-black text-slate-400">#{l.id}</td>
                                  <td className="px-4 py-3 font-semibold text-slate-800">{clientById.get(l.clientId)?.nom ?? "—"}</td>
                                  <td className="px-4 py-3 text-slate-600">{enginById.get(l.enginId)?.nom ?? "—"}</td>
                                  <td className="px-4 py-3 text-slate-500">
                                    <span className="flex items-center gap-1.5"><CalendarDays size={13} /> {formatDate(l.dateDebut)} → {formatDate(l.dateFin)}</span>
                                    <span className="text-xs text-slate-400">{nbJours(l.dateDebut, l.dateFin)} jour(s)</span>
                                  </td>
                                  <td className="px-4 py-3 text-right font-bold">{formatAr(l.montantTotal)}</td>
                                  <td className="px-4 py-3 text-right font-semibold text-brand-deep">{formatAr(l.avance)}</td>
                                  <td className={`px-4 py-3 text-right font-bold ${reste > 0 ? "text-amber-600" : "text-slate-400"}`}>{formatAr(reste)}</td>
                                  <td className="px-4 py-3">
                                    <Badge tone={l.statut === "en_cours" ? "blue" : l.statut === "terminee" ? "gold" : "rose"}>
                                      {l.statut === "en_cours" ? "En cours" : l.statut === "terminee" ? "Terminée" : "Annulée"}
                                    </Badge>
                                  </td>
                                  <td className="px-4 py-3">
                                    <div className="flex justify-end gap-1">
                                      {l.statut === "en_cours" && (
                                        <button title="Marquer terminée" onClick={async () => { await api(`/api/locations/${l.id}`, "PUT", { ...l, statut: "terminee" }); showToast("Location terminée"); loadAll(); }} className="rounded-lg p-2 text-brand-dark hover:bg-brand/10"><CheckCircle2 size={16} /></button>
                                      )}
                                      <button onClick={() => setLocationModal(l)} className="rounded-lg p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-700"><Pencil size={15} /></button>
                                      <button onClick={() => setConfirm({ titre: "Supprimer cette location ?", texte: `La location #${l.id} sera définitivement supprimée.`, onOk: async () => { await api(`/api/locations/${l.id}`, "DELETE"); showToast("Location supprimée"); loadAll(); } })} className="rounded-lg p-2 text-slate-400 hover:bg-rose-50 hover:text-rose-600"><Trash2 size={15} /></button>
                                    </div>
                                  </td>
                                </tr>
                              );
                            })}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </section>
                )}

                {view === "caisse" && (
                  <section>
                    <div className="mb-4 grid gap-4 sm:grid-cols-3">
                      <div className="rounded-2xl bg-ink p-5 text-white shadow-lg">
                        <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-slate-400"><Banknote size={14} /> Solde actuel</p>
                        <p className={`mt-2 truncate text-2xl font-black ${solde >= 0 ? "text-brand" : "text-rose-400"}`}>{formatAr(solde)}</p>
                        <p className="mt-1 text-xs text-slate-400">Entrées − Sorties (tout l&apos;historique)</p>
                      </div>
                      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                        <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-slate-400"><ArrowUpRight size={14} className="text-brand-dark" /> Entrées du mois</p>
                        <p className="mt-2 text-2xl font-black text-brand-deep">{formatAr(stats.entreesMois)}</p>
                        <p className="mt-1 text-xs text-slate-400">Total entrées : {formatAr(stats.totalEntrees)}</p>
                      </div>
                      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                        <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-slate-400"><ArrowDownRight size={14} className="text-rose-600" /> Sorties du mois</p>
                        <p className="mt-2 text-2xl font-black text-rose-600">{formatAr(stats.sortiesMois)}</p>
                        <p className="mt-1 text-xs text-slate-400">Total sorties : {formatAr(stats.totalSorties)}</p>
                      </div>
                    </div>

                    <div className="mb-4 flex flex-wrap items-center gap-3">
                      <div className="relative flex-1 sm:max-w-xs">
                        <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                        <input value={qCaisse} onChange={(e) => setQCaise(e.target.value)} placeholder="Rechercher un mouvement…" className={`${inputCls} pl-9`} />
                      </div>
                      <div className="flex gap-1 rounded-xl bg-slate-200/70 p-1">
                        {([
                          { v: "tous", l: "Tous" },
                          { v: "entree", l: "Entrées" },
                          { v: "sortie", l: "Sorties" },
                        ] as const).map((f) => (
                          <button key={f.v} onClick={() => setFiltreCaisse(f.v)} className={`rounded-lg px-3 py-1.5 text-xs font-bold ${filtreCaisse === f.v ? "bg-white text-ink shadow" : "text-slate-500"}`}>{f.l}</button>
                        ))}
                      </div>
                      <div className="ml-auto flex flex-wrap gap-2">
                        <a href="/api/admin/export" className={btnGhost} title="Télécharger une sauvegarde complète (JSON) — administrateur">
                          <DatabaseBackup size={15} /> Sauvegarde
                        </a>
                        <button onClick={exportCSV} className={btnGhost}><Download size={15} /> CSV</button>
                        <button onClick={() => window.print()} className={btnGhost}><Printer size={15} /> Imprimer</button>
                        <button onClick={() => setMouvementModal(true)} className={btnPrimary}><Plus size={16} /> Nouveau mouvement</button>
                      </div>
                    </div>

                    {mouvementsFiltres.length === 0 ? (
                      <EmptyState icon={<Wallet size={24} />} titre="Aucun mouvement" texte="Enregistrez vos entrées (règlements clients) et sorties (carburant, maintenance, salaires…)." />
                    ) : (
                      <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-sm">
                        <table className="w-full min-w-[760px] text-sm">
                          <thead>
                            <tr className="border-b border-slate-100 text-left text-xs uppercase tracking-wide text-slate-400">
                              <th className="px-4 py-3 font-semibold">Date</th>
                              <th className="px-4 py-3 font-semibold">Type</th>
                              <th className="px-4 py-3 font-semibold">Motif</th>
                              <th className="px-4 py-3 font-semibold">Catégorie</th>
                              <th className="px-4 py-3 text-right font-semibold">Montant</th>
                              <th className="px-4 py-3 text-right font-semibold">Actions</th>
                            </tr>
                          </thead>
                          <tbody>
                            {mouvementsFiltres.map((m) => (
                              <tr key={m.id} className="border-b border-slate-50 hover:bg-slate-50/70">
                                <td className="whitespace-nowrap px-4 py-3 text-slate-500">{formatDate(m.date)}</td>
                                <td className="px-4 py-3">
                                  <Badge tone={m.type === "entree" ? "gold" : "rose"}>
                                    {m.type === "entree" ? <><ArrowUpRight size={12} /> Entrée</> : <><ArrowDownRight size={12} /> Sortie</>}
                                  </Badge>
                                </td>
                                <td className="max-w-[320px] truncate px-4 py-3 font-medium text-slate-700" title={m.motif}>{m.motif || "—"}</td>
                                <td className="px-4 py-3"><span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-500">{m.categorie}</span></td>
                                <td className={`px-4 py-3 text-right font-black ${m.type === "entree" ? "text-brand-deep" : "text-rose-600"}`}>
                                  {m.type === "entree" ? "+" : "−"}{formatAr(m.montant)}
                                </td>
                                <td className="px-4 py-3 text-right">
                                  <button onClick={() => setConfirm({ titre: "Supprimer ce mouvement ?", texte: "Cette ligne de caisse sera définitivement supprimée.", onOk: async () => { await api(`/api/mouvements/${m.id}`, "DELETE"); showToast("Mouvement supprimé"); loadAll(); } })} className="rounded-lg p-2 text-slate-400 hover:bg-rose-50 hover:text-rose-600"><Trash2 size={15} /></button>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </section>
                )}
              </>
            ) : null}
          </main>

          <footer className="print:hidden border-t border-slate-200 px-6 py-4 text-center text-xs text-slate-400">
            <p>
              <span className="font-black text-ink">SGTP-DABAL</span> · Société Générale des Travaux Publics · <span className="font-serif italic text-brand-dark">Pour nous, Vous servir</span>
            </p>
            <p className="mt-1">
              Contact : <span className="font-bold text-slate-600">Yannick Bloo</span> — Ingénieur concepteur —{" "}
              <a href="tel:0757222027" className="font-bold text-brand-deep hover:underline">075 72 220 27</a>
            </p>
          </footer>
        </div>
      </div>

      {/* ── Modales ── */}
      {clientModal && (
        <ClientForm
          initial={clientModal === "new" ? null : clientModal}
          onClose={() => setClientModal(null)}
          onSave={async (data) => {
            if (clientModal === "new") await api("/api/clients", "POST", data);
            else await api(`/api/clients/${(clientModal as Client).id}`, "PUT", data);
            showToast("Client enregistré"); setClientModal(null); loadAll();
          }}
        />
      )}
      {enginModal && (
        <EnginForm
          initial={enginModal === "new" ? null : enginModal}
          onClose={() => setEnginModal(null)}
          onSave={async (data) => {
            if (enginModal === "new") await api("/api/engins", "POST", data);
            else await api(`/api/engins/${(enginModal as Engin).id}`, "PUT", data);
            showToast("Engin enregistré"); setEnginModal(null); loadAll();
          }}
        />
      )}
      {locationModal && (
        <LocationForm
          initial={locationModal === "new" ? null : locationModal}
          clients={clients}
          engins={engins}
          onClose={() => setLocationModal(null)}
          onSave={async (data) => {
            if (locationModal === "new") await api("/api/locations", "POST", data);
            else await api(`/api/locations/${(locationModal as LocationRow).id}`, "PUT", data);
            showToast("Location enregistrée"); setLocationModal(null); loadAll();
          }}
        />
      )}
      {mouvementModal && (
        <MouvementForm
          onClose={() => setMouvementModal(false)}
          onSave={async (data) => {
            await api("/api/mouvements", "POST", data);
            showToast("Mouvement enregistré"); setMouvementModal(false); loadAll();
          }}
        />
      )}
      {passwordModal && (
        <PasswordForm
          onClose={() => setPasswordModal(false)}
          onDone={() => { setPasswordModal(false); showToast("Mot de passe mis à jour"); loadAll(); }}
        />
      )}
      {confirm && (
        <Modal title={confirm.titre} onClose={() => setConfirm(null)}>
          <p className="text-sm text-slate-600">{confirm.texte}</p>
          <div className="mt-6 flex justify-end gap-2">
            <button onClick={() => setConfirm(null)} className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-bold text-slate-600 hover:bg-slate-50">Annuler</button>
            <button onClick={async () => { const fn = confirm.onOk; setConfirm(null); await fn(); }} className="rounded-xl bg-rose-600 px-4 py-2.5 text-sm font-bold text-white hover:bg-rose-700">Confirmer</button>
          </div>
        </Modal>
      )}

      {toast && (
        <div className="fixed bottom-5 left-1/2 z-[60] flex -translate-x-1/2 items-center gap-2 rounded-2xl bg-ink px-5 py-3 text-sm font-bold text-white shadow-2xl">
          <CheckCircle2 size={17} className="text-brand" /> {toast}
        </div>
      )}
    </div>
  );
}

// ─── Tableau de bord ────────────────────────────────────────────────────────
function Dashboard({
  stats, maxMensuel, locationsEnCours, mouvementsRecents, clientById, enginById, onGo, onNewLocation, onNewMouvement,
}: {
  stats: Stats; maxMensuel: number; locationsEnCours: LocationRow[]; mouvementsRecents: Mouvement[];
  clientById: Map<number, Client>; enginById: Map<number, Engin>;
  onGo: (v: View) => void; onNewLocation: () => void; onNewMouvement: () => void;
}) {
  const kpis = [
    { label: "Solde de caisse", valeur: formatAr(stats.solde), icon: <Banknote size={20} />, tone: "bg-ink text-brand", sub: `${formatAr(stats.totalEntrees)} entrées · ${formatAr(stats.totalSorties)} sorties` },
    { label: "Locations en cours", valeur: String(stats.nbLocationsEnCours), icon: <Clock size={20} />, tone: "bg-blue-600 text-white", sub: `${stats.nbEnginsEnLocation} engin(s) actuellement loué(s)` },
    { label: "Engins disponibles", valeur: String(stats.nbEnginsDisponibles), icon: <Truck size={20} />, tone: "bg-brand text-ink", sub: `${stats.nbEngins} engin(s) au total · ${stats.nbEnginsMaintenance} en maintenance` },
    { label: "Clients actifs", valeur: String(stats.nbClients), icon: <Users size={20} />, tone: "bg-ink text-white", sub: "Base clients enregistrée" },
  ];

  return (
    <section className="space-y-5">
      {/* KPI */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {kpis.map((k) => (
          <div key={k.label} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between">
              <p className="text-xs font-semibold uppercase tracking-widest text-slate-400">{k.label}</p>
              <div className={`rounded-xl p-2 ${k.tone}`}>{k.icon}</div>
            </div>
            <p className="mt-2 truncate text-2xl font-black tracking-tight">{k.valeur}</p>
            <p className="mt-1 truncate text-xs text-slate-400">{k.sub}</p>
          </div>
        ))}
      </div>

      <div className="grid gap-5 xl:grid-cols-3">
        {/* Graphique 6 mois */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm xl:col-span-2">
          <div className="mb-4 flex items-center justify-between">
            <h3 className="font-bold text-slate-900">Entrées / Sorties — 6 derniers mois</h3>
            <div className="flex items-center gap-3 text-xs font-semibold text-slate-500">
              <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full bg-brand" /> Entrées</span>
              <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full bg-rose-400" /> Sorties</span>
            </div>
          </div>
          <div className="flex h-52 items-end gap-3 sm:gap-5">
            {stats.mensuel.map((m) => (
              <div key={m.mois} className="flex flex-1 flex-col items-center gap-2">
                <div className="flex h-44 w-full items-end justify-center gap-1.5">
                  <div className="w-4 rounded-t-lg bg-brand transition-all hover:bg-brand-dark sm:w-6" style={{ height: `${Math.max(2, (m.entrees / maxMensuel) * 100)}%` }} title={`Entrées : ${formatAr(m.entrees)}`} />
                  <div className="w-4 rounded-t-lg bg-rose-400 transition-all hover:bg-rose-500 sm:w-6" style={{ height: `${Math.max(2, (m.sorties / maxMensuel) * 100)}%` }} title={`Sorties : ${formatAr(m.sorties)}`} />
                </div>
                <span className="text-xs font-semibold capitalize text-slate-400">{m.mois}</span>
              </div>
            ))}
          </div>
          <div className="mt-4 grid grid-cols-2 gap-3 border-t border-slate-100 pt-4 text-sm">
            <div className="flex items-center gap-2 text-brand-deep"><TrendingUp size={16} /> Ce mois : <b>{formatAr(stats.entreesMois)}</b></div>
            <div className="flex items-center gap-2 text-rose-600"><TrendingDown size={16} /> Ce mois : <b>{formatAr(stats.sortiesMois)}</b></div>
          </div>
        </div>

        {/* Actions rapides */}
        <div className="flex flex-col gap-4">
          <div className="rounded-2xl bg-ink p-5 text-white shadow-lg">
            <h3 className="flex items-center gap-2 font-bold"><CircleDollarSign size={18} className="text-brand" /> Actions rapides</h3>
            <div className="mt-4 space-y-2">
              <button onClick={onNewLocation} className="flex w-full items-center gap-3 rounded-xl bg-brand px-4 py-3 text-sm font-black text-ink transition hover:bg-brand-dark"><ClipboardList size={17} /> Nouvelle location</button>
              <button onClick={onNewMouvement} className="flex w-full items-center gap-3 rounded-xl bg-white/10 px-4 py-3 text-sm font-bold transition hover:bg-white/20"><Receipt size={17} /> Entrée / sortie de caisse</button>
              <button onClick={() => onGo("caisse")} className="flex w-full items-center gap-3 rounded-xl bg-white/10 px-4 py-3 text-sm font-bold transition hover:bg-white/20"><FileText size={17} /> Voir le journal de caisse</button>
            </div>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <h3 className="mb-3 flex items-center gap-2 font-bold text-slate-900"><Wrench size={16} className="text-slate-400" /> État du parc</h3>
            <div className="space-y-2.5 text-sm">
              <div className="flex items-center justify-between"><span className="text-slate-500">Disponibles</span><Badge tone="gold">{stats.nbEnginsDisponibles}</Badge></div>
              <div className="flex items-center justify-between"><span className="text-slate-500">En location</span><Badge tone="violet">{stats.nbEnginsEnLocation}</Badge></div>
              <div className="flex items-center justify-between"><span className="text-slate-500">En maintenance</span><Badge tone="rose">{stats.nbEnginsMaintenance}</Badge></div>
            </div>
          </div>
        </div>
      </div>

      <div className="grid gap-5 xl:grid-cols-2">
        {/* Locations en cours */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="mb-3 flex items-center justify-between">
            <h3 className="font-bold text-slate-900">Locations en cours</h3>
            <button onClick={() => onGo("locations")} className="text-xs font-black text-brand-dark hover:underline">Tout voir →</button>
          </div>
          {locationsEnCours.length === 0 ? (
            <p className="py-6 text-center text-sm text-slate-400">Aucune location en cours.</p>
          ) : (
            <div className="space-y-3">
              {locationsEnCours.slice(0, 5).map((l) => (
                <div key={l.id} className="flex items-center gap-3 rounded-xl border border-slate-100 p-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand/15 text-brand-deep"><Truck size={17} /></div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-bold text-slate-800">{enginById.get(l.enginId)?.nom ?? "—"}</p>
                    <p className="truncate text-xs text-slate-400">{clientById.get(l.clientId)?.nom ?? "—"} · {formatDate(l.dateDebut)} → {formatDate(l.dateFin)}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-sm font-black text-slate-800">{formatAr(l.montantTotal)}</p>
                    <p className="text-xs text-amber-600">Reste : {formatAr(l.montantTotal - l.avance)}</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Mouvements récents */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="mb-3 flex items-center justify-between">
            <h3 className="font-bold text-slate-900">Derniers mouvements de caisse</h3>
            <button onClick={() => onGo("caisse")} className="text-xs font-black text-brand-dark hover:underline">Tout voir →</button>
          </div>
          {mouvementsRecents.length === 0 ? (
            <p className="py-6 text-center text-sm text-slate-400">Aucun mouvement enregistré.</p>
          ) : (
            <div className="space-y-1">
              {mouvementsRecents.map((m) => (
                <div key={m.id} className="flex items-center gap-3 rounded-xl px-2 py-2 hover:bg-slate-50">
                  <div className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full ${m.type === "entree" ? "bg-brand/15 text-brand-deep" : "bg-rose-100 text-rose-600"}`}>
                    {m.type === "entree" ? <ArrowUpRight size={16} /> : <ArrowDownRight size={16} />}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold text-slate-700">{m.motif || m.categorie}</p>
                    <p className="text-xs text-slate-400">{formatDate(m.date)} · {m.categorie}</p>
                  </div>
                  <p className={`text-sm font-black ${m.type === "entree" ? "text-brand-deep" : "text-rose-600"}`}>{m.type === "entree" ? "+" : "−"}{formatAr(m.montant)}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}

// ─── Formulaires ────────────────────────────────────────────────────────────
function ClientForm({ initial, onClose, onSave }: { initial: Client | null; onClose: () => void; onSave: (d: unknown) => Promise<void> }) {
  const [nom, setNom] = useState(initial?.nom ?? "");
  const [telephone, setTelephone] = useState(initial?.telephone ?? "");
  const [email, setEmail] = useState(initial?.email ?? "");
  const [adresse, setAdresse] = useState(initial?.adresse ?? "");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!nom.trim()) { setErr("Le nom est requis"); return; }
    setBusy(true);
    try { await onSave({ nom: nom.trim(), telephone, email, adresse }); }
    catch (ex) { setErr(ex instanceof Error ? ex.message : "Erreur"); setBusy(false); }
  }

  return (
    <Modal title={initial ? "Modifier le client" : "Nouveau client"} onClose={onClose}>
      <form onSubmit={submit} className="space-y-4">
        <Field label="Nom complet / Société *"><input autoFocus value={nom} onChange={(e) => setNom(e.target.value)} className={inputCls} placeholder="Ex : Rakoto Jean" /></Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Téléphone"><input value={telephone} onChange={(e) => setTelephone(e.target.value)} className={inputCls} placeholder="034 00 000 00" /></Field>
          <Field label="Email"><input type="email" value={email} onChange={(e) => setEmail(e.target.value)} className={inputCls} placeholder="client@mail.mg" /></Field>
        </div>
        <Field label="Adresse / Ville"><input value={adresse} onChange={(e) => setAdresse(e.target.value)} className={inputCls} placeholder="Antananarivo" /></Field>
        {err && <p className="text-sm font-medium text-rose-600">{err}</p>}
        <div className="flex justify-end gap-2 pt-1">
          <button type="button" onClick={onClose} className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-bold text-slate-600 hover:bg-slate-50">Annuler</button>
          <button disabled={busy} className="rounded-xl bg-brand px-5 py-2.5 text-sm font-black text-ink hover:bg-brand-dark disabled:opacity-50">{busy ? "Enregistrement…" : "Enregistrer"}</button>
        </div>
      </form>
    </Modal>
  );
}

function EnginForm({ initial, onClose, onSave }: { initial: Engin | null; onClose: () => void; onSave: (d: unknown) => Promise<void> }) {
  const [nom, setNom] = useState(initial?.nom ?? "");
  const [type, setType] = useState(initial?.type ?? "Excavatrice");
  const [reference, setReference] = useState(initial?.reference ?? "");
  const [tarif, setTarif] = useState(String(initial?.tarifJournalier ?? ""));
  const [statut, setStatut] = useState(initial?.statut ?? "disponible");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!nom.trim()) { setErr("Le nom de l'engin est requis"); return; }
    setBusy(true);
    try { await onSave({ nom: nom.trim(), type, reference, tarifJournalier: Number(tarif) || 0, statut }); }
    catch (ex) { setErr(ex instanceof Error ? ex.message : "Erreur"); setBusy(false); }
  }

  return (
    <Modal title={initial ? "Modifier l'engin" : "Nouvel engin"} onClose={onClose}>
      <form onSubmit={submit} className="space-y-4">
        <Field label="Nom de l'engin *"><input autoFocus value={nom} onChange={(e) => setNom(e.target.value)} className={inputCls} placeholder="Ex : Excavatrice CAT 320" /></Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Type">
            <select value={type} onChange={(e) => setType(e.target.value)} className={inputCls}>
              {ENGIN_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
            </select>
          </Field>
          <Field label="Référence"><input value={reference} onChange={(e) => setReference(e.target.value)} className={inputCls} placeholder="EXC-001" /></Field>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Tarif journalier (Ar)"><input type="number" min={0} value={tarif} onChange={(e) => setTarif(e.target.value)} className={inputCls} placeholder="450000" /></Field>
          <Field label="Statut">
            <select value={statut} onChange={(e) => setStatut(e.target.value)} className={inputCls}>
              <option value="disponible">Disponible</option>
              <option value="en_location">En location</option>
              <option value="maintenance">Maintenance</option>
            </select>
          </Field>
        </div>
        {err && <p className="text-sm font-medium text-rose-600">{err}</p>}
        <div className="flex justify-end gap-2 pt-1">
          <button type="button" onClick={onClose} className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-bold text-slate-600 hover:bg-slate-50">Annuler</button>
          <button disabled={busy} className="rounded-xl bg-brand px-5 py-2.5 text-sm font-black text-ink hover:bg-brand-dark disabled:opacity-50">{busy ? "Enregistrement…" : "Enregistrer"}</button>
        </div>
      </form>
    </Modal>
  );
}

function LocationForm({ initial, clients, engins, onClose, onSave }: { initial: LocationRow | null; clients: Client[]; engins: Engin[]; onClose: () => void; onSave: (d: unknown) => Promise<void> }) {
  const [clientId, setClientId] = useState(String(initial?.clientId ?? clients[0]?.id ?? ""));
  const [enginId, setEnginId] = useState(String(initial?.enginId ?? engins[0]?.id ?? ""));
  const [dateDebut, setDateDebut] = useState(initial?.dateDebut ?? todayISO());
  const [dateFin, setDateFin] = useState(initial?.dateFin ?? todayISO());
  const [montant, setMontant] = useState(initial ? String(initial.montantTotal) : "");
  const [avance, setAvance] = useState(initial ? String(initial.avance) : "");
  const [statut, setStatut] = useState(initial?.statut ?? "en_cours");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);

  const enginSel = engins.find((e) => e.id === Number(enginId));
  const jours = dateDebut && dateFin ? nbJours(dateDebut, dateFin) : 1;
  const autoMontant = enginSel ? enginSel.tarifJournalier * jours : 0;
  const montantNum = Number(montant) || autoMontant;
  const avanceNum = Number(avance) || 0;

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!clientId || !enginId) { setErr("Choisissez un client et un engin"); return; }
    if (dateFin < dateDebut) { setErr("La date de fin doit être après la date de début"); return; }
    setBusy(true);
    try {
      await onSave({
        clientId: Number(clientId), enginId: Number(enginId), dateDebut, dateFin,
        montantTotal: montantNum, avance: avanceNum, statut,
      });
    } catch (ex) { setErr(ex instanceof Error ? ex.message : "Erreur"); setBusy(false); }
  }

  return (
    <Modal title={initial ? `Modifier la location #${initial.id}` : "Nouvelle location"} onClose={onClose} wide>
      <form onSubmit={submit} className="space-y-4">
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Client *">
            <select value={clientId} onChange={(e) => setClientId(e.target.value)} className={inputCls}>
              {clients.map((c) => <option key={c.id} value={c.id}>{c.nom}</option>)}
            </select>
          </Field>
          <Field label="Engin *">
            <select value={enginId} onChange={(e) => setEnginId(e.target.value)} className={inputCls}>
              {engins.map((e) => <option key={e.id} value={e.id}>{e.nom} — {formatAr(e.tarifJournalier)}/j</option>)}
            </select>
          </Field>
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Date de début"><input type="date" value={dateDebut} onChange={(e) => setDateDebut(e.target.value)} className={inputCls} /></Field>
          <Field label="Date de fin"><input type="date" value={dateFin} onChange={(e) => setDateFin(e.target.value)} className={inputCls} /></Field>
        </div>

        <div className="rounded-2xl bg-slate-50 p-4">
          <p className="text-xs font-bold uppercase tracking-widest text-slate-400">Calcul automatique</p>
          <p className="mt-1 text-sm text-slate-600">
            {jours} jour(s) × {formatAr(enginSel?.tarifJournalier ?? 0)} = <b className="text-ink">{formatAr(autoMontant)}</b>
          </p>
          <div className="mt-3 grid gap-3 sm:grid-cols-3">
            <Field label="Montant total (Ar)"><input type="number" min={0} value={montant} onChange={(e) => setMontant(e.target.value)} className={inputCls} placeholder={String(autoMontant)} /></Field>
            <Field label="Avance (Ar)"><input type="number" min={0} value={avance} onChange={(e) => setAvance(e.target.value)} className={inputCls} placeholder="0" /></Field>
            <div>
              <label className={labelCls}>Reste à payer</label>
              <div className={`rounded-xl px-3.5 py-2.5 text-sm font-black ${montantNum - avanceNum > 0 ? "bg-amber-100 text-amber-700" : "bg-brand/15 text-brand-deep"}`}>{formatAr(montantNum - avanceNum)}</div>
            </div>
          </div>
          <p className="mt-2 text-xs text-slate-400">L&apos;avance sera automatiquement enregistrée comme entrée de caisse (nouvelle location uniquement).</p>
        </div>

        <Field label="Statut">
          <select value={statut} onChange={(e) => setStatut(e.target.value)} className={inputCls}>
            <option value="en_cours">En cours</option>
            <option value="terminee">Terminée</option>
            <option value="annulee">Annulée</option>
          </select>
        </Field>
        {err && <p className="text-sm font-medium text-rose-600">{err}</p>}
        <div className="flex justify-end gap-2 pt-1">
          <button type="button" onClick={onClose} className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-bold text-slate-600 hover:bg-slate-50">Annuler</button>
          <button disabled={busy} className="rounded-xl bg-brand px-5 py-2.5 text-sm font-black text-ink hover:bg-brand-dark disabled:opacity-50">{busy ? "Enregistrement…" : "Enregistrer"}</button>
        </div>
      </form>
    </Modal>
  );
}

function MouvementForm({ onClose, onSave }: { onClose: () => void; onSave: (d: unknown) => Promise<void> }) {
  const [type, setType] = useState<"entree" | "sortie">("entree");
  const [montant, setMontant] = useState("");
  const [motif, setMotif] = useState("");
  const [categorie, setCategorie] = useState("Location");
  const [date, setDate] = useState(todayISO());
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!Number(montant) || Number(montant) <= 0) { setErr("Montant invalide"); return; }
    if (!motif.trim()) { setErr("Le motif est requis"); return; }
    setBusy(true);
    try { await onSave({ type, montant: Number(montant), motif: motif.trim(), categorie, date }); }
    catch (ex) { setErr(ex instanceof Error ? ex.message : "Erreur"); setBusy(false); }
  }

  return (
    <Modal title="Nouveau mouvement de caisse" onClose={onClose}>
      <form onSubmit={submit} className="space-y-4">
        <div className="grid grid-cols-2 gap-2 rounded-2xl bg-slate-100 p-1.5">
          <button type="button" onClick={() => setType("entree")} className={`flex items-center justify-center gap-2 rounded-xl py-2.5 text-sm font-bold transition ${type === "entree" ? "bg-brand text-ink shadow" : "text-slate-500"}`}>
            <ArrowUpRight size={16} /> Entrée
          </button>
          <button type="button" onClick={() => setType("sortie")} className={`flex items-center justify-center gap-2 rounded-xl py-2.5 text-sm font-bold transition ${type === "sortie" ? "bg-rose-600 text-white shadow" : "text-slate-500"}`}>
            <ArrowDownRight size={16} /> Sortie
          </button>
        </div>
        <Field label="Montant (Ar) *"><input autoFocus type="number" min={1} value={montant} onChange={(e) => setMontant(e.target.value)} className={inputCls} placeholder="500000" /></Field>
        <Field label="Motif *"><input value={motif} onChange={(e) => setMotif(e.target.value)} className={inputCls} placeholder={type === "entree" ? "Ex : Règlement location #3" : "Ex : Carburant Excavatrice CAT 320"} /></Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Catégorie">
            <select value={categorie} onChange={(e) => setCategorie(e.target.value)} className={inputCls}>
              {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
          </Field>
          <Field label="Date"><input type="date" value={date} onChange={(e) => setDate(e.target.value)} className={inputCls} /></Field>
        </div>
        {err && <p className="text-sm font-medium text-rose-600">{err}</p>}
        <div className="flex justify-end gap-2 pt-1">
          <button type="button" onClick={onClose} className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-bold text-slate-600 hover:bg-slate-50">Annuler</button>
          <button disabled={busy} className={`rounded-xl px-5 py-2.5 text-sm font-black disabled:opacity-50 ${type === "entree" ? "bg-brand text-ink hover:bg-brand-dark" : "bg-rose-600 text-white hover:bg-rose-700"}`}>
            {busy ? "Enregistrement…" : type === "entree" ? "Enregistrer l'entrée" : "Enregistrer la sortie"}
          </button>
        </div>
      </form>
    </Modal>
  );
}

function PasswordForm({ onClose, onDone }: { onClose: () => void; onDone: () => void }) {
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);

  const regles = [
    { ok: newPassword.length >= 10, label: "Au moins 10 caractères" },
    { ok: /[A-Z]/.test(newPassword), label: "Une majuscule" },
    { ok: /[a-z]/.test(newPassword), label: "Une minuscule" },
    { ok: /[0-9]/.test(newPassword), label: "Un chiffre" },
    { ok: newPassword.length > 0 && newPassword === confirmPassword, label: "Les deux mots de passe correspondent" },
  ];

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setErr("");
    if (newPassword !== confirmPassword) { setErr("Les deux mots de passe ne correspondent pas."); return; }
    setBusy(true);
    try {
      const res = await fetch("/api/auth/password", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ currentPassword, newPassword }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) { setErr(data.error ?? "Modification impossible."); setBusy(false); return; }
      onDone();
    } catch {
      setErr("Serveur injoignable."); setBusy(false);
    }
  }

  return (
    <Modal title="Changer mon mot de passe" onClose={onClose}>
      <form onSubmit={submit} className="space-y-4">
        <Field label="Mot de passe actuel *">
          <input autoFocus type="password" autoComplete="current-password" value={currentPassword} onChange={(e) => setCurrentPassword(e.target.value)} className={inputCls} placeholder="••••••••••" />
        </Field>
        <Field label="Nouveau mot de passe *">
          <input type="password" autoComplete="new-password" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} className={inputCls} placeholder="••••••••••" />
        </Field>
        <Field label="Confirmer le nouveau mot de passe *">
          <input type="password" autoComplete="new-password" value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} className={inputCls} placeholder="••••••••••" />
        </Field>

        <ul className="space-y-1 rounded-xl bg-slate-50 p-3 text-xs">
          {regles.map((r) => (
            <li key={r.label} className={`flex items-center gap-2 font-medium ${r.ok ? "text-brand-deep" : "text-slate-400"}`}>
              <span className={`inline-flex h-4 w-4 items-center justify-center rounded-full text-[9px] font-black ${r.ok ? "bg-brand text-ink" : "bg-slate-200 text-slate-500"}`}>{r.ok ? "✓" : "•"}</span>
              {r.label}
            </li>
          ))}
        </ul>

        <p className="text-xs text-slate-400">Après validation, toutes les autres sessions ouvertes seront déconnectées.</p>
        {err && <p className="text-sm font-medium text-rose-600">{err}</p>}
        <div className="flex justify-end gap-2 pt-1">
          <button type="button" onClick={onClose} className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-bold text-slate-600 hover:bg-slate-50">Annuler</button>
          <button disabled={busy} className="flex items-center gap-2 rounded-xl bg-brand px-5 py-2.5 text-sm font-black text-ink hover:bg-brand-dark disabled:opacity-50">
            {busy && <Loader2 size={15} className="animate-spin" />} {busy ? "Mise à jour…" : "Mettre à jour"}
          </button>
        </div>
      </form>
    </Modal>
  );
}

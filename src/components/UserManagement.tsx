"use client";

import { useCallback, useEffect, useState } from "react";
import {
  UserPlus, Search, RefreshCw, Pencil, ShieldCheck,
  UserCog, KeyRound, Power, X, CheckCircle2,
  AlertTriangle, Clock, Users, Eye, EyeOff
} from "lucide-react";

type UserRole = "admin" | "comptable" | "lecture";

interface ManagedUser {
  id: number;
  username: string;
  nom: string;
  role: UserRole;
  isActive: boolean;
  mustChangePassword: boolean;
  lastLoginAt: string | null;
  createdAt: string;
}

const roleLabels: Record<UserRole, string> = {
  admin: "Administrateur",
  comptable: "Comptable",
  lecture: "Lecture seule",
};

const roleColors: Record<UserRole, string> = {
  admin: "bg-violet-100 text-violet-700",
  comptable: "bg-blue-100 text-blue-700",
  lecture: "bg-slate-100 text-slate-600",
};

const emptyForm = {
  nom: "",
  username: "",
  role: "comptable" as UserRole,
  password: "",
};

export default function UserManagement() {
  const [users, setUsers] = useState<ManagedUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [search, setSearch] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState<ManagedUser | null>(null);
  const [form, setForm] = useState(emptyForm);
  const [showPassword, setShowPassword] = useState(false);
  const [resetTarget, setResetTarget] = useState<ManagedUser | null>(null);
  const [newPassword, setNewPassword] = useState("");

  const loadUsers = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const response = await fetch("/api/admin/users", {
        cache: "no-store",
      });
      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Impossible de charger les utilisateurs.");
      }

      setUsers(data.users || []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erreur de chargement.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadUsers();
  }, [loadUsers]);

  function notify(message: string) {
    setSuccess(message);
    setError("");
    window.setTimeout(() => setSuccess(""), 4000);
  }

  function openCreate() {
    setEditing(null);
    setForm(emptyForm);
    setShowPassword(false);
    setShowForm(true);
    setError("");
    setSuccess("");
  }

  function openEdit(user: ManagedUser) {
    setEditing(user);
    setForm({
      nom: user.nom,
      username: user.username,
      role: user.role,
      password: "",
    });
    setShowForm(true);
    setError("");
    setSuccess("");
  }

  function closeForm() {
    setShowForm(false);
    setEditing(null);
    setForm(emptyForm);
  }

  async function saveUser(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setSaving(true);
    setError("");
    setSuccess("");

    try {
      const url = editing
        ? `/api/admin/users/${editing.id}`
        : "/api/admin/users";

      const body = editing
        ? {
            nom: form.nom,
            username: form.username,
            role: form.role,
          }
        : form;

      const response = await fetch(url, {
        method: editing ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Une erreur est survenue.");
      }

      closeForm();
      await loadUsers();
      notify(editing ? "Utilisateur modifié avec succès." : "Compte créé avec succès.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erreur inattendue.");
    } finally {
      setSaving(false);
    }
  }

  async function toggleStatus(user: ManagedUser) {
    const action = user.isActive ? "désactiver" : "activer";

    if (!window.confirm(`Voulez-vous vraiment ${action} le compte de ${user.nom} ?`)) {
      return;
    }

    setError("");
    setSuccess("");

    try {
      const response = await fetch(`/api/admin/users/${user.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isActive: !user.isActive }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Impossible de modifier le statut.");
      }

      await loadUsers();
      notify(`Compte ${user.isActive ? "désactivé" : "activé"} avec succès.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erreur inattendue.");
    }
  }

  async function resetPassword(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!resetTarget) return;

    setSaving(true);
    setError("");

    try {
      const response = await fetch(
        `/api/admin/users/${resetTarget.id}/reset-password`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ password: newPassword }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Échec de la réinitialisation.");
      }

      setResetTarget(null);
      setNewPassword("");
      await loadUsers();
      notify(data.message || "Mot de passe réinitialisé.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erreur inattendue.");
    } finally {
      setSaving(false);
    }
  }

  const filteredUsers = users.filter((user) =>
    `${user.nom} ${user.username} ${roleLabels[user.role]}`
      .toLowerCase()
      .includes(search.toLowerCase())
  );

  const activeCount = users.filter((user) => user.isActive).length;
  const adminCount = users.filter(
    (user) => user.role === "admin" && user.isActive
  ).length;

  function dateLabel(value: string | null) {
    if (!value) return "Jamais connecté";
    const date = new Date(value);
    return Number.isNaN(date.getTime())
      ? "Date indisponible"
      : date.toLocaleString("fr-FR", {
          dateStyle: "short",
          timeStyle: "short",
        });
  }

  return (
    <section className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <p className="text-sm text-slate-500">
            Administration et contrôle des accès à SGTP-DABAL.
          </p>
        </div>

        <button
          onClick={openCreate}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-ink px-5 py-3 text-sm font-bold text-white shadow-lg transition hover:bg-slate-800"
        >
          <UserPlus size={17} />
          Créer un utilisateur
        </button>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <p className="text-sm font-medium text-slate-500">Total des comptes</p>
            <Users className="text-blue-600" size={21} />
          </div>
          <p className="mt-3 text-3xl font-black text-slate-900">{users.length}</p>
          <p className="mt-1 text-xs text-slate-400">Comptes enregistrés</p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <p className="text-sm font-medium text-slate-500">Comptes actifs</p>
            <CheckCircle2 className="text-emerald-600" size={21} />
          </div>
          <p className="mt-3 text-3xl font-black text-emerald-600">{activeCount}</p>
          <p className="mt-1 text-xs text-slate-400">Accès autorisés</p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <p className="text-sm font-medium text-slate-500">Administrateurs actifs</p>
            <ShieldCheck className="text-violet-600" size={21} />
          </div>
          <p className="mt-3 text-3xl font-black text-violet-600">{adminCount}</p>
          <p className="mt-1 text-xs text-slate-400">Comptes avec accès complet</p>
        </div>
      </div>

      {error && (
        <div className="flex items-start gap-3 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">
          <AlertTriangle size={19} className="shrink-0" />
          <span>{error}</span>
          <button onClick={() => setError("")} className="ml-auto">
            <X size={17} />
          </button>
        </div>
      )}

      {success && (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm font-medium text-emerald-700">
          <CheckCircle2 size={18} />
          {success}
        </div>
      )}

      {showForm && (
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
          <div className="mb-5 flex items-center justify-between">
            <div>
              <h3 className="text-lg font-black text-slate-900">
                {editing ? "Modifier le compte" : "Créer un nouveau compte"}
              </h3>
              <p className="mt-1 text-xs text-slate-500">
                Renseignez les informations de l'utilisateur.
              </p>
            </div>
            <button onClick={closeForm} className="rounded-lg p-2 text-slate-400 hover:bg-slate-100">
              <X size={20} />
            </button>
          </div>

          <form onSubmit={saveUser} className="grid gap-4 sm:grid-cols-2">
            <label className="space-y-1.5 text-sm font-semibold text-slate-700">
              Nom complet
              <input
                required
                minLength={2}
                maxLength={100}
                value={form.nom}
                onChange={(e) => setForm({ ...form, nom: e.target.value })}
                placeholder="Nom et prénom"
                className="w-full rounded-xl border border-slate-200 px-4 py-3 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
              />
            </label>

            <label className="space-y-1.5 text-sm font-semibold text-slate-700">
              Identifiant de connexion
              <input
                required
                minLength={3}
                maxLength={40}
                pattern="[a-zA-Z0-9._-]+"
                value={form.username}
                onChange={(e) => setForm({ ...form, username: e.target.value.toLowerCase() })}
                placeholder="exemple.utilisateur"
                className="w-full rounded-xl border border-slate-200 px-4 py-3 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
              />
              <span className="block text-xs font-normal text-slate-400">
                Lettres minuscules, chiffres, points, tirets et underscores.
              </span>
            </label>

            <label className="space-y-1.5 text-sm font-semibold text-slate-700">
              Rôle et permissions
              <select
                value={form.role}
                onChange={(e) => setForm({ ...form, role: e.target.value as UserRole })}
                className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 outline-none focus:border-blue-500"
              >
                <option value="admin">Administrateur</option>
                <option value="comptable">Comptable</option>
                <option value="lecture">Lecture seule</option>
              </select>
            </label>

            {!editing && (
              <label className="space-y-1.5 text-sm font-semibold text-slate-700">
                Mot de passe provisoire
                <div className="relative">
                  <input
                    required
                    type={showPassword ? "text" : "password"}
                    value={form.password}
                    onChange={(e) => setForm({ ...form, password: e.target.value })}
                    placeholder="Mot de passe initial"
                    className="w-full rounded-xl border border-slate-200 px-4 py-3 pr-12 outline-none focus:border-blue-500"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400"
                  >
                    {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                  </button>
                </div>
                <span className="block text-xs font-normal text-slate-400">
                  L'utilisateur devra le modifier à sa première connexion.
                </span>
              </label>
            )}

            <div className="flex flex-wrap justify-end gap-2 sm:col-span-2">
              <button type="button" onClick={closeForm} className="rounded-xl border border-slate-200 px-5 py-3 text-sm font-bold text-slate-600 hover:bg-slate-50">
                Annuler
              </button>
              <button disabled={saving} type="submit" className="inline-flex items-center gap-2 rounded-xl bg-ink px-5 py-3 text-sm font-bold text-white hover:bg-slate-800 disabled:opacity-50">
                {saving && <RefreshCw size={16} className="animate-spin" />}
                {editing ? "Enregistrer les modifications" : "Créer le compte"}
              </button>
            </div>
          </form>
        </div>
      )}

      {resetTarget && (
        <div className="rounded-2xl border border-amber-200 bg-amber-50 p-5">
          <div className="mb-4 flex items-center justify-between gap-3">
            <div>
              <h3 className="font-black text-slate-900">Réinitialiser le mot de passe</h3>
              <p className="mt-1 text-sm text-slate-600">
                Compte concerné : {resetTarget.nom} ({resetTarget.username})
              </p>
            </div>
            <button onClick={() => { setResetTarget(null); setNewPassword(""); }} className="rounded-lg p-2 text-slate-500 hover:bg-amber-100">
              <X size={19} />
            </button>
          </div>
          <form onSubmit={resetPassword} className="flex flex-col gap-3 sm:flex-row">
            <input
              required
              type="password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="Nouveau mot de passe provisoire"
              className="min-w-0 flex-1 rounded-xl border border-amber-200 bg-white px-4 py-3 outline-none focus:border-amber-500"
            />
            <button disabled={saving} type="submit" className="rounded-xl bg-amber-600 px-5 py-3 text-sm font-bold text-white hover:bg-amber-700 disabled:opacity-50">
              {saving ? "Traitement…" : "Réinitialiser"}
            </button>
          </form>
          <p className="mt-2 text-xs text-amber-800">
            Les sessions existantes seront révoquées et l'utilisateur devra changer ce mot de passe à sa prochaine connexion.
          </p>
        </div>
      )}

      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="flex flex-col gap-3 border-b border-slate-100 p-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h3 className="font-black text-slate-900">Comptes utilisateurs</h3>
            <p className="mt-1 text-xs text-slate-500">{filteredUsers.length} compte(s) affiché(s)</p>
          </div>

          <div className="flex gap-2">
            <div className="relative min-w-0 flex-1 sm:w-64">
              <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Rechercher..."
                className="w-full rounded-xl border border-slate-200 py-2.5 pl-9 pr-3 text-sm outline-none focus:border-blue-500"
              />
            </div>
            <button
              onClick={() => void loadUsers()}
              title="Actualiser"
              className="rounded-xl border border-slate-200 px-3 text-slate-500 hover:bg-slate-50"
            >
              <RefreshCw size={17} className={loading ? "animate-spin" : ""} />
            </button>
          </div>
        </div>

        {loading ? (
          <div className="flex items-center justify-center gap-3 py-16 text-sm text-slate-400">
            <RefreshCw size={20} className="animate-spin" />
            Chargement des utilisateurs...
          </div>
        ) : filteredUsers.length === 0 ? (
          <div className="py-16 text-center">
            <Users size={32} className="mx-auto text-slate-300" />
            <p className="mt-3 font-bold text-slate-600">Aucun utilisateur trouvé</p>
            <p className="mt-1 text-sm text-slate-400">Essayez une autre recherche.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[850px] text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="px-5 py-4">Utilisateur</th>
                  <th className="px-5 py-4">Rôle</th>
                  <th className="px-5 py-4">Statut</th>
                  <th className="px-5 py-4">Dernière connexion</th>
                  <th className="px-5 py-4">Création</th>
                  <th className="px-5 py-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredUsers.map((user) => (
                  <tr key={user.id} className="transition hover:bg-slate-50/70">
                    <td className="px-5 py-4">
                      <div className="flex items-center gap-3">
                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-slate-100 font-black text-slate-600">
                          {user.nom.slice(0, 1).toUpperCase()}
                        </div>
                        <div>
                          <p className="font-bold text-slate-900">{user.nom}</p>
                          <p className="text-xs text-slate-400">@{user.username}</p>
                          {user.mustChangePassword && (
                            <span className="mt-1 inline-block text-[10px] font-semibold text-amber-600">
                              Changement de mot de passe requis
                            </span>
                          )}
                        </div>
                      </div>
                    </td>
                    <td className="px-5 py-4">
                      <span className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-bold ${roleColors[user.role]}`}>
                        <UserCog size={13} />
                        {roleLabels[user.role]}
                      </span>
                    </td>
                    <td className="px-5 py-4">
                      {user.isActive ? (
                        <span className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-600">
                          <span className="h-2 w-2 rounded-full bg-emerald-500" />
                          Actif
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1.5 text-xs font-bold text-rose-600">
                          <span className="h-2 w-2 rounded-full bg-rose-500" />
                          Désactivé
                        </span>
                      )}
                    </td>
                    <td className="px-5 py-4 text-xs text-slate-500">
                      <span className="inline-flex items-center gap-1.5">
                        <Clock size={13} />
                        {dateLabel(user.lastLoginAt)}
                      </span>
                    </td>
                    <td className="px-5 py-4 text-xs text-slate-500">
                      {dateLabel(user.createdAt)}
                    </td>
                    <td className="px-5 py-4">
                      <div className="flex justify-end gap-1.5">
                        <button
                          onClick={() => openEdit(user)}
                          title="Modifier"
                          className="rounded-lg border border-slate-200 p-2 text-slate-500 hover:border-blue-200 hover:bg-blue-50 hover:text-blue-700"
                        >
                          <Pencil size={15} />
                        </button>
                        <button
                          onClick={() => { setResetTarget(user); setNewPassword(""); setError(""); }}
                          title="Réinitialiser le mot de passe"
                          className="rounded-lg border border-slate-200 p-2 text-slate-500 hover:border-amber-200 hover:bg-amber-50 hover:text-amber-700"
                        >
                          <KeyRound size={15} />
                        </button>
                        <button
                          onClick={() => void toggleStatus(user)}
                          title={user.isActive ? "Désactiver" : "Activer"}
                          className={`rounded-lg border p-2 ${user.isActive ? "border-rose-100 text-rose-500 hover:bg-rose-50" : "border-emerald-100 text-emerald-600 hover:bg-emerald-50"}`}
                        >
                          <Power size={15} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <div className="flex items-start gap-3 rounded-xl border border-blue-100 bg-blue-50 p-4 text-xs leading-relaxed text-blue-800">
        <ShieldCheck size={18} className="mt-0.5 shrink-0" />
        <p>
          <strong>Sécurité :</strong> les opérations de gestion des comptes sont protégées côté serveur.
          La désactivation et la réinitialisation d'un mot de passe révoquent les sessions existantes.
          Les nouveaux utilisateurs doivent modifier leur mot de passe à leur première connexion.
        </p>
      </div>
    </section>
  );
}

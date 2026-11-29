
import {
  pgTable,
  serial,
  text,
  integer,
  timestamp,
  date,
  boolean,
} from "drizzle-orm/pg-core";

// ─── Utilisateurs (accès à l'application) ───────────────────────────────────
export const users = pgTable("users", {
  id: serial("id").primaryKey(),
  username: text("username").notNull().unique(),
  nom: text("nom").notNull().default(""),
  passwordHash: text("password_hash").notNull(),
  role: text("role").notNull().default("admin"), // admin | comptable | lecture
  mustChangePassword: boolean("must_change_password").notNull().default(true),

  // Nouveau : activation / désactivation des comptes
  isActive: boolean("is_active").notNull().default(true),

  lastLoginAt: timestamp("last_login_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow(),
});

// ─── Sessions (jetons opaques, empreinte SHA-256 stockée) ───────────────────
export const sessions = pgTable("sessions", {
  id: serial("id").primaryKey(),
  tokenHash: text("token_hash").notNull().unique(),
  userId: integer("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow(),
});

// ─── Clients ────────────────────────────────────────────────────────────────
export const clients = pgTable("clients", {
  id: serial("id").primaryKey(),
  nom: text("nom").notNull(),
  telephone: text("telephone").notNull().default(""),
  email: text("email").notNull().default(""),
  adresse: text("adresse").notNull().default(""),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow(),
});

// ─── Engins (matériel de location) ──────────────────────────────────────────
export const engins = pgTable("engins", {
  id: serial("id").primaryKey(),
  nom: text("nom").notNull(),
  type: text("type").notNull().default("Engin"),
  reference: text("reference").notNull().default(""),
  tarifJournalier: integer("tarif_journalier").notNull().default(0),
  statut: text("statut").notNull().default("disponible"),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow(),
});

// ─── Locations ──────────────────────────────────────────────────────────────
export const locations = pgTable("locations", {
  id: serial("id").primaryKey(),
  clientId: integer("client_id")
    .notNull()
    .references(() => clients.id),
  enginId: integer("engin_id")
    .notNull()
    .references(() => engins.id),
  dateDebut: date("date_debut", { mode: "string" }).notNull(),
  dateFin: date("date_fin", { mode: "string" }).notNull(),
  montantTotal: integer("montant_total").notNull().default(0),
  avance: integer("avance").notNull().default(0),
  statut: text("statut").notNull().default("en_cours"),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow(),
});

// ─── Mouvements de caisse (entrées / sorties) ───────────────────────────────
export const mouvements = pgTable("mouvements", {
  id: serial("id").primaryKey(),
  type: text("type").notNull(),
  montant: integer("montant").notNull(),
  motif: text("motif").notNull().default(""),
  categorie: text("categorie").notNull().default("Divers"),
  date: date("date", { mode: "string" }).notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow(),
});

// ─── Types TypeScript ───────────────────────────────────────────────────────
export type Client = typeof clients.$inferSelect;
export type Engin = typeof engins.$inferSelect;
export type LocationRow = typeof locations.$inferSelect;
export type Mouvement = typeof mouvements.$inferSelect;
export type User = typeof users.$inferSelect;

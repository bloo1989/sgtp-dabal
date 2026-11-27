# 📦 SGTP-DABAL — Guide d'installation & de livraison

Application de gestion de location d'engins & comptabilité.

**Architecture** : Frontend Next.js + API (mêmes serveurs) + base de données **PostgreSQL**.
L'application est « fullstack » : elle a besoin d'un **serveur** (pas un simple hébergement statique).

---

## 📁 Ce que contient le projet à livrer

| Élément | Rôle |
|---|---|
| `src/` | Application (pages, API, base de données) |
| `package.json` | Dépendances et commandes |
| `.env` | **À créer chez le client** : `DATABASE_URL=postgresql://user:motdepasse@hote:5432/sgtp_dabal` |
| `ecosystem.config.js` | Configuration PM2 (démarrage automatique sur serveur) |
| `deploy.sh` | Script d'installation automatique (VPS Ubuntu/Debian) |
| `scripts/backup.sh` | Sauvegarde de la base de données |

> ⚠️ Le fichier `.env` contient l'adresse de la base de données. Il doit être **créé séparément** chez le client avec les bons identifiants (jamais envoyé par e-mail avec des mots de passe partagés).

---

## 🚀 Option 1 — VPS (recommandée) : OVH, DigitalOcean, Hetzner, Infomaniak…

Coût : ~5 à 15 €/mois. La société accède à l'application de partout (bureau, terrain, maison) via `http://adresse-du-serveur:3000` ou une adresse `.mg`.

**Étapes rapides :**

1. Commandez un VPS Ubuntu 22.04/24.04 (2 Go RAM minimum).
2. Copiez le projet sur le serveur :
   ```bash
   # Sur votre poste
   scp -r . utilisateur@adresse-du-vps:/opt/sgtp-dabal
   ```
3. Sur le serveur, modifiez `DB_PASS` dans `deploy.sh` puis exécutez :
   ```bash
   cd /opt/sgtp-dabal
   sudo bash deploy.sh
   ```
   Le script installe tout (Node 20, PostgreSQL, base de données, construction, démarrage automatique).
4. Ouvrez `http://adresse-du-vps:3000`.

**Adresse .mg (optionnel, pour propreté) :**
- Hébergeur : OVH/Infomaniak… + un domaine `.mg` (Omanetel/ONM).
- Pointez le domaine vers l'IP du VPS et utilisez **Caddy** (HTTPS automatique) :
  ```
  # /etc/caddy/Caddyfile
  gestion.sgtp-dabal.mg {
      reverse_proxy localhost:3000
  }
  ```

---

## 💻 Option 2 — Poste de la société (réseau local)

Idéal pour démarrer sans coût : un PC toujours allumé au bureau (4 Go RAM minimum). Les collègues s'y connectent via le réseau local (`http://192.168.x.x:3000`).

### Sur Windows
1. Installer **Node.js LTS** (nodejs.org) et **PostgreSQL** (postgresql.org).
2. Dans pgAdmin (ou `psql`) : créer un utilisateur `sgtp` et une base `sgtp_dabal`.
3. Copier le projet sur le PC (ex : `C:\sgtp-dabal`), ouvrir un terminal :
   ```bash
   cd C:\sgtp-dabal
   npm install
   ```
4. Créer le fichier `.env` dans le dossier :
   ```
   DATABASE_URL=postgresql://sgtp:votreMotDePasse@localhost:5432/sgtp_dabal
   ```
5. Créer les tables puis lancer :
   ```bash
   npx drizzle-kit push
   npm run build
   npm start
   ```
6. Pour le démarrage automatique à chaque allumage du PC : installer **PM2** (`npm install -g pm2`), puis `pm2 start ecosystem.config.js && pm2 save && pm2 startup`.
7. Dans le pare-feu Windows, autoriser le port **3000**.

### Sur Linux
Identique : `sudo apt install nodejs npm postgresql`, puis les mêmes commandes.

> ⚠️ Les données restent sur ce poste → **faire une sauvegarde hebdomadaire** (voir plus bas).

---

## ☁️ Option 3 — Vercel (gratuit) + Neon (base de données gratuite)

1. Mettre le projet sur un dépôt **GitHub**.
2. Sur [neon.tech](https://neon.tech) : créer une base gratuite → copier l'URL de connexion (elle ressemble à `postgresql://...neon.tech/...`).
3. Sur [vercel.com](https://vercel.com) : *Import Project* → choisir le dépôt GitHub.
4. Dans Vercel → *Environment Variables* : ajouter `DATABASE_URL` (la valeur Neon).
5. Depuis votre propre terminal (une seule fois) :
   ```bash
   DATABASE_URL="url-neon-copiee" npx drizzle-kit push
   ```
6. Vercel publie l'application : `https://votre-projet.vercel.app`.

---

## ❌ Pourquoi pas Netlify ?

Netlify est un hébergement **statique**. Cette application contient des **API** (création de clients, locations, caisse…) et une **base de données** qui exigent un serveur permanent. C'est pourquoi Netlify ne convient pas — privilégier l'une des 3 options ci-dessus.

---

## 💾 Sauvegarde de la base de données

```bash
# Sauvegarde (à programmer chaque semaine, ou chaque soir)
bash scripts/backup.sh

# Restaurer une sauvegarde
psql postgresql://user:motdepasse@hote:5432/sgtp_dabal -f sgtp-dabal-2026-11-30.sql
```

Programmer la sauvegarde automatique (Linux/VPS) :
```bash
crontab -e
# Ajouter (sauvegarde chaque soir à 22h) :
0 22 * * * /opt/sgtp-dabal/scripts/backup.sh
```

---

## 🤝 Checklist de livraison au client (SGTP-DABAL)

- [ ] Code envoyé (dossier zip par WeTransfer/Mail ou dépôt Git privé)
- [ ] `.env` créé **sur place** avec la base de données du client
- [ ] `npx drizzle-kit push` + `npm run build` + démarrage vérifié
- [ ] Suppression des données de démonstration si souhaité (ou laissées pour la formation)
- [ ] **Formation 1 journée** : créer un client, un engin, une location, enregistrer une entrée/sortie de caisse, lire le tableau de bord
- [ ] Procédure de sauvegarde expliquée
- [ ] Coordonnées de support transmises (contact : Yannick Bloo — Ingénieur concepteur — 075 72 220 27)

---

# 🔐 Sécurité (OBLIGATOIRE avant mise en ligne)

## Ce qui est protégé

| Élément | Protection |
|---|---|
| Pages de l'application | Redirection automatique vers `/login` sans session |
| **Toutes les API** (clients, engins, locations, mouvements, stats) | `401 Unauthenticated` sans session valide |
| Données financières (caisse, montants, locations) | Réservées aux rôles `admin` / `comptable` (le rôle `lecture` est refusé) |
| Suppression d'une écriture de caisse | **Administrateur uniquement** |
| Export / sauvegarde JSON | **Administrateur uniquement** |
| Mots de passe | Hachés en **scrypt** avec sel aléatoire (jamais stockés en clair) |
| Jetons de session | Aléatoires 256 bits, stockés uniquement **hachés (SHA-256)** en base |
| Cookie de session | `HttpOnly` + `SameSite=Lax` + `Secure` en HTTPS, expiration 7 jours |
| Tentatives de connexion | Blocage après 8 échecs / 10 min (15 min de blocage) |
| Messages d'erreur de connexion | Identiques → impossible de deviner quels comptes existent |

## Première connexion

1. Au **premier démarrage**, un compte administrateur est créé :
   - Identifiant : `admin`
   - Mot de passe provisoire : `SgtpDabal2026!`
   - *(ou les valeurs de `ADMIN_USERNAME` / `ADMIN_INITIAL_PASSWORD` du fichier `.env`)*
2. Connectez-vous, puis **changez immédiatement le mot de passe** (icône 🔑 en haut à droite).
   - Minimum 10 caractères, avec majuscule, minuscule et chiffre.
   - L'application affiche un bandeau rouge/or tant que le mot de passe par défaut est actif.
3. Après changement, **toutes les autres sessions sont déconnectées** automatiquement.

> 💡 Pour imposer un mot de passe dès l'installation, définissez `ADMIN_INITIAL_PASSWORD` dans `.env`
> **avant** le premier lancement.

## Vérifications rapides après déploiement

```bash
# Doit renvoyer 401 (non authentifié), pas les données
curl -i http://localhost:3000/api/clients
curl -i http://localhost:3000/api/stats
curl -i http://localhost:3000/api/admin/export

# Doit renvoyer 307/302 vers /login
curl -i http://localhost:3000/

# Doit répondre {"ok":true} (supervision uniquement)
curl http://localhost:3000/api/health
```

## Bonnes pratiques d'exploitation

- Placez l'application derrière **HTTPS** (Caddy, Nginx + certbot) : le cookie devient `Secure`.
- Un compte **par utilisateur** (ne pas partager `admin`). Rôles disponibles : `admin`, `comptable`, `lecture`.
- Déconnexion systématique sur les postes partagés (bouton en haut à droite).
- Sauvegardez la base **et** conservez une copie hors du serveur (clé USB chiffrée, autre machine).
- Mettez à jour Node.js et PostgreSQL (correctifs de sécurité).

---

# 💾 Sauvegarde automatique de PostgreSQL

## Installation en une commande (VPS / serveur Linux)

```bash
sudo bash scripts/install-backup.sh
```

Cela programme une sauvegarde **chaque soir à 22h00** avec :
- dump complet `pg_dump` (propriétaires et privilèges exclus),
- **vérification** que le fichier contient bien les tables (sinon alerte et abandon),
- compression **gzip**,
- conservation des **30 dernières** sauvegardes,
- journal dans `backups/backup.log`.

Changer l'heure : `sudo BACKUP_HEURE=23 bash scripts/install-backup.sh`

## Sauvegarde manuelle

```bash
bash scripts/backup.sh
# → backups/sgtp-dabal-2026-11-30_22h00.sql.gz
```

## Restauration

```bash
gunzip -c backups/sgtp-dabal-2026-11-30_22h00.sql.gz > /tmp/restore.sql
psql "postgresql://user:motdepasse@localhost:5432/sgtp_dabal" -f /tmp/restore.sql
```

## Sauvegarde applicative (sans accès serveur)

Depuis l'application : onglet **Caisse → bouton « Sauvegarde »** (administrateur connecté).
Un fichier `sgtp-dabal-sauvegarde-AAAA-MM-JJ.json` est téléchargé avec clients, engins, locations et caisse.

## Sur Windows (poste du bureau)

1. Créer une tâche planifiée **Planificateur de tâches** :
   - Déclencheur : tous les jours à 22h00
   - Action : `C:\Program Files\Git\bin\bash.exe` avec argument `-lc "/c/sgtp-dabal/scripts/backup.sh"`
2. Ou plus simple : un fichier `sauvegarde.bat` contenant
   ```bat
   cd C:\sgtp-dabal
   "C:\Program Files\PostgreSQL\16\bin\pg_dump.exe" -U sgtp -d sgtp_dabal -f backups\sgtp-%date:~-4%-%date:~3,2%-%date:~0,2%.sql
   ```
   puis le planifier chaque soir.

> 🔁 **Règle d'or** : une sauvegarde n'existe vraiment que si elle a été **testée en restauration**
> et si une copie se trouve **hors du serveur**.

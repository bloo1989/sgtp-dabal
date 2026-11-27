#!/usr/bin/env bash
# ═══════════════════════════════════════════════════════════════
#  SGTP-DABAL — Déploiement automatique sur VPS Ubuntu/Debian
#  Usage : sudo bash deploy.sh   (le projet doit être dans /opt/sgtp-dabal)
# ═══════════════════════════════════════════════════════════════
set -euo pipefail

# ⚠️ À MODIFIER AVANT D'EXÉCUTER
DB_NAME="sgtp_dabal"
DB_USER="sgtp"
DB_PASS="ChangezCeMotDePasse123!"
APP_DIR="/opt/sgtp-dabal"

echo "▶ 1/5 — Prérequis système (Node 20 + PostgreSQL)…"
export DEBIAN_FRONTEND=noninteractive
apt-get update -y
curl -fsSL https://deb.nodesource.com/setup_20.x | bash -
apt-get install -y nodejs postgresql

echo "▶ 2/5 — Création de l'utilisateur et de la base de données…"
sudo -u postgres psql -tc "SELECT 1 FROM pg_roles WHERE rolname='${DB_USER}'" | grep -q 1 || \
  sudo -u postgres psql -c "CREATE USER ${DB_USER} WITH PASSWORD '${DB_PASS}'"
sudo -u postgres psql -tc "SELECT 1 FROM pg_database WHERE datname='${DB_NAME}'" | grep -q 1 || \
  sudo -u postgres psql -c "CREATE DATABASE ${DB_NAME} OWNER ${DB_USER}"

echo "▶ 3/5 — Installation des dépendances Node…"
cd "$APP_DIR"
npm install

echo "▶ 4/5 — Configuration (.env) + création des tables + construction…"
cat > .env <<EOF
DATABASE_URL=postgresql://${DB_USER}:${DB_PASS}@localhost:5432/${DB_NAME}
EOF
npx drizzle-kit push
npm run build

echo "▶ 5/5 — Démarrage avec PM2 (redémarrage automatique)…"
npm install -g pm2
mkdir -p logs
pm2 delete sgtp-dabal 2>/dev/null || true
pm2 start ecosystem.config.js
pm2 save
pm2 startup 2>/dev/null || true

IP=$(hostname -I | awk '{print $1}')
echo ""
echo "═══════════════════════════════════════════════"
echo "✅  SGTP-DABAL est en ligne :"
echo "    http://${IP}:3000"
echo "═══════════════════════════════════════════════"
echo "🔐  Rappels :"
echo "    • Changez DB_PASS et mettez à jour .env (redémarrez : pm2 restart sgtp-dabal)"
echo "    • Sauvegarde : bash scripts/backup.sh"
echo "    • Journaux   : pm2 logs sgtp-dabal"

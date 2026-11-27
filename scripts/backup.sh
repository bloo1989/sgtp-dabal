#!/usr/bin/env bash
# ═══════════════════════════════════════════════════════════════
#  SGTP-DABAL — Sauvegarde de la base de données PostgreSQL
#  Usage : bash scripts/backup.sh
#  Lit DATABASE_URL depuis le fichier .env du projet.
#  Produit un fichier compressé, vérifié, conservé 30 jours.
# ═══════════════════════════════════════════════════════════════
set -euo pipefail

cd "$(dirname "$0")/.."
HORODATAGE=$(date +%F_%Hh%M)
DIR="backups"
FICHIER="$DIR/sgtp-dabal-${HORODATAGE}.sql"

if [ ! -f .env ]; then
  echo "❌ Fichier .env introuvable (DATABASE_URL manquant)."
  exit 1
fi

DATABASE_URL=$(grep -E '^DATABASE_URL=' .env | head -1 | cut -d= -f2-)
if [ -z "${DATABASE_URL}" ]; then
  echo "❌ DATABASE_URL vide dans .env"
  exit 1
fi

if ! command -v pg_dump >/dev/null 2>&1; then
  echo "❌ pg_dump introuvable. Installer postgresql-client."
  exit 1
fi

mkdir -p "$DIR/$HORODATAGE"

# 1) Dump logique complet
pg_dump "$DATABASE_URL" --no-owner --no-privileges > "$FICHIER"

# 2) Vérification minimale : le dump doit contenir les tables métier
if ! grep -q "CREATE TABLE" "$FICHIER"; then
  echo "❌ Sauvegarde invalide (aucune table). Abandon."
  rm -f "$FICHIER"
  exit 1
fi

# 3) Compression
gzip -f "$FICHIER"
TAILLE=$(du -h "$FICHIER.gz" | cut -f1)

# 4) Purge : ne conserver que les 30 dernières sauvegardes
ls -1t "$DIR"/sgtp-dabal-*.sql.gz 2>/dev/null | tail -n +31 | xargs -r rm -f

echo "✅ $(date '+%F %T') — Sauvegarde OK : $FICHIER.gz ($TAILLE)"

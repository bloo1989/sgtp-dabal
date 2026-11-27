#!/usr/bin/env bash
# ═══════════════════════════════════════════════════════════════
#  SGTP-DABAL — Installation de la sauvegarde automatique
#  Usage : sudo bash scripts/install-backup.sh
#
#  • Sauvegarde PostgreSQL chaque soir à 22h00
#  • Compression gzip + conservation 30 jours
#  • Journal dans backups/backup.log
# ═══════════════════════════════════════════════════════════════
set -euo pipefail

APP_DIR="$(cd "$(dirname "$0")/.." && pwd)"
BACKUP_SCRIPT="$APP_DIR/scripts/backup.sh"
HEURE="${BACKUP_HEURE:-22}"

chmod +x "$BACKUP_SCRIPT"
mkdir -p "$APP_DIR/backups" "$APP_DIR/logs"

CRON_LINE="0 ${HEURE} * * * cd ${APP_DIR} && bash scripts/backup.sh >> backups/backup.log 2>&1"

# Ajout idempotent au crontab root
TMP=$(mktemp)
crontab -l 2>/dev/null | grep -v "scripts/backup.sh" > "$TMP" || true
echo "$CRON_LINE" >> "$TMP"
crontab "$TMP"
rm -f "$TMP"

echo "✅ Sauvegarde automatique programmée chaque jour à ${HEURE}h00."
echo "   Script   : $BACKUP_SCRIPT"
echo "   Dossier  : $APP_DIR/backups"
echo "   Journal  : $APP_DIR/backups/backup.log"
echo ""
echo "▶ Test immédiat :"
bash "$BACKUP_SCRIPT"

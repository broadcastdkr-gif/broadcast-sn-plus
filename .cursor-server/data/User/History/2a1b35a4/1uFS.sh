#!/bin/bash

# Script de backup automatique pour OvenMediaEngine IPTV
# Usage: ./backup.sh [--full]

set -euo pipefail

# Toujours se placer à la racine du projet (évite les erreurs si lancé depuis ailleurs)
PROJECT_DIR="$(cd "$(dirname "$0")/.." && pwd)"
cd "$PROJECT_DIR"

BACKUP_DIR="./backups"
DATE=$(date +%Y%m%d_%H%M%S)
BACKUP_NAME="iptv-backup-${DATE}"
FULL_BACKUP=false

# Vérifier l'argument --full
if [[ "${1:-}" == "--full" ]]; then
    FULL_BACKUP=true
    BACKUP_NAME="iptv-backup-full-${DATE}"
fi

echo "╔══════════════════════════════════════════════════════════╗"
echo "║   💾 BACKUP OVENMEDIAENGINE IPTV                        ║"
echo "╚══════════════════════════════════════════════════════════╝"
echo ""

# Créer le dossier de backup
mkdir -p "${BACKUP_DIR}/${BACKUP_NAME}"

echo "📦 Création du backup : ${BACKUP_NAME}"
echo ""

# Backup de la configuration
echo "📋 Backup de la configuration..."
mkdir -p "${BACKUP_DIR}/${BACKUP_NAME}/conf"
cp -r ./conf/* "${BACKUP_DIR}/${BACKUP_NAME}/conf/" 2>/dev/null
echo "   ✅ Configuration sauvegardée"

# Backup de Nginx Proxy Manager
if [ "$FULL_BACKUP" = true ]; then
    echo "📋 Backup de Nginx Proxy Manager..."
    mkdir -p "${BACKUP_DIR}/${BACKUP_NAME}/npm"
    cp -r ./npm/data "${BACKUP_DIR}/${BACKUP_NAME}/npm/" 2>/dev/null
    echo "   ✅ NPM sauvegardé"
fi

# Backup des interfaces web
echo "📋 Backup des interfaces web..."
mkdir -p "${BACKUP_DIR}/${BACKUP_NAME}/web"
cp -r ./web/* "${BACKUP_DIR}/${BACKUP_NAME}/web/" 2>/dev/null
echo "   ✅ Interfaces web sauvegardées"

# Backup de docker-compose.yml
echo "📋 Backup de docker-compose.yml..."
cp ./docker-compose.yml "${BACKUP_DIR}/${BACKUP_NAME}/" 2>/dev/null
echo "   ✅ docker-compose.yml sauvegardé"

# Backup des scripts
echo "📋 Backup des scripts..."
mkdir -p "${BACKUP_DIR}/${BACKUP_NAME}/scripts"
cp -r ./scripts/* "${BACKUP_DIR}/${BACKUP_NAME}/scripts/" 2>/dev/null 2>/dev/null || true
echo "   ✅ Scripts sauvegardés"

# Créer une archive
echo ""
echo "📦 Création de l'archive..."
cd "${BACKUP_DIR}"
tar -czf "${BACKUP_NAME}.tar.gz" "${BACKUP_NAME}"
rm -rf "${BACKUP_NAME}"
cd ..

# Afficher la taille
SIZE=$(du -h "${BACKUP_DIR}/${BACKUP_NAME}.tar.gz" | cut -f1)
echo "   ✅ Archive créée : ${BACKUP_NAME}.tar.gz (${SIZE})"

# Nettoyer les anciens backups (garder les 7 derniers)
echo ""
echo "🧹 Nettoyage des anciens backups..."
cd "${BACKUP_DIR}"
ls -t *.tar.gz 2>/dev/null | tail -n +8 | xargs -r rm
BACKUP_COUNT=$(ls -1 *.tar.gz 2>/dev/null | wc -l)
echo "   ✅ ${BACKUP_COUNT} backup(s) conservé(s)"

echo ""
echo "✅ Backup terminé avec succès !"
echo ""
echo "📁 Emplacement : ${BACKUP_DIR}/${BACKUP_NAME}.tar.gz"
echo ""

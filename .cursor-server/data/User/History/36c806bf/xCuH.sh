#!/bin/bash

# Script de rotation des logs
# Usage: ./scripts/rotate-logs.sh

LOG_DIR="./logs"
NGINX_LOG_DIR="./nginx/logs"
MAX_SIZE="100M"  # Taille maximale avant rotation
KEEP_DAYS=7      # Garder les logs de 7 jours

echo "╔══════════════════════════════════════════════════════════╗"
echo "║   🔄 ROTATION DES LOGS                                   ║"
echo "╚══════════════════════════════════════════════════════════╝"
echo ""

# Vérifier que logrotate est installé
if ! command -v logrotate &> /dev/null; then
    echo "⚠️  logrotate n'est pas installé"
    echo "   Installation : sudo apt install logrotate"
    exit 1
fi

# Créer la configuration logrotate
LOGROTATE_CONFIG="/tmp/iptv-logrotate.conf"

cat > "${LOGROTATE_CONFIG}" <<EOF
${LOG_DIR}/*.log {
    daily
    rotate ${KEEP_DAYS}
    compress
    delaycompress
    missingok
    notifempty
    create 0644 ubuntu ubuntu
    size ${MAX_SIZE}
}

${NGINX_LOG_DIR}/*.log {
    daily
    rotate ${KEEP_DAYS}
    compress
    delaycompress
    missingok
    notifempty
    create 0644 root root
    size ${MAX_SIZE}
}
EOF

# Exécuter logrotate
logrotate -f "${LOGROTATE_CONFIG}"

# Nettoyer les anciens logs
find "${LOG_DIR}" -name "*.log.*" -mtime +${KEEP_DAYS} -delete 2>/dev/null

echo "✅ Rotation des logs terminée"
echo "   Logs conservés : ${KEEP_DAYS} jours"
echo "   Taille max : ${MAX_SIZE}"
echo ""

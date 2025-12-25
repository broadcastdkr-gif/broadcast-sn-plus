#!/bin/bash

# Script d'affichage du statut complet du système
# Usage: ./scripts/status.sh

set -euo pipefail

# Toujours se placer à la racine du projet (évite les erreurs si lancé depuis ailleurs)
PROJECT_DIR="$(cd "$(dirname "$0")/.." && pwd)"
cd "$PROJECT_DIR"

echo "╔══════════════════════════════════════════════════════════╗"
echo "║   📊 STATUT DU SYSTÈME IPTV                              ║"
echo "╚══════════════════════════════════════════════════════════╝"
echo ""

# Services Docker
echo "🐳 Services Docker :"
docker compose ps
echo ""

# API Status
echo "🔌 API OvenMediaEngine :"
API_RESPONSE=$(curl -s -u "admin:ome-iptv-2025" http://localhost:8081/v1/stats/current 2>/dev/null)
if echo "$API_RESPONSE" | grep -q '"message":"OK"'; then
    echo "   ✅ API accessible"
    TOTAL_CONN=$(echo "$API_RESPONSE" | grep -o '"totalConnections":[0-9]*' | cut -d: -f2)
    echo "   📊 Connexions totales : ${TOTAL_CONN:-0}"
else
    echo "   ❌ API inaccessible"
fi
echo ""

# Streams Status
echo "📺 Statut des Streams :"
for i in {1..10}; do
    STREAM="stream${i}"
    STREAM_STATS=$(curl -s -u "admin:ome-iptv-2025" "http://localhost:8081/v1/stats/current/vhosts/app/apps/${STREAM}" 2>/dev/null)
    if echo "$STREAM_STATS" | grep -q '"outputStreams":\[' && ! echo "$STREAM_STATS" | grep -q '"outputStreams":\[\]'; then
        echo "   ✅ ${STREAM}: EN DIRECT"
    else
        echo "   ⚪ ${STREAM}: Hors ligne"
    fi
done
echo ""

# Ressources système
echo "💻 Ressources Système :"
echo "   CPU : $(top -bn1 | grep "Cpu(s)" | sed "s/.*, *\([0-9.]*\)%* id.*/\1/" | awk '{print 100 - $1"%"}')"
echo "   RAM : $(free | grep Mem | awk '{printf "%.1f%%", $3/$2 * 100.0}')"
echo "   Disk : $(df -h . | tail -1 | awk '{print $5}')"
echo ""

# Ports ouverts
echo "🔌 Ports ouverts :"
ss -tuln | grep -E ":(80|443|1935|9000|3333|8080|8081|81)" | awk '{print "   ✅ " $5}' | sort -u
echo ""

# Derniers backups
echo "💾 Derniers Backups :"
if [ -d "./backups" ]; then
    ls -lt ./backups/*.tar.gz 2>/dev/null | head -5 | awk '{print "   📦 " $9 " (" $6 " " $7 " " $8 ")"}'
else
    echo "   ⚠️  Aucun backup trouvé"
fi
echo ""

# Logs récents
echo "📋 Logs récents (dernières erreurs) :"
docker compose logs --tail 5 2>&1 | grep -i error | tail -3 || echo "   ✅ Aucune erreur récente"
echo ""

echo "✅ Statut affiché"
echo ""

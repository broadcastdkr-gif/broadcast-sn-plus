#!/bin/bash

# Script de monitoring de santé des streams
# Usage: ./monitor.sh [--alert]

set -euo pipefail

# Toujours se placer à la racine du projet (évite les erreurs si lancé depuis ailleurs)
PROJECT_DIR="$(cd "$(dirname "$0")/.." && pwd)"
cd "$PROJECT_DIR"

ALERT_MODE=false
if [[ "${1:-}" == "--alert" ]]; then
    ALERT_MODE=true
fi

API_URL="http://localhost:8081"
API_USER="admin"
API_PASS="ome-iptv-2025"

echo "╔══════════════════════════════════════════════════════════╗"
echo "║   📊 MONITORING OVENMEDIAENGINE IPTV                     ║"
echo "╚══════════════════════════════════════════════════════════╝"
echo ""

# Vérifier l'API
STATS=$(curl -s -u "${API_USER}:${API_PASS}" "${API_URL}/v1/stats/current" 2>/dev/null)

if [ -z "$STATS" ] || echo "$STATS" | grep -q "error\|Error\|ERROR"; then
    echo "❌ ERREUR : Impossible de se connecter à l'API OvenMediaEngine"
    if [ "$ALERT_MODE" = true ]; then
        echo "🚨 ALERTE : Service OvenMediaEngine inaccessible !"
    fi
    exit 1
fi

# Extraire les statistiques
TOTAL_CONNECTIONS=$(echo "$STATS" | grep -o '"totalConnections":[0-9]*' | cut -d: -f2)
ACTIVE_STREAMS=0
TOTAL_STREAMS=0

# Vérifier chaque stream
for i in {1..10}; do
    STREAM_NAME="stream${i}"
    STREAM_STATS=$(curl -s -u "${API_USER}:${API_PASS}" "${API_URL}/v1/stats/current/vhosts/app/apps/${STREAM_NAME}" 2>/dev/null)
    
    if [ ! -z "$STREAM_STATS" ]; then
        TOTAL_STREAMS=$((TOTAL_STREAMS + 1))
        OUTPUT_STREAMS=$(echo "$STREAM_STATS" | grep -o '"outputStreams":\[.*\]' | grep -o 'outputStreams' | wc -l || echo "0")
        
        if echo "$STREAM_STATS" | grep -q '"outputStreams":\[' && ! echo "$STREAM_STATS" | grep -q '"outputStreams":\[\]'; then
            ACTIVE_STREAMS=$((ACTIVE_STREAMS + 1))
            echo "✅ ${STREAM_NAME}: EN DIRECT"
        else
            echo "⚪ ${STREAM_NAME}: Hors ligne"
        fi
    fi
done

echo ""
echo "📊 Statistiques globales :"
echo "   • Streams actifs : ${ACTIVE_STREAMS}/10"
echo "   • Total connexions : ${TOTAL_CONNECTIONS:-0}"
echo ""

# Vérifier l'espace disque
DISK_USAGE=$(df -h . | tail -1 | awk '{print $5}' | sed 's/%//')
if [ "$DISK_USAGE" -gt 80 ]; then
    echo "⚠️  ALERTE : Espace disque à ${DISK_USAGE}%"
    if [ "$ALERT_MODE" = true ]; then
        echo "🚨 Espace disque critique !"
    fi
fi

# Vérifier la mémoire
MEM_USAGE=$(free | grep Mem | awk '{printf "%.0f", $3/$2 * 100}')
if [ "$MEM_USAGE" -gt 90 ]; then
    echo "⚠️  ALERTE : Mémoire à ${MEM_USAGE}%"
    if [ "$ALERT_MODE" = true ]; then
        echo "🚨 Mémoire critique !"
    fi
fi

echo ""
echo "✅ Monitoring terminé"
echo ""

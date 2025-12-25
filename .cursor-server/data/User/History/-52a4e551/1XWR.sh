#!/bin/bash

# Script de vérification de santé du système
# Peut être utilisé avec cron pour des vérifications automatiques

set -euo pipefail

# Toujours se placer à la racine du projet (évite les erreurs si lancé depuis ailleurs)
PROJECT_DIR="$(cd "$(dirname "$0")/.." && pwd)"
cd "$PROJECT_DIR"

API_URL="http://localhost:8081"
API_USER="admin"
API_PASS="ome-iptv-2025"
LOG_FILE="./logs/health-check.log"
ALERT_EMAIL=""  # Configurez votre email pour les alertes

mkdir -p ./logs

log() {
    echo "[$(date '+%Y-%m-%d %H:%M:%S')] $1" | tee -a "$LOG_FILE"
}

check_service() {
    SERVICE_NAME=$1
    CONTAINER_NAME=$2
    
    # Ne pas utiliser "docker ps | grep -q" avec pipefail: grep -q peut provoquer SIGPIPE (rc=141)
    # et fausser la détection. On interroge l'état via docker inspect (robuste).
    STATUS=$(docker inspect -f '{{.State.Status}}' "$CONTAINER_NAME" 2>/dev/null || echo "missing")
    if [ "$STATUS" = "running" ]; then
        log "✅ $SERVICE_NAME : En ligne"
        return 0
    fi
    log "❌ $SERVICE_NAME : Hors ligne (status=${STATUS})"
    return 1
}

check_api() {
    RESPONSE=$(curl -s -u "${API_USER}:${API_PASS}" "${API_URL}/v1/stats/current" 2>/dev/null)
    
    if echo "$RESPONSE" | grep -q '"message":"OK"'; then
        log "✅ API OvenMediaEngine : Accessible"
        return 0
    else
        log "❌ API OvenMediaEngine : Inaccessible"
        return 1
    fi
}

check_disk() {
    USAGE=$(df -h . | tail -1 | awk '{print $5}' | sed 's/%//')
    
    if [ "$USAGE" -gt 90 ]; then
        log "🚨 ALERTE : Espace disque critique (${USAGE}%)"
        return 1
    elif [ "$USAGE" -gt 80 ]; then
        log "⚠️  AVERTISSEMENT : Espace disque élevé (${USAGE}%)"
        return 0
    else
        log "✅ Espace disque : ${USAGE}%"
        return 0
    fi
}

check_memory() {
    USAGE=$(free | grep Mem | awk '{printf "%.0f", $3/$2 * 100}')
    
    if [ "$USAGE" -gt 95 ]; then
        log "🚨 ALERTE : Mémoire critique (${USAGE}%)"
        return 1
    elif [ "$USAGE" -gt 85 ]; then
        log "⚠️  AVERTISSEMENT : Mémoire élevée (${USAGE}%)"
        return 0
    else
        log "✅ Mémoire : ${USAGE}%"
        return 0
    fi
}

# Exécution des vérifications
log "═══════════════════════════════════════════════════════════"
log "Vérification de santé du système"
log "═══════════════════════════════════════════════════════════"

ERRORS=0

check_service "OvenMediaEngine" "ome-iptv" || ERRORS=$((ERRORS + 1))
check_service "Nginx Web" "nginx-web-iptv" || ERRORS=$((ERRORS + 1))
check_service "Nginx Proxy Manager" "npm-iptv" || ERRORS=$((ERRORS + 1))
check_api || ERRORS=$((ERRORS + 1))
check_disk || ERRORS=$((ERRORS + 1))
check_memory || ERRORS=$((ERRORS + 1))

log "═══════════════════════════════════════════════════════════"
if [ $ERRORS -eq 0 ]; then
    log "✅ Tous les services sont opérationnels"
    exit 0
else
    log "❌ ${ERRORS} problème(s) détecté(s)"
    exit 1
fi

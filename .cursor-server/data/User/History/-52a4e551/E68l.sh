#!/bin/bash

# Script de vérification de santé du système
# Peut être utilisé avec cron pour des vérifications automatiques

API_URL="http://localhost:8081"
API_USER="admin"
API_PASS="ome-iptv-2025"
LOG_FILE="./logs/health-check.log"
ALERT_EMAIL=""  # Configurez votre email pour les alertes
ALERT_TELEGRAM=false  # Activez avec: export TELEGRAM_BOT_TOKEN=xxx TELEGRAM_CHAT_ID=xxx
ALERT_DISCORD=false   # Activez avec: export DISCORD_WEBHOOK_URL=xxx

mkdir -p ./logs

log() {
    echo "[$(date '+%Y-%m-%d %H:%M:%S')] $1" | tee -a "$LOG_FILE"
}

check_service() {
    SERVICE_NAME=$1
    CONTAINER_NAME=$2
    
    if docker ps | grep -q "$CONTAINER_NAME"; then
        log "✅ $SERVICE_NAME : En ligne"
        return 0
    else
        log "❌ $SERVICE_NAME : Hors ligne"
        return 1
    fi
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
    
    # Envoyer des alertes si configuré
    ALERT_MSG="🚨 ALERTE OvenMediaEngine IPTV\n\n${ERRORS} problème(s) détecté(s)\n\nVérifiez les logs : ${LOG_FILE}"
    
    if [ ! -z "$TELEGRAM_BOT_TOKEN" ] && [ ! -z "$TELEGRAM_CHAT_ID" ]; then
        ./scripts/alert-telegram.sh "$ALERT_MSG" 2>/dev/null || true
    fi
    
    if [ ! -z "$DISCORD_WEBHOOK_URL" ]; then
        ./scripts/alert-discord.sh "$ALERT_MSG" 2>/dev/null || true
    fi
    
    exit 1
fi

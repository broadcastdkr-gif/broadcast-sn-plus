#!/bin/bash

# Script d'alerte Telegram pour OvenMediaEngine IPTV
# Configuration requise : TELEGRAM_BOT_TOKEN et TELEGRAM_CHAT_ID

TELEGRAM_BOT_TOKEN="${TELEGRAM_BOT_TOKEN:-}"
TELEGRAM_CHAT_ID="${TELEGRAM_CHAT_ID:-}"

if [ -z "$TELEGRAM_BOT_TOKEN" ] || [ -z "$TELEGRAM_CHAT_ID" ]; then
    echo "⚠️  Configuration Telegram non définie"
    echo "   Définissez TELEGRAM_BOT_TOKEN et TELEGRAM_CHAT_ID"
    exit 1
fi

MESSAGE="$1"
if [ -z "$MESSAGE" ]; then
    MESSAGE="🚨 Alerte OvenMediaEngine IPTV"
fi

curl -s -X POST "https://api.telegram.org/bot${TELEGRAM_BOT_TOKEN}/sendMessage" \
    -d chat_id="${TELEGRAM_CHAT_ID}" \
    -d text="${MESSAGE}" \
    -d parse_mode="HTML" > /dev/null

if [ $? -eq 0 ]; then
    echo "✅ Alerte Telegram envoyée"
else
    echo "❌ Erreur lors de l'envoi de l'alerte"
    exit 1
fi


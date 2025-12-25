#!/bin/bash

# Script de notification Telegram
# Usage: ./scripts/notify-telegram.sh "Message d'alerte"

# Configuration (à remplir)
TELEGRAM_BOT_TOKEN="${TELEGRAM_BOT_TOKEN:-}"
TELEGRAM_CHAT_ID="${TELEGRAM_CHAT_ID:-}"

MESSAGE="$1"

if [ -z "$MESSAGE" ]; then
    echo "Usage: ./scripts/notify-telegram.sh 'Votre message'"
    exit 1
fi

if [ -z "$TELEGRAM_BOT_TOKEN" ] || [ -z "$TELEGRAM_CHAT_ID" ]; then
    echo "⚠️  Configuration Telegram manquante"
    echo "   Définissez TELEGRAM_BOT_TOKEN et TELEGRAM_CHAT_ID"
    echo "   ou créez un fichier .env avec ces variables"
    exit 1
fi

# Envoyer le message
RESPONSE=$(curl -s -X POST "https://api.telegram.org/bot${TELEGRAM_BOT_TOKEN}/sendMessage" \
    -d chat_id="${TELEGRAM_CHAT_ID}" \
    -d text="${MESSAGE}" \
    -d parse_mode="HTML")

if echo "$RESPONSE" | grep -q '"ok":true'; then
    echo "✅ Notification Telegram envoyée"
else
    echo "❌ Erreur lors de l'envoi : $RESPONSE"
    exit 1
fi

#!/bin/bash

# Script d'alerte Discord pour OvenMediaEngine IPTV
# Configuration requise : DISCORD_WEBHOOK_URL

DISCORD_WEBHOOK_URL="${DISCORD_WEBHOOK_URL:-}"

if [ -z "$DISCORD_WEBHOOK_URL" ]; then
    echo "⚠️  Configuration Discord non définie"
    echo "   Définissez DISCORD_WEBHOOK_URL"
    exit 1
fi

MESSAGE="$1"
if [ -z "$MESSAGE" ]; then
    MESSAGE="🚨 Alerte OvenMediaEngine IPTV"
fi

curl -s -H "Content-Type: application/json" \
    -X POST \
    -d "{\"content\": \"${MESSAGE}\"}" \
    "${DISCORD_WEBHOOK_URL}" > /dev/null

if [ $? -eq 0 ]; then
    echo "✅ Alerte Discord envoyée"
else
    echo "❌ Erreur lors de l'envoi de l'alerte"
    exit 1
fi


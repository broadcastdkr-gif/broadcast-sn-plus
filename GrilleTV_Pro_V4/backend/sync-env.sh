#!/bin/bash
# Script de synchronisation frontend/.env -> backend/.env

cd /home/ubuntu/GrilleTV_Pro_V4

# Variables à synchroniser
VARS=("SMTP_HOST" "SMTP_PORT" "SMTP_USER" "SMTP_PASSWORD" "EMAIL_ENABLED" "EMAIL_FROM" "EMAIL_TO" "TELEGRAM_ENABLED" "TELEGRAM_BOT_TOKEN" "TELEGRAM_CHAT_ID" "OFFICIAL_GRID_ID" "ALERT_DAILY_MORNING" "ALERT_DAILY_EVENING" "ALERT_PREP_DIRECT" "ALERT_PREP_COMMERCIAL" "ALERT_PREP_SPECIAL")

for VAR in "${VARS[@]}"; do
    VALUE=$(grep "^${VAR}=" frontend/.env 2>/dev/null | cut -d'=' -f2- | sed 's/^[[:space:]]*//;s/[[:space:]]*$//')
    if [ ! -z "$VALUE" ] && [ "$VALUE" != "..." ]; then
        # Échapper les caractères spéciaux pour sed
        ESCAPED_VALUE=$(printf '%s\n' "$VALUE" | sed 's/[[\.*^$()+?{|]/\\&/g')
        sed -i "s|^${VAR}=.*|${VAR}=${ESCAPED_VALUE}|" backend/.env
    fi
done

# Corriger SMTP_HOST si c'est "..."
if grep -q "^SMTP_HOST=\.\.\." backend/.env; then
    sed -i 's|^SMTP_HOST=\.\.\.|SMTP_HOST=smtp.gmail.com|' backend/.env
fi

echo "✅ Variables synchronisées depuis frontend/.env vers backend/.env"

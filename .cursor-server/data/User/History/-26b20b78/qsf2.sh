#!/bin/bash

# Script de configuration automatique des tâches cron
# Usage: ./scripts/setup-cron.sh

FORCE=false
if [[ "${1:-}" == "--force" ]]; then
    FORCE=true
fi

echo "╔══════════════════════════════════════════════════════════╗"
echo "║   ⏰ CONFIGURATION DES TÂCHES CRON                       ║"
echo "╚══════════════════════════════════════════════════════════╝"
echo ""

CRON_FILE="/tmp/iptv-cron"
PROJECT_DIR="/home/ubuntu/ovenmedia"

# Créer le fichier cron
cat > "${CRON_FILE}" <<EOF
# OvenMediaEngine IPTV - Tâches automatiques
# Généré automatiquement le $(date)

# Backup quotidien à 2h du matin
0 2 * * * cd ${PROJECT_DIR} && ./scripts/backup.sh >> ./logs/backup.log 2>&1

# Health check toutes les 5 minutes
*/5 * * * * cd ${PROJECT_DIR} && ./scripts/health-check.sh >> ./logs/health-check.log 2>&1

# Monitoring des streams toutes les 10 minutes
*/10 * * * * cd ${PROJECT_DIR} && ./scripts/monitor.sh --alert >> ./logs/monitor.log 2>&1

# Watchdog (auto-healing) toutes les minutes
* * * * * cd ${PROJECT_DIR} && ./scripts/watchdog.sh >> ./logs/watchdog.log 2>&1

# Rotation des logs quotidienne à 3h du matin
0 3 * * * cd ${PROJECT_DIR} && ./scripts/rotate-logs.sh >> ./logs/rotate.log 2>&1

# Mise à jour hebdomadaire (dimanche à 4h)
0 4 * * 0 cd ${PROJECT_DIR} && ./scripts/update.sh --backup >> ./logs/update.log 2>&1
EOF

# Sauvegarder l'ancien crontab
crontab -l > /tmp/old-crontab 2>/dev/null || true

# Ajouter les nouvelles tâches
if [ -f /tmp/old-crontab ]; then
    # Vérifier si les tâches existent déjà
    if grep -q "ovenmedia\|iptv" /tmp/old-crontab 2>/dev/null; then
        echo "⚠️  Des tâches cron existent déjà pour ce projet"
        if [ "$FORCE" = true ]; then
            REPLACE="o"
        else
            read -p "Voulez-vous les remplacer ? (o/n) : " REPLACE
        fi
        if [ "$REPLACE" = "o" ] || [ "$REPLACE" = "O" ]; then
            # Supprimer les anciennes tâches
            crontab -l 2>/dev/null | grep -v "ovenmedia\|iptv" | crontab -
            cat "${CRON_FILE}" | crontab -
            echo "   ✅ Anciennes tâches remplacées"
        else
            echo "   ⏭️  Configuration annulée"
            exit 0
        fi
    else
        # Ajouter les nouvelles tâches
        (crontab -l 2>/dev/null; cat "${CRON_FILE}") | crontab -
        echo "   ✅ Nouvelles tâches ajoutées"
    fi
else
    # Créer un nouveau crontab
    cat "${CRON_FILE}" | crontab -
    echo "   ✅ Crontab créé"
fi

# Afficher le crontab actuel
echo ""
echo "📋 Tâches cron configurées :"
crontab -l | grep -E "ovenmedia|backup|health|monitor|rotate|update" || crontab -l
echo ""

echo "✅ Configuration cron terminée !"
echo ""
echo "📝 Tâches configurées :"
echo "   • Backup quotidien : 2h00"
echo "   • Health check : Toutes les 5 minutes"
echo "   • Monitoring : Toutes les 10 minutes"
echo "   • Rotation logs : 3h00"
echo "   • Mise à jour : Dimanche 4h00"
echo ""

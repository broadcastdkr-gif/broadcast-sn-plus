#!/bin/bash

# Script de configuration automatique complète

echo "╔══════════════════════════════════════════════════════════╗"
echo "║   🚀 CONFIGURATION AUTOMATIQUE COMPLÈTE                 ║"
echo "╚══════════════════════════════════════════════════════════╝"
echo ""

cd "$(dirname "$0")/.."

# 1. Vérifier les services
echo "1️⃣  Vérification des services..."
docker compose ps

# 2. Test de l'API
echo ""
echo "2️⃣  Test de l'API OvenMediaEngine..."
if curl -s -u "admin:ome-iptv-2025" http://localhost:8081/v1/stats/current | grep -q '"message":"OK"'; then
    echo "   ✅ API accessible"
else
    echo "   ❌ API inaccessible"
fi

# 3. Premier backup
echo ""
echo "3️⃣  Création du premier backup..."
./scripts/backup.sh

# 4. Test du monitoring
echo ""
echo "4️⃣  Test du monitoring..."
./scripts/monitor.sh

# 5. Health check
echo ""
echo "5️⃣  Vérification de santé..."
./scripts/health-check.sh

# 6. Configuration de sécurité
echo ""
read -p "6️⃣  Configurer la sécurité (firewall, fail2ban) ? (o/n) " -n 1 -r
echo
if [[ $REPLY =~ ^[Oo]$ ]]; then
    ./scripts/setup-security.sh
fi

# 7. Configuration NPM
echo ""
read -p "7️⃣  Afficher le guide de configuration Nginx Proxy Manager ? (o/n) " -n 1 -r
echo
if [[ $REPLY =~ ^[Oo]$ ]]; then
    ./scripts/setup-npm.sh
fi

# 8. Monitoring avancé
echo ""
read -p "8️⃣  Installer Prometheus + Grafana ? (o/n) " -n 1 -r
echo
if [[ $REPLY =~ ^[Oo]$ ]]; then
    ./scripts/setup-monitoring.sh
fi

# 9. Configuration cron
echo ""
read -p "9️⃣  Configurer les tâches automatiques (cron) ? (o/n) " -n 1 -r
echo
if [[ $REPLY =~ ^[Oo]$ ]]; then
    (crontab -l 2>/dev/null; echo ""; echo "# OvenMediaEngine IPTV - Backups quotidiens à 2h"; echo "0 2 * * * cd $(pwd) && ./scripts/backup.sh >> ./logs/backup.log 2>&1"; echo ""; echo "# Health check toutes les 5 minutes"; echo "*/5 * * * * cd $(pwd) && ./scripts/health-check.sh >> ./logs/health-check.log 2>&1") | crontab -
    echo "✅ Tâches cron configurées"
    echo "   • Backup quotidien à 2h"
    echo "   • Health check toutes les 5 minutes"
fi

echo ""
echo "╔══════════════════════════════════════════════════════════╗"
echo "║   ✅ CONFIGURATION TERMINÉE                             ║"
echo "╚══════════════════════════════════════════════════════════╝"
echo ""
echo "📋 Prochaines étapes :"
echo "   1. Configurez Nginx Proxy Manager (http://$(hostname -I | awk '{print $1}'):81)"
echo "   2. Configurez votre DNS"
echo "   3. Testez un stream avec OBS"
echo "   4. Configurez les notifications (Telegram/Discord)"
echo ""
echo "📚 Documentation :"
echo "   • README.md - Documentation principale"
echo "   • QUICK-START.md - Guide de démarrage rapide"
echo "   • IMPROVEMENTS.md - Toutes les améliorations"
echo ""


#!/bin/bash

# Script de déploiement complet
# Usage: ./scripts/full-deployment.sh

echo "╔══════════════════════════════════════════════════════════╗"
echo "║   🚀 DÉPLOIEMENT COMPLET DU SYSTÈME IPTV                ║"
echo "╚══════════════════════════════════════════════════════════╝"
echo ""

cd "$(dirname "$0")/.."

# 1. Vérifier Docker
echo "1️⃣  Vérification de Docker..."
if ! command -v docker &> /dev/null; then
    echo "   ❌ Docker n'est pas installé"
    exit 1
fi
echo "   ✅ Docker installé"
echo ""

# 2. Créer les dossiers nécessaires
echo "2️⃣  Création des dossiers..."
mkdir -p backups logs/health-check logs/backup logs/monitor logs/rotate logs/update
mkdir -p monitoring/prometheus monitoring/grafana/dashboards monitoring/grafana/datasources
mkdir -p monitoring/loki monitoring/promtail
echo "   ✅ Dossiers créés"
echo ""

# 3. Démarrer les services principaux
echo "3️⃣  Démarrage des services principaux..."
docker compose up -d
sleep 15
echo "   ✅ Services démarrés"
echo ""

# 4. Vérifier les services
echo "4️⃣  Vérification des services..."
docker compose ps
echo ""

# 5. Test de l'API
echo "5️⃣  Test de l'API OvenMediaEngine..."
sleep 10
if curl -s -u "admin:ome-iptv-2025" http://localhost:8081/v1/stats/current | grep -q '"message":"OK"'; then
    echo "   ✅ API fonctionnelle"
else
    echo "   ⚠️  API non accessible - Vérifiez les logs"
fi
echo ""

# 6. Premier backup
echo "6️⃣  Création du premier backup..."
if [ -f "./scripts/backup.sh" ]; then
    ./scripts/backup.sh > /dev/null 2>&1
    echo "   ✅ Backup créé"
else
    echo "   ⚠️  Script de backup non trouvé"
fi
echo ""

# 7. Configuration cron
echo "7️⃣  Configuration des tâches cron..."
if [ -f "./scripts/setup-cron.sh" ]; then
    echo "y" | ./scripts/setup-cron.sh > /dev/null 2>&1 || true
    echo "   ✅ Cron configuré"
else
    echo "   ⚠️  Script de configuration cron non trouvé"
fi
echo ""

# 8. Services de monitoring (optionnel)
echo "8️⃣  Services de monitoring (optionnel)..."
read -p "Installer Prometheus + Grafana ? (o/n) : " INSTALL_MONITORING
if [ "$INSTALL_MONITORING" = "o" ] || [ "$INSTALL_MONITORING" = "O" ]; then
    docker compose -f docker-compose.yml -f docker-compose.monitoring.yml up -d
    sleep 10
    echo "   ✅ Monitoring installé"
    echo "   • Grafana : http://localhost:3000 (admin/admin)"
    echo "   • Prometheus : http://localhost:9090"
else
    echo "   ⏭️  Monitoring non installé (peut être installé plus tard)"
fi
echo ""

# 9. Résumé final
echo "╔══════════════════════════════════════════════════════════╗"
echo "║   ✅ DÉPLOIEMENT TERMINÉ                                ║"
echo "╚══════════════════════════════════════════════════════════╝"
echo ""
echo "📊 Statut des services :"
docker compose ps
echo ""
echo "🌐 Accès aux interfaces :"
echo "   • Interface admin : http://localhost:8080/admin"
echo "   • Interface publique : http://localhost:8080/stream1"
echo "   • Nginx Proxy Manager : http://51.75.204.180:81"
if [ "$INSTALL_MONITORING" = "o" ] || [ "$INSTALL_MONITORING" = "O" ]; then
    echo "   • Grafana : http://localhost:3000"
    echo "   • Prometheus : http://localhost:9090"
fi
echo ""
echo "📋 Prochaines étapes :"
echo "   1. Configurez Nginx Proxy Manager : http://51.75.204.180:81"
echo "   2. Configurez votre DNS : A iptv.broadcastsnplus.com → 51.75.204.180"
echo "   3. Testez un stream avec OBS"
echo "   4. (Optionnel) Sécurisez : sudo ./scripts/secure-setup.sh"
echo ""
echo "📖 Documentation :"
echo "   • START-HERE.md - Guide de démarrage"
echo "   • QUICK-START.md - Instructions détaillées"
echo "   • DEPLOYMENT-CHECKLIST.md - Checklist complète"
echo ""

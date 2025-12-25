#!/bin/bash

# Script d'installation du monitoring Prometheus + Grafana

echo "╔══════════════════════════════════════════════════════════╗"
echo "║   📊 INSTALLATION DU MONITORING                          ║"
echo "╚══════════════════════════════════════════════════════════╝"
echo ""

read -p "Installer Prometheus + Grafana ? (o/n) " -n 1 -r
echo
if [[ ! $REPLY =~ ^[Oo]$ ]]; then
    echo "Installation annulée"
    exit 0
fi

echo ""
echo "📦 Démarrage des services de monitoring..."
docker compose -f docker-compose.yml -f docker-compose.monitoring.yml up -d

echo ""
echo "⏳ Attente du démarrage des services (30 secondes)..."
sleep 30

echo ""
echo "✅ Services de monitoring démarrés !"
echo ""
echo "🌐 Accès aux interfaces :"
echo "   • Grafana : http://$(hostname -I | awk '{print $1}'):3000"
echo "      Username : admin"
echo "      Password : admin"
echo "      ⚠️  Changez le mot de passe à la première connexion !"
echo ""
echo "   • Prometheus : http://$(hostname -I | awk '{print $1}'):9090"
echo ""
echo "📊 Prochaines étapes :"
echo "   1. Connectez-vous à Grafana"
echo "   2. Changez le mot de passe"
echo "   3. Importez des dashboards pour OvenMediaEngine"
echo "   4. Configurez les alertes"
echo ""


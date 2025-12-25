#!/bin/bash

# Script de mise à jour du système
# Usage: ./scripts/update.sh [--backup]

BACKUP_BEFORE_UPDATE=false

if [[ "$1" == "--backup" ]]; then
    BACKUP_BEFORE_UPDATE=true
fi

echo "╔══════════════════════════════════════════════════════════╗"
echo "║   🔄 MISE À JOUR DU SYSTÈME IPTV                        ║"
echo "╚══════════════════════════════════════════════════════════╝"
echo ""

cd "$(dirname "$0")/.."

# Backup avant mise à jour
if [ "$BACKUP_BEFORE_UPDATE" = true ]; then
    echo "💾 Création d'un backup avant mise à jour..."
    ./scripts/backup.sh
    echo ""
fi

# Arrêter les services
echo "🛑 Arrêt des services..."
docker compose down
echo ""

# Mettre à jour les images Docker
echo "📦 Mise à jour des images Docker..."
docker compose pull
echo ""

# Mettre à jour le système (optionnel)
read -p "Mettre à jour le système Ubuntu ? (o/n) : " UPDATE_SYSTEM
if [ "$UPDATE_SYSTEM" = "o" ] || [ "$UPDATE_SYSTEM" = "O" ]; then
    sudo apt update
    sudo apt upgrade -y
    echo ""
fi

# Redémarrer les services
echo "🚀 Redémarrage des services..."
docker compose up -d
echo ""

# Attendre le démarrage
echo "⏳ Attente du démarrage (30 secondes)..."
sleep 30

# Vérifier le statut
echo "📊 Vérification du statut..."
docker compose ps

# Test de l'API
echo ""
echo "🧪 Test de l'API..."
if curl -s -u "admin:ome-iptv-2025" http://localhost:8081/v1/stats/current | grep -q '"message":"OK"'; then
    echo "   ✅ API fonctionnelle"
else
    echo "   ⚠️  API non accessible - Vérifiez les logs"
fi

echo ""
echo "✅ Mise à jour terminée !"
echo ""

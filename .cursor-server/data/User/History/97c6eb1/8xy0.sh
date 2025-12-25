#!/bin/bash

set -e

echo "🚀 Déploiement de Sunu Live Platform"
echo "====================================="

cd "$(dirname "$0")/.."

# Check if .env exists
if [ ! -f .env ]; then
  echo "❌ Fichier .env introuvable. Copiez .env.example vers .env et configurez-le."
  exit 1
fi

# Build and start services
echo "🏗️  Construction et démarrage des services..."
docker compose build
docker compose up -d

# Wait for services to be healthy
echo "⏳ Attente du démarrage des services..."
sleep 10

# Check service status
echo "📊 Statut des services:"
docker compose ps

echo ""
echo "✅ Déploiement terminé!"
echo ""
echo "Accédez à l'interface admin: https://sunu-live.broadcastsnplus.com"
echo ""


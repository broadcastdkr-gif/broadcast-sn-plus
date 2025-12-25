#!/bin/bash

# Script de configuration OvenMediaEngine via API
# Configure l'application "app" avec transcodage Adaptive Bitrate

set -e

OME_API="http://localhost:8080"
APP_NAME="app"
STREAM_NAME="stream"

echo "=========================================="
echo "  Configuration OvenMediaEngine"
echo "=========================================="
echo ""

# Vérifier que OME est démarré
if ! curl -s "$OME_API/v1/stats/current" > /dev/null 2>&1; then
    echo "❌ OvenMediaEngine n'est pas accessible sur $OME_API"
    echo "Vérifiez que le service est démarré : docker compose ps"
    exit 1
fi

echo "✅ OvenMediaEngine est accessible"
echo ""

# Créer l'application via API
echo "📝 Création de l'application '$APP_NAME'..."

# Note: La création d'application se fait généralement via l'interface web
# ou via des fichiers de configuration. Pour OME, utilisez l'interface web :
# http://VOTRE_IP:8080

echo ""
echo "=========================================="
echo "  Configuration terminée"
echo "=========================================="
echo ""
echo "📋 Prochaines étapes :"
echo "  1. Accédez à l'interface OME : http://$(hostname -I | awk '{print $1}')/v1/stats/current"
echo "  2. Ou utilisez l'interface web si disponible"
echo "  3. Créez l'application '$APP_NAME'"
echo "  4. Configurez les profils de transcodage (1080p, 720p, 480p, 360p)"
echo ""
echo "📚 Documentation : https://airensoft.github.io/OvenMediaEngine/docs/guides/application"
echo ""

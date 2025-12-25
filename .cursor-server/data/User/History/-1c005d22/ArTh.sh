#!/bin/bash

# Script d'installation OvenMediaEngine
# Créé en 2025

set -e

echo "╔══════════════════════════════════════════════════════════╗"
echo "║   Installation OvenMediaEngine                           ║"
echo "╚══════════════════════════════════════════════════════════╝"
echo ""

# Vérifier que Docker est installé
if ! command -v docker &> /dev/null; then
    echo "❌ Docker n'est pas installé. Installation en cours..."
    curl -fsSL https://get.docker.com -o get-docker.sh
    sudo sh get-docker.sh
    sudo usermod -aG docker $USER
    rm get-docker.sh
    echo "✅ Docker installé. Veuillez vous déconnecter/reconnecter pour appliquer les permissions."
    exit 0
fi

# Vérifier que Docker Compose est installé
if ! command -v docker compose &> /dev/null; then
    echo "❌ Docker Compose n'est pas installé. Installation en cours..."
    sudo apt-get update
    sudo apt-get install -y docker-compose-plugin
    echo "✅ Docker Compose installé."
fi

# Créer les répertoires nécessaires
echo "📁 Création des répertoires..."
mkdir -p conf logs record data
echo "✅ Répertoires créés."

# Vérifier que Server.xml existe
if [ ! -f "conf/Server.xml" ]; then
    echo "⚠️  Le fichier conf/Server.xml n'existe pas."
    echo "   Téléchargement de la configuration par défaut..."
    
    # Télécharger la config par défaut depuis l'image Docker
    docker run --rm airensoft/ovenmediaengine:latest cat /opt/ovenmediaengine/bin/origin_conf/Server.xml > conf/Server.xml.default 2>/dev/null || {
        echo "⚠️  Impossible de télécharger la config par défaut."
        echo "   Le fichier conf/Server.xml doit être créé manuellement."
    }
    
    if [ -f "conf/Server.xml.default" ]; then
        echo "✅ Configuration par défaut téléchargée dans conf/Server.xml.default"
        echo "   Copiez-la vers conf/Server.xml et modifiez-la selon vos besoins."
    fi
else
    echo "✅ Fichier conf/Server.xml trouvé."
fi

# Vérifier que docker-compose.yml existe
if [ ! -f "docker-compose.yml" ]; then
    echo "❌ Le fichier docker-compose.yml n'existe pas."
    exit 1
fi

echo ""
echo "🚀 Démarrage des services..."
docker compose up -d

echo ""
echo "⏳ Attente du démarrage (10 secondes)..."
sleep 10

# Vérifier que le conteneur est démarré
if docker ps | grep -q "ome-live"; then
    echo "✅ OvenMediaEngine est démarré !"
    echo ""
    echo "📊 Statut des conteneurs :"
    docker compose ps
    echo ""
    echo "🌐 Interface web : http://$(hostname -I | awk '{print $1}'):8080"
    echo ""
    echo "📝 Pour voir les logs : docker compose logs -f"
    echo "📝 Pour arrêter : docker compose down"
else
    echo "❌ Erreur lors du démarrage. Vérifiez les logs :"
    echo "   docker compose logs"
    exit 1
fi

echo ""
echo "╔══════════════════════════════════════════════════════════╗"
echo "║   Installation terminée avec succès !                    ║"
echo "╚══════════════════════════════════════════════════════════╝"

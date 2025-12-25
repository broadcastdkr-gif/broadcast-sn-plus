#!/bin/bash

# Script d'installation WebTV Pro
# Architecture: OvenMediaEngine + ErsatzTV + Nginx

set -e

echo "=========================================="
echo "  Installation WebTV Pro"
echo "  OvenMediaEngine + ErsatzTV + Nginx"
echo "=========================================="
echo ""

# Vérifier que Docker est installé
if ! command -v docker &> /dev/null; then
    echo "❌ Docker n'est pas installé."
    echo "Installation de Docker..."
    curl -fsSL https://get.docker.com -o get-docker.sh
    sudo sh get-docker.sh
    sudo usermod -aG docker $USER
    rm get-docker.sh
    echo "✅ Docker installé. Vous devrez vous déconnecter/reconnecter pour que les permissions prennent effet."
fi

# Vérifier que Docker Compose est installé
if ! command -v docker-compose &> /dev/null && ! docker compose version &> /dev/null; then
    echo "❌ Docker Compose n'est pas installé."
    echo "Installation de Docker Compose..."
    sudo curl -L "https://github.com/docker/compose/releases/latest/download/docker-compose-$(uname -s)-$(uname -m)" -o /usr/local/bin/docker-compose
    sudo chmod +x /usr/local/bin/docker-compose
    echo "✅ Docker Compose installé."
fi

# Créer les répertoires nécessaires
echo "📁 Création des répertoires..."
mkdir -p webtv-pro/ome/conf/Origins
mkdir -p webtv-pro/ome/logs
mkdir -p webtv-pro/ome/record
mkdir -p webtv-pro/ome/data
mkdir -p webtv-pro/ersatztv/config
mkdir -p webtv-pro/ersatztv/media
mkdir -p webtv-pro/ersatztv/ffmpeg
mkdir -p webtv-pro/nginx/conf.d
mkdir -p webtv-pro/nginx/html
mkdir -p webtv-pro/nginx/ssl
echo "✅ Répertoires créés."

# Vérifier si .env existe, sinon créer depuis env.example
if [ ! -f webtv-pro/.env ]; then
    if [ -f webtv-pro/env.example ]; then
        cp webtv-pro/env.example webtv-pro/.env
        echo "✅ Fichier .env créé depuis env.example"
        echo "⚠️  N'oubliez pas de modifier webtv-pro/.env avec vos paramètres"
    else
        echo "OME_HOST_IP=" > webtv-pro/.env
        echo "TZ=Europe/Paris" >> webtv-pro/.env
        echo "PUID=1000" >> webtv-pro/.env
        echo "PGID=1000" >> webtv-pro/.env
        echo "✅ Fichier .env créé avec valeurs par défaut"
    fi
fi

# Définir les permissions
echo "🔐 Configuration des permissions..."
sudo chown -R $USER:$USER webtv-pro/
chmod -R 755 webtv-pro/

# Vérifier les ports
echo "🔍 Vérification des ports..."
PORTS=(80 443 1935 3333 3334 8409 9000 9998 10000 10001 10002 10003 10004 10005 10006 10007 10008 10009)
for port in "${PORTS[@]}"; do
    if sudo netstat -tuln | grep -q ":$port "; then
        echo "⚠️  Le port $port est déjà utilisé. Vérifiez votre configuration."
    fi
done

# Démarrer les services
echo ""
echo "🚀 Démarrage des services..."
cd webtv-pro

# Utiliser docker compose (nouvelle syntaxe) ou docker-compose (ancienne)
if docker compose version &> /dev/null; then
    docker compose up -d
else
    docker-compose up -d
fi

echo ""
echo "⏳ Attente du démarrage des services (30 secondes)..."
sleep 30

# Vérifier le statut
echo ""
echo "📊 Statut des services:"
if docker compose version &> /dev/null; then
    docker compose ps
else
    docker-compose ps
fi

echo ""
echo "=========================================="
echo "  ✅ Installation terminée !"
echo "=========================================="
echo ""
echo "📺 Accès aux services:"
echo "  - Lecteur Web: http://$(hostname -I | awk '{print $1}')/player"
echo "  - ErsatzTV: http://$(hostname -I | awk '{print $1}):8409"
echo "  - API OME: http://$(hostname -I | awk '{print $1}):8080/v1/stats/current"
echo ""
echo "📋 Prochaines étapes:"
echo "  1. Configurez ErsatzTV: http://$(hostname -I | awk '{print $1}):8409"
echo "  2. Configurez OBS Studio pour envoyer en SRT vers: srt://$(hostname -I | awk '{print $1}):9998"
echo "  3. Consultez la documentation dans README-WEBTV-PRO.md"
echo ""
echo "🔧 Commandes utiles:"
echo "  - Voir les logs: cd webtv-pro && docker compose logs -f"
echo "  - Redémarrer: cd webtv-pro && docker compose restart"
echo "  - Arrêter: cd webtv-pro && docker compose down"
echo ""

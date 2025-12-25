#!/bin/bash

# Script de déploiement pour le domaine iptv.broadcastsnplus.com
# Configure HTTPS avec Let's Encrypt

set -e

DOMAIN="iptv.broadcastsnplus.com"
EMAIL="${SSL_EMAIL:-admin@broadcastsnplus.com}"  # Modifiez avec votre email ou exportez SSL_EMAIL

echo "=========================================="
echo "  Déploiement WebTV Pro"
echo "  Domaine: $DOMAIN"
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
    echo "✅ Docker installé."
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
mkdir -p /var/www/certbot
echo "✅ Répertoires créés."

# Vérifier si .env existe
if [ ! -f webtv-pro/.env ]; then
    if [ -f webtv-pro/env.example ]; then
        cp webtv-pro/env.example webtv-pro/.env
    else
        echo "OME_HOST_IP=" > webtv-pro/.env
        echo "TZ=Europe/Paris" >> webtv-pro/.env
        echo "PUID=1000" >> webtv-pro/.env
        echo "PGID=1000" >> webtv-pro/.env
    fi
    echo "✅ Fichier .env créé."
fi

# Définir les permissions
echo "🔐 Configuration des permissions..."
sudo chown -R $USER:$USER webtv-pro/
chmod -R 755 webtv-pro/
sudo chown -R $USER:$USER /var/www/certbot

# Vérifier que le DNS pointe vers ce serveur
echo ""
echo "🔍 Vérification DNS..."
SERVER_IP=$(curl -s ifconfig.me || curl -s ipinfo.io/ip)
echo "IP publique du serveur: $SERVER_IP"
echo "⚠️  Assurez-vous que le DNS de $DOMAIN pointe vers cette IP"
echo "   Commande pour vérifier: dig +short $DOMAIN"
read -p "Appuyez sur Entrée pour continuer..."

# Installer Certbot si nécessaire
if ! command -v certbot &> /dev/null; then
    echo "📦 Installation de Certbot..."
    sudo apt update
    sudo apt install -y certbot python3-certbot-nginx
    echo "✅ Certbot installé."
fi

# Démarrer temporairement Nginx pour la validation Let's Encrypt
echo "🚀 Démarrage des services (sans SSL)..."
cd webtv-pro

# Créer une configuration temporaire pour Let's Encrypt
cat > nginx/conf.d/temp-ssl.conf << EOF
server {
    listen 80;
    server_name $DOMAIN;

    location /.well-known/acme-challenge/ {
        root /var/www/certbot;
    }

    location / {
        return 200 "En attente de configuration SSL...";
        add_header Content-Type text/plain;
    }
}
EOF

# Démarrer les services
if docker compose version &> /dev/null; then
    docker compose up -d nginx
else
    docker-compose up -d nginx
fi

echo "⏳ Attente du démarrage de Nginx (10 secondes)..."
sleep 10

# Obtenir le certificat SSL
echo "🔒 Génération du certificat SSL avec Let's Encrypt..."
sudo certbot certonly --webroot \
    -w /var/www/certbot \
    -d $DOMAIN \
    --email $EMAIL \
    --agree-tos \
    --non-interactive \
    --preferred-challenges http

# Copier les certificats dans le répertoire Nginx
echo "📋 Copie des certificats..."
sudo cp /etc/letsencrypt/live/$DOMAIN/fullchain.pem webtv-pro/nginx/ssl/fullchain.pem
sudo cp /etc/letsencrypt/live/$DOMAIN/privkey.pem webtv-pro/nginx/ssl/privkey.pem
sudo cp /etc/letsencrypt/live/$DOMAIN/chain.pem webtv-pro/nginx/ssl/chain.pem
sudo chown -R $USER:$USER webtv-pro/nginx/ssl/

# Supprimer la configuration temporaire
rm -f nginx/conf.d/temp-ssl.conf

# Démarrer tous les services
echo "🚀 Démarrage de tous les services..."
if docker compose version &> /dev/null; then
    docker compose up -d
else
    docker-compose up -d
fi

echo "⏳ Attente du démarrage complet (30 secondes)..."
sleep 30

# Vérifier le statut
echo ""
echo "📊 Statut des services:"
if docker compose version &> /dev/null; then
    docker compose ps
else
    docker-compose ps
fi

# Configurer le renouvellement automatique
echo ""
echo "🔄 Configuration du renouvellement automatique SSL..."
sudo systemctl enable certbot.timer
sudo systemctl start certbot.timer

# Créer un script de renouvellement
sudo tee /etc/letsencrypt/renewal-hooks/deploy/webtv-nginx.sh > /dev/null << 'SCRIPT'
#!/bin/bash
cp /etc/letsencrypt/live/iptv.broadcastsnplus.com/fullchain.pem /home/ubuntu/webtv-pro/nginx/ssl/fullchain.pem
cp /etc/letsencrypt/live/iptv.broadcastsnplus.com/privkey.pem /home/ubuntu/webtv-pro/nginx/ssl/privkey.pem
cp /etc/letsencrypt/live/iptv.broadcastsnplus.com/chain.pem /home/ubuntu/webtv-pro/nginx/ssl/chain.pem
chown -R ubuntu:ubuntu /home/ubuntu/webtv-pro/nginx/ssl/
cd /home/ubuntu/webtv-pro && docker compose restart nginx
SCRIPT

sudo chmod +x /etc/letsencrypt/renewal-hooks/deploy/webtv-nginx.sh

echo ""
echo "=========================================="
echo "  ✅ Déploiement terminé !"
echo "=========================================="
echo ""
echo "🌐 Accès aux services:"
echo "  - Lecteur Web: https://$DOMAIN/player"
echo "  - Streaming HLS: https://$DOMAIN/app/stream/playlist.m3u8"
echo "  - ErsatzTV: http://$(hostname -I | awk '{print $1}'):8409"
echo "  - API OME: https://$DOMAIN/v1/stats/current"
echo ""
echo "📋 Configuration OBS Studio:"
echo "  - Serveur SRT: srt://$DOMAIN:9998"
echo "  - Clé de diffusion: stream"
echo ""
echo "🔧 Commandes utiles:"
echo "  - Voir les logs: cd webtv-pro && docker compose logs -f"
echo "  - Redémarrer: cd webtv-pro && docker compose restart"
echo "  - Vérifier SSL: sudo certbot certificates"
echo ""

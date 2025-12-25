#!/bin/bash

set -e

DOMAIN="sunu-live.broadcastsnplus.com"
EMAIL="admin@broadcastsnplus.com"  # Changez cette adresse email

echo "🔒 Configuration SSL pour $DOMAIN"
echo "=================================="

# Check if running as root
if [ "$EUID" -ne 0 ]; then 
  echo "❌ Veuillez exécuter ce script en tant que root (sudo)"
  exit 1
fi

# Stop nginx if running
if docker ps | grep -q sunu-nginx; then
  echo "⏸️  Arrêt de Nginx..."
  docker stop sunu-nginx || true
fi

# Obtain certificate
echo "📜 Obtention du certificat Let's Encrypt..."
certbot certonly --standalone \
  -d $DOMAIN \
  --email $EMAIL \
  --agree-tos \
  --non-interactive \
  --preferred-challenges http

# Copy certificates to nginx directory
echo "📋 Copie des certificats..."
mkdir -p /home/ubuntu/sunu-live-platform/nginx/ssl
cp /etc/letsencrypt/live/$DOMAIN/fullchain.pem /home/ubuntu/sunu-live-platform/nginx/ssl/
cp /etc/letsencrypt/live/$DOMAIN/privkey.pem /home/ubuntu/sunu-live-platform/nginx/ssl/
chmod 644 /home/ubuntu/sunu-live-platform/nginx/ssl/fullchain.pem
chmod 600 /home/ubuntu/sunu-live-platform/nginx/ssl/privkey.pem

# Setup auto-renewal
echo "🔄 Configuration du renouvellement automatique..."
(crontab -l 2>/dev/null; echo "0 3 * * * certbot renew --quiet --deploy-hook 'docker restart sunu-nginx'") | crontab -

echo ""
echo "✅ SSL configuré avec succès!"
echo ""
echo "Les certificats seront automatiquement renouvelés chaque jour à 3h du matin."
echo "Vous pouvez maintenant démarrer la plateforme avec: docker compose up -d"
echo ""


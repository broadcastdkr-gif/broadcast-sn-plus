#!/bin/bash

set -e

echo "🚀 Installation de Sunu Live Platform"
echo "======================================"

# Check if running as root
if [ "$EUID" -ne 0 ]; then 
  echo "❌ Veuillez exécuter ce script en tant que root (sudo)"
  exit 1
fi

# Update system
echo "📦 Mise à jour du système..."
apt-get update
apt-get upgrade -y

# Install Docker
if ! command -v docker &> /dev/null; then
  echo "🐳 Installation de Docker..."
  curl -fsSL https://get.docker.com -o get-docker.sh
  sh get-docker.sh
  rm get-docker.sh
fi

# Install Docker Compose
if ! command -v docker-compose &> /dev/null; then
  echo "🐳 Installation de Docker Compose..."
  apt-get install -y docker-compose-plugin
fi

# Install required packages
echo "📦 Installation des dépendances..."
apt-get install -y \
  curl \
  wget \
  ufw \
  certbot \
  python3-certbot-nginx

# Configure firewall
echo "🔥 Configuration du pare-feu..."
ufw --force enable
ufw default deny incoming
ufw default allow outgoing
ufw allow 22/tcp    # SSH
ufw allow 80/tcp   # HTTP
ufw allow 443/tcp  # HTTPS
ufw allow 1935/tcp # RTMP
ufw allow 6000/udp # SRT ingest
ufw allow 7000/udp # SRT output

# Create directories
echo "📁 Création des répertoires..."
mkdir -p /home/ubuntu/sunu-live-platform/data/{hls,logs,db}
mkdir -p /home/ubuntu/sunu-live-platform/nginx/ssl
mkdir -p /home/ubuntu/sunu-live-platform/nginx/fallback

# Set permissions
chown -R $SUDO_USER:$SUDO_USER /home/ubuntu/sunu-live-platform

# Create .env file if it doesn't exist
if [ ! -f /home/ubuntu/sunu-live-platform/.env ]; then
  echo "📝 Création du fichier .env..."
  cp /home/ubuntu/sunu-live-platform/.env.example /home/ubuntu/sunu-live-platform/.env
  echo "⚠️  IMPORTANT: Modifiez le fichier .env avec vos paramètres avant de démarrer!"
fi

echo ""
echo "✅ Installation terminée!"
echo ""
echo "Prochaines étapes:"
echo "1. Modifiez le fichier .env avec vos paramètres"
echo "2. Exécutez: cd /home/ubuntu/sunu-live-platform && ./scripts/ssl.sh"
echo "3. Exécutez: docker compose up -d"
echo ""


#!/bin/bash

# Script de configuration de sécurité pour OvenMediaEngine IPTV

echo "╔══════════════════════════════════════════════════════════╗"
echo "║   🔒 CONFIGURATION DE SÉCURITÉ                            ║"
echo "╚══════════════════════════════════════════════════════════╝"
echo ""

# Vérifier si UFW est installé
if ! command -v ufw &> /dev/null; then
    echo "📦 Installation de UFW..."
    sudo apt update
    sudo apt install -y ufw
fi

echo "🔥 Configuration du Firewall (UFW)"
echo ""

# Autoriser les ports essentiels
echo "✅ Autorisation des ports essentiels..."
sudo ufw allow 80/tcp comment 'HTTP'
sudo ufw allow 443/tcp comment 'HTTPS'
sudo ufw allow 1935/tcp comment 'RTMP'
sudo ufw allow 9000/udp comment 'SRT'
sudo ufw allow 3333/tcp comment 'LL-HLS'
sudo ufw allow 10000:10010/udp comment 'WebRTC'
sudo ufw allow 22/tcp comment 'SSH'

# Demander si on veut restreindre le port 81
read -p "Voulez-vous restreindre l'accès au port 81 (Nginx Proxy Manager) à votre IP ? (o/n) " -n 1 -r
echo
if [[ $REPLY =~ ^[Oo]$ ]]; then
    read -p "Entrez votre IP publique : " USER_IP
    if [ ! -z "$USER_IP" ]; then
        sudo ufw allow from "$USER_IP" to any port 81 comment 'NPM Admin'
        echo "✅ Port 81 restreint à ${USER_IP}"
    fi
else
    sudo ufw allow 81/tcp comment 'NPM Admin'
    echo "⚠️  Port 81 ouvert à tous (non recommandé)"
fi

# Activer le firewall
echo ""
read -p "Activer le firewall maintenant ? (o/n) " -n 1 -r
echo
if [[ $REPLY =~ ^[Oo]$ ]]; then
    sudo ufw --force enable
    echo "✅ Firewall activé"
    sudo ufw status
else
    echo "⚠️  Firewall non activé. Activez-le manuellement avec : sudo ufw enable"
fi

echo ""
echo "📋 Configuration Fail2Ban (optionnel)"
read -p "Installer et configurer Fail2Ban ? (o/n) " -n 1 -r
echo
if [[ $REPLY =~ ^[Oo]$ ]]; then
    if ! command -v fail2ban-client &> /dev/null; then
        sudo apt install -y fail2ban
    fi
    
    # Configuration Fail2Ban pour Nginx
    sudo tee /etc/fail2ban/jail.local > /dev/null <<EOF
[DEFAULT]
bantime = 3600
findtime = 600
maxretry = 5

[sshd]
enabled = true

[nginx-limit-req]
enabled = true
filter = nginx-limit-req
logpath = /var/log/nginx/error.log
maxretry = 10
EOF
    
    sudo systemctl enable fail2ban
    sudo systemctl restart fail2ban
    echo "✅ Fail2Ban installé et configuré"
fi

echo ""
echo "✅ Configuration de sécurité terminée !"
echo ""
echo "📝 Recommandations supplémentaires :"
echo "   • Changez le mot de passe API dans conf/Server.xml"
echo "   • Changez le mot de passe Nginx Proxy Manager"
echo "   • Configurez les alertes Telegram/Discord"
echo "   • Activez les backups automatiques"
echo ""


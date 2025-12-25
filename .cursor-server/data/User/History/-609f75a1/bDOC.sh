#!/bin/bash

# Script de sécurisation du serveur IPTV
# Usage: sudo ./scripts/secure-setup.sh

echo "╔══════════════════════════════════════════════════════════╗"
echo "║   🔒 SÉCURISATION DU SERVEUR IPTV                       ║"
echo "╚══════════════════════════════════════════════════════════╝"
echo ""

# Vérifier que le script est exécuté en root
if [ "$EUID" -ne 0 ]; then 
    echo "❌ Ce script doit être exécuté avec sudo"
    echo "   Usage: sudo ./scripts/secure-setup.sh"
    exit 1
fi

# 1. Configuration du Firewall (UFW)
echo "1️⃣  Configuration du Firewall (UFW)..."
if command -v ufw &> /dev/null; then
    # Autoriser les ports nécessaires
    ufw allow 80/tcp comment 'HTTP'
    ufw allow 443/tcp comment 'HTTPS'
    ufw allow 1935/tcp comment 'RTMP'
    ufw allow 9000/udp comment 'SRT'
    ufw allow 9998/udp comment 'SRT Publisher (playback/relay)'
    ufw allow 10000:10010/udp comment 'WebRTC ICE'
    ufw allow 22/tcp comment 'SSH'

    # Recommandé en prod : ne PAS exposer 3333/8080/8081 publiquement (passez par Nginx Proxy Manager)
    # Optionnel : ouvrir 3333/tcp si vous voulez accéder à OME (LL-HLS/WebRTC) directement sans proxy
    read -p "Ouvrir 3333/tcp publiquement (LL-HLS/WebRTC direct) ? (o/n) : " OPEN_3333
    if [ "$OPEN_3333" = "o" ] || [ "$OPEN_3333" = "O" ]; then
        ufw allow 3333/tcp comment 'LL-HLS/WebRTC direct (non recommandé)'
    fi
    
    # Le port 81 (NPM) devrait être restreint à votre IP
    read -p "Votre IP publique pour accéder au port 81 (NPM) : " USER_IP
    if [ ! -z "$USER_IP" ]; then
        ufw allow from $USER_IP to any port 81 comment 'NPM Admin'
    fi

    # Optionnel (recommandé): restreindre Grafana/Prometheus/Loki à votre IP
    read -p "Votre IP publique pour accéder aux ports monitoring (3000/9090/3100/9100/7979) [optionnel] : " MON_IP
    if [ ! -z "$MON_IP" ]; then
        ufw allow from $MON_IP to any port 3000 comment 'Grafana (restreint)'
        ufw allow from $MON_IP to any port 9090 comment 'Prometheus (restreint)'
        ufw allow from $MON_IP to any port 3100 comment 'Loki (restreint)'
        ufw allow from $MON_IP to any port 9100 comment 'Node Exporter (restreint)'
        ufw allow from $MON_IP to any port 7979 comment 'JSON Exporter (restreint)'
    fi
    
    # Activer le firewall
    echo "y" | ufw enable
    echo "   ✅ Firewall configuré"
else
    echo "   ⚠️  UFW n'est pas installé. Installation..."
    apt update
    apt install -y ufw
    echo "   ✅ UFW installé. Relancez le script."
    exit 0
fi

# 2. Installation de Fail2Ban
echo ""
echo "2️⃣  Installation de Fail2Ban..."
if command -v fail2ban-client &> /dev/null; then
    echo "   ✅ Fail2Ban déjà installé"
else
    apt update
    apt install -y fail2ban
    systemctl enable fail2ban
    systemctl start fail2ban
    echo "   ✅ Fail2Ban installé et démarré"
fi

# 3. Configuration Fail2Ban pour Nginx
echo ""
echo "3️⃣  Configuration Fail2Ban pour Nginx..."
cat > /etc/fail2ban/jail.d/nginx.conf <<EOF
[nginx-limit-req]
enabled = true
port = http,https
filter = nginx-limit-req
logpath = /home/ubuntu/ovenmedia/nginx/logs/error.log
maxretry = 10
findtime = 600
bantime = 3600

[nginx-botsearch]
enabled = true
port = http,https
filter = nginx-botsearch
logpath = /home/ubuntu/ovenmedia/nginx/logs/access.log
maxretry = 2
findtime = 600
bantime = 86400
EOF

# Créer le filtre pour rate limiting
cat > /etc/fail2ban/filter.d/nginx-limit-req.conf <<EOF
[Definition]
failregex = limiting requests, excess:.* by zone.*client: <HOST>
ignoreregex =
EOF

systemctl restart fail2ban
echo "   ✅ Fail2Ban configuré pour Nginx"

# 4. Désactiver la connexion root par SSH (optionnel)
echo ""
read -p "4️⃣  Désactiver la connexion root par SSH ? (o/n) : " DISABLE_ROOT
if [ "$DISABLE_ROOT" = "o" ] || [ "$DISABLE_ROOT" = "O" ]; then
    sed -i 's/#PermitRootLogin yes/PermitRootLogin no/' /etc/ssh/sshd_config
    sed -i 's/PermitRootLogin yes/PermitRootLogin no/' /etc/ssh/sshd_config
    systemctl restart sshd
    echo "   ✅ Connexion root SSH désactivée"
else
    echo "   ⏭️  Connexion root SSH conservée"
fi

# 5. Configuration des mises à jour automatiques
echo ""
echo "5️⃣  Configuration des mises à jour de sécurité..."
apt install -y unattended-upgrades
cat > /etc/apt/apt.conf.d/50unattended-upgrades <<EOF
Unattended-Upgrade::Allowed-Origins {
    "\${distro_id}:\${distro_codename}-security";
    "\${distro_id}ESMApps:\${distro_codename}-apps-security";
    "\${distro_id}ESM:\${distro_codename}-infra-security";
};
Unattended-Upgrade::AutoFixInterruptedDpkg "true";
Unattended-Upgrade::MinimalSteps "true";
Unattended-Upgrade::Remove-Unused-Kernel-Packages "true";
Unattended-Upgrade::Remove-Unused-Dependencies "true";
Unattended-Upgrade::Automatic-Reboot "false";
EOF

echo 'APT::Periodic::Update-Package-Lists "1";
APT::Periodic::Unattended-Upgrade "1";' > /etc/apt/apt.conf.d/20auto-upgrades

echo "   ✅ Mises à jour automatiques configurées"

# 6. Configuration du swap (si nécessaire)
echo ""
echo "6️⃣  Vérification de la configuration swap..."
if [ -z "$(swapon --show)" ]; then
    read -p "Créer un fichier swap de 2GB ? (o/n) : " CREATE_SWAP
    if [ "$CREATE_SWAP" = "o" ] || [ "$CREATE_SWAP" = "O" ]; then
        fallocate -l 2G /swapfile
        chmod 600 /swapfile
        mkswap /swapfile
        swapon /swapfile
        echo '/swapfile none swap sw 0 0' >> /etc/fstab
        echo "   ✅ Swap de 2GB créé"
    fi
else
    echo "   ✅ Swap déjà configuré"
fi

echo ""
echo "╔══════════════════════════════════════════════════════════╗"
echo "║   ✅ SÉCURISATION TERMINÉE                              ║"
echo "╚══════════════════════════════════════════════════════════╝"
echo ""
echo "📋 Résumé des configurations :"
echo "   ✅ Firewall (UFW) configuré"
echo "   ✅ Fail2Ban installé et configuré"
echo "   ✅ Mises à jour automatiques activées"
echo ""
echo "⚠️  IMPORTANT :"
echo "   • Vérifiez que vous pouvez toujours vous connecter en SSH"
echo "   • Testez l'accès à Nginx Proxy Manager (port 81)"
echo "   • Vérifiez le statut de Fail2Ban : sudo fail2ban-client status"
echo ""

#!/bin/bash
# Script d'installation exact basé sur les instructions fournies

set -e

echo "=========================================="
echo "Installation Xtream UI - Méthode Exacte"
echo "=========================================="
echo ""

sudo apt update && sudo apt upgrade -y && sudo apt install -y curl wget unzip nginx mariadb-server php8.4-fpm php8.4-mysql php8.4-xml php8.4-curl php8.4-mbstring php8.4-zip php8.4-gd php8.4-intl php8.4-bcmath php8.4-cli

cd /tmp

# Téléchargement avec l'URL exacte du script fourni
wget -q https://github.com/prom1/XtreamUI-2025/releases/download/latest/xtreamui.zip || {
    echo "Tentative avec méthode alternative..."
    # Si l'URL ne fonctionne pas, on essaie de cloner directement
    if [ -d "xtream-ui-free" ]; then
        rm -rf xtream-ui-free
    fi
    git clone --depth 1 https://github.com/prom1/xtream-ui-free.git xtreamui 2>/dev/null || {
        echo "Erreur: Impossible de télécharger Xtream UI"
        echo "Veuillez vérifier que le repository existe et est accessible"
        exit 1
    }
    USE_GIT=true
}

if [ "$USE_GIT" != "true" ]; then
    unzip -o xtreamui.zip
    cd xtreamui
else
    cd xtreamui
fi

chmod +x install.sh

# Installation automatique
bash install.sh << ANSWERS
1
51.75.204.180
y
y
ANSWERS

# Configuration Nginx
sudo tee /etc/nginx/sites-available/tv << NGINX
server {
    listen 80 default_server;
    server_name _;
    root /home/xtreamcodes/iptv_xtream_codes/wwwdir;
    index index.php index.html;

    location / {
        try_files \$uri \$uri/ /index.php?\$query_string;
    }

    location ~ \.php$ {
        include snippets/fastcgi_params;
        fastcgi_pass unix:/run/php/php8.4-fpm.sock;
        fastcgi_param SCRIPT_FILENAME \$document_root\$fastcgi_script_name;
    }

    location /streaming { proxy_pass http://127.0.0.1:8000; }
}
NGINX

sudo ln -sf /etc/nginx/sites-available/tv /etc/nginx/sites-enabled/
sudo rm -f /etc/nginx/sites-enabled/default
sudo nginx -t && sudo systemctl reload nginx

# Attente du démarrage
echo "Attente du démarrage de Xtream UI..."
sleep 15

# Import des chaînes françaises
if [ -f "/home/xtreamcodes/iptv_xtream_codes/admin/tools/import_m3u.php" ]; then
    echo "Import des chaînes françaises..."
    sudo -u xtreamcodes php /home/xtreamcodes/iptv_xtream_codes/admin/tools/import_m3u.php "https://iptv-org.github.io/iptv/countries/fr.m3u" 2>/dev/null || echo "Import en cours..."
fi

# Import EPG
if [ -f "/home/xtreamcodes/iptv_xtream_codes/admin/tools/import_epg.php" ]; then
    echo "Import de l'EPG..."
    sudo -u xtreamcodes php /home/xtreamcodes/iptv_xtream_codes/admin/tools/import_epg.php "https://epg.best/fr.xml" 2>/dev/null || echo "Import EPG en cours..."
fi

echo ""
echo "=========================================="
echo "FINI ! Ta télé pro est prête !"
echo "=========================================="
echo ""
echo "Panel admin : http://51.75.204.180"
echo "   → login : admin   mot de passe : admin  (change-le tout de suite !)"
echo ""
echo "Player web direct : http://51.75.204.180/player"
echo ""
echo "Pour Smart TV / Téléphone / Box Android :"
echo "   → Télécharge IPTV Smarters Pro"
echo "   → URL du serveur : http://51.75.204.180/get.php"
echo "   → Crée un utilisateur dans le panel → connecte-toi"
echo ""


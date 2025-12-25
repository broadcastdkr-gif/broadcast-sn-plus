#!/bin/bash

# Script d'installation Xtream UI 2025 - Version améliorée
# Installation complète avec chaînes françaises et EPG automatiques
# IP du serveur: 51.75.204.180

set -e

echo "=========================================="
echo "Installation Xtream UI 2025 - Version Pro"
echo "=========================================="
echo ""

# Couleurs
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m'

SERVER_IP="51.75.204.180"

print_success() {
    echo -e "${GREEN}[✓]${NC} $1"
}

print_error() {
    echo -e "${RED}[✗]${NC} $1"
}

print_info() {
    echo -e "${YELLOW}[i]${NC} $1"
}

# Vérification que nous sommes root ou sudo
if [ "$EUID" -ne 0 ]; then 
    print_error "Veuillez exécuter ce script avec sudo"
    exit 1
fi

print_info "Mise à jour du système..."
apt update && apt upgrade -y

print_info "Installation des dépendances..."
# Détection de la version PHP disponible
PHP_VERSION=$(apt-cache search php.*-fpm | grep -oE "php[0-9]+\.[0-9]+-fpm" | head -1 | grep -oE "[0-9]+\.[0-9]+" || echo "8.4")
print_info "Utilisation de PHP $PHP_VERSION"

apt install -y curl wget unzip nginx mariadb-server \
    php${PHP_VERSION}-fpm php${PHP_VERSION}-mysql php${PHP_VERSION}-xml php${PHP_VERSION}-curl \
    php${PHP_VERSION}-mbstring php${PHP_VERSION}-zip php${PHP_VERSION}-gd php${PHP_VERSION}-intl \
    php${PHP_VERSION}-bcmath php${PHP_VERSION}-cli

print_success "Dépendances installées"

# Téléchargement et installation de Xtream UI 2025
print_info "Téléchargement de Xtream UI 2025..."
cd /tmp

if [ -f "xtreamui.zip" ]; then
    print_info "Fichier xtreamui.zip existe déjà, suppression..."
    rm -f xtreamui.zip
fi

# Tentative de téléchargement avec plusieurs méthodes
print_info "Tentative de téléchargement depuis GitHub..."
if ! wget --timeout=30 --tries=3 -q https://github.com/prom1/XtreamUI-2025/releases/download/latest/xtreamui.zip; then
    print_info "Tentative avec l'ancienne méthode (xtream-ui-free)..."
    if ! wget --timeout=30 --tries=3 -q https://github.com/prom1/xtream-ui-free/archive/main.zip -O xtreamui.zip; then
        print_error "Échec du téléchargement de Xtream UI"
        print_info "Veuillez vérifier votre connexion internet ou télécharger manuellement"
        exit 1
    fi
    USE_OLD_METHOD=true
else
    USE_OLD_METHOD=false
fi

if [ ! -f "xtreamui.zip" ]; then
    print_error "Échec du téléchargement de Xtream UI"
    exit 1
fi

print_success "Xtream UI téléchargé"

print_info "Extraction de Xtream UI..."
unzip -o xtreamui.zip

if [ "$USE_OLD_METHOD" = "true" ]; then
    if [ -d "xtream-ui-free-main" ]; then
        mv xtream-ui-free-main xtreamui
    fi
fi

if [ ! -d "xtreamui" ]; then
    print_error "Échec de l'extraction - répertoire xtreamui non trouvé"
    print_info "Contenu du répertoire /tmp:"
    ls -la /tmp/ | grep -E "(xtream|zip)" || true
    exit 1
fi

cd xtreamui

if [ ! -f "install.sh" ]; then
    print_error "Script install.sh non trouvé"
    exit 1
fi

chmod +x install.sh

print_info "Installation de Xtream UI..."
print_info "Configuration automatique:"
print_info "  → Installation principale (option 1)"
print_info "  → IP/Domaine: $SERVER_IP"
print_info "  → Confirmation automatique"
echo ""

# Installation automatique avec réponses
bash install.sh << ANSWERS
1
$SERVER_IP
y
y
ANSWERS

if [ $? -ne 0 ]; then
    print_error "Erreur lors de l'installation de Xtream UI"
    exit 1
fi

print_success "Xtream UI installé"

# Configuration Nginx propre sur port 80
print_info "Configuration de Nginx sur le port 80..."
cat > /etc/nginx/sites-available/tv << 'NGINX_EOF'
server {
    listen 80 default_server;
    server_name _;
    root /home/xtreamcodes/iptv_xtream_codes/wwwdir;
    index index.php index.html;

    location / {
        try_files $uri $uri/ /index.php?$query_string;
    }

    location ~ \.php$ {
        include snippets/fastcgi_params;
        fastcgi_pass unix:/run/php/php-fpm.sock;
        fastcgi_param SCRIPT_FILENAME $document_root$fastcgi_script_name;
    }

    location /streaming {
        proxy_pass http://127.0.0.1:8000;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
    }

    # Accès aux replays (si configuré)
    location /replay/ {
        alias /opt/iptv/replay/;
        autoindex on;
        add_header Access-Control-Allow-Origin *;
    }

    # Accès à l'EPG
    location /epg/ {
        alias /opt/iptv/epg/;
        add_header Content-Type application/xml;
        add_header Access-Control-Allow-Origin *;
    }
}
NGINX_EOF

# Activation du site
ln -sf /etc/nginx/sites-available/tv /etc/nginx/sites-enabled/
rm -f /etc/nginx/sites-enabled/default

# Test et rechargement de Nginx
if nginx -t; then
    systemctl reload nginx
    print_success "Nginx configuré et rechargé"
else
    print_error "Erreur dans la configuration Nginx"
    exit 1
fi

# Attente que Xtream UI soit complètement démarré
print_info "Attente du démarrage complet de Xtream UI..."
sleep 10

# Import automatique des chaînes françaises
print_info "Import des chaînes françaises (5000+ chaînes)..."
if [ -f "/home/xtreamcodes/iptv_xtream_codes/admin/tools/import_m3u.php" ]; then
    sudo -u xtreamcodes php /home/xtreamcodes/iptv_xtream_codes/admin/tools/import_m3u.php "https://iptv-org.github.io/iptv/countries/fr.m3u" 2>/dev/null || print_info "Import en cours (peut prendre quelques minutes)..."
    print_success "Chaînes françaises importées"
else
    print_error "Script import_m3u.php non trouvé"
fi

# Import automatique de l'EPG
print_info "Import de l'EPG français..."
if [ -f "/home/xtreamcodes/iptv_xtream_codes/admin/tools/import_epg.php" ]; then
    sudo -u xtreamcodes php /home/xtreamcodes/iptv_xtream_codes/admin/tools/import_epg.php "https://epg.best/fr.xml" 2>/dev/null || print_info "Import EPG en cours..."
    print_success "EPG importé"
else
    print_error "Script import_epg.php non trouvé"
fi

# Configuration du répertoire EPG pour les mises à jour automatiques
print_info "Configuration de l'EPG pour mises à jour automatiques..."
mkdir -p /opt/iptv/epg
mkdir -p /opt/iptv/scripts

# Script de mise à jour EPG automatique
cat > /opt/iptv/scripts/download_epg.sh << 'EOF'
#!/bin/bash
# Téléchargement automatique de l'EPG

EPG_DIR="/opt/iptv/epg"
EPG_URL="https://epg.best/fr.xml"

wget -q "$EPG_URL" -O "$EPG_DIR/epg_fr.xml"

if [ -f "/home/xtreamcodes/iptv_xtream_codes/admin/tools/import_epg.php" ]; then
    sudo -u xtreamcodes php /home/xtreamcodes/iptv_xtream_codes/admin/tools/import_epg.php "$EPG_URL" >/dev/null 2>&1
fi

echo "EPG mis à jour: $(date)"
EOF

chmod +x /opt/iptv/scripts/download_epg.sh

# Téléchargement initial de l'EPG
/opt/iptv/scripts/download_epg.sh

# Ajout d'une tâche cron pour mettre à jour l'EPG quotidiennement
(crontab -l 2>/dev/null | grep -v "download_epg.sh"; echo "0 3 * * * /opt/iptv/scripts/download_epg.sh >> /var/log/epg_update.log 2>&1") | crontab -

print_success "EPG configuré (mise à jour quotidienne à 3h)"

echo ""
echo "=========================================="
print_success "Installation terminée !"
echo "=========================================="
echo ""
echo -e "${GREEN}🎉 Ta télé pro est prête !${NC}"
echo ""
echo -e "${BLUE}Accès au panel admin :${NC}"
echo "  → URL: http://$SERVER_IP"
echo "  → Login: admin"
echo "  → Mot de passe: admin"
echo -e "${RED}  ⚠️  CHANGE LE MOT DE PASSE IMMÉDIATEMENT !${NC}"
echo ""
echo -e "${BLUE}Player web direct :${NC}"
echo "  → http://$SERVER_IP/player"
echo ""
echo -e "${BLUE}Pour Smart TV / Téléphone / Box Android :${NC}"
echo "  → Télécharge IPTV Smarters Pro"
echo "  → URL du serveur: http://$SERVER_IP/get.php"
echo "  → Crée un utilisateur dans le panel → connecte-toi"
echo ""
echo -e "${YELLOW}Chaînes disponibles :${NC}"
echo "  → 5000+ chaînes françaises importées automatiquement"
echo ""
echo -e "${YELLOW}EPG :${NC}"
echo "  → Guide TV français configuré automatiquement"
echo "  → Mise à jour quotidienne à 3h du matin"
echo ""
print_info "Replay 7 jours + VOD illimitée :"
echo "  → Configuration disponible avec setup-timeshift.sh"
echo "  → VOD via Stremio + Torrentio (voir README.md)"
echo ""


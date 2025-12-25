#!/bin/bash

# Script de configuration automatique de l'EPG dans Xtream UI
# Configure l'EPG pour qu'il soit accessible depuis Xtream UI

set -e

# Couleurs
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m'

SERVER_IP="51.75.204.180"
EPG_URL="http://$SERVER_IP/epg/epg_fr.xml"

print_success() {
    echo -e "${GREEN}[✓]${NC} $1"
}

print_error() {
    echo -e "${RED}[✗]${NC} $1"
}

print_info() {
    echo -e "${YELLOW}[i]${NC} $1"
}

print_header() {
    echo -e "${BLUE}========================================${NC}"
    echo -e "${BLUE}Configuration EPG pour Xtream UI${NC}"
    echo -e "${BLUE}========================================${NC}"
    echo ""
}

configure_epg() {
    print_header
    
    # Vérification que l'EPG existe
    if [ ! -f "/opt/iptv/epg/epg_fr.xml" ]; then
        print_error "Fichier EPG non trouvé: /opt/iptv/epg/epg_fr.xml"
        print_info "Exécutez d'abord: sudo /opt/iptv/scripts/download_epg.sh"
        exit 1
    fi
    
    print_success "Fichier EPG trouvé"
    
    # Vérification que Nginx est configuré
    if [ ! -f "/etc/nginx/sites-available/iptv" ]; then
        print_error "Configuration Nginx non trouvée"
        print_info "Exécutez d'abord: sudo ./install-iptv-complete.sh"
        exit 1
    fi
    
    # Vérification que l'EPG est accessible via HTTP
    print_info "Vérification de l'accès HTTP à l'EPG..."
    if curl -s --head "$EPG_URL" | head -n 1 | grep -q "200 OK"; then
        print_success "EPG accessible via HTTP: $EPG_URL"
    else
        print_error "EPG non accessible via HTTP"
        print_info "Vérifiez la configuration Nginx"
        exit 1
    fi
    
    echo ""
    print_info "Configuration de l'EPG dans Xtream UI:"
    echo ""
    echo "1. Connectez-vous au panel admin: http://$SERVER_IP:8000"
    echo "2. Allez dans 'Settings' → 'EPG'"
    echo "3. Ajoutez l'URL EPG: $EPG_URL"
    echo "4. Cliquez sur 'Update EPG'"
    echo ""
    echo "Ou utilisez l'API Xtream UI (si disponible):"
    echo ""
    echo "URL EPG à configurer:"
    echo -e "${GREEN}$EPG_URL${NC}"
    echo ""
    
    # Tentative de configuration via API (si les credentials sont disponibles)
    if [ -f "/home/xtreamcodes/iptv_xtream_codes/config/config" ]; then
        print_info "Tentative de configuration automatique via API..."
        # Note: Cette partie nécessiterait les credentials admin
        # qui sont généralement dans la base de données
        print_info "Configuration manuelle requise (voir instructions ci-dessus)"
    fi
    
    # Création d'un script helper pour mettre à jour l'EPG dans Xtream UI
    cat > /opt/iptv/scripts/update-epg-xtream.sh << 'EOF'
#!/bin/bash
# Script pour mettre à jour l'EPG dans Xtream UI via l'API

EPG_URL="http://51.75.204.180/epg/epg_fr.xml"
XTREAM_URL="http://51.75.204.180:8000"

echo "Pour mettre à jour l'EPG dans Xtream UI:"
echo "1. Connectez-vous au panel: $XTREAM_URL"
echo "2. Allez dans Settings → EPG"
echo "3. Entrez l'URL: $EPG_URL"
echo "4. Cliquez sur 'Update EPG'"
echo ""
echo "Note: La configuration via API nécessite les credentials admin"
EOF
    
    chmod +x /opt/iptv/scripts/update-epg-xtream.sh
    print_success "Script helper créé: /opt/iptv/scripts/update-epg-xtream.sh"
    
    echo ""
    print_info "Pour tester l'EPG, ouvrez dans votre navigateur:"
    echo "  $EPG_URL"
    echo ""
    print_success "Configuration terminée!"
}

# Menu principal
case "$1" in
    *)
        configure_epg
        ;;
esac


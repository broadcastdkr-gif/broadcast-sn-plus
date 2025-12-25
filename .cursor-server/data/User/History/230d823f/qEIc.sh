#!/bin/bash

# Script principal de gestion IPTV
# Gestion unifiée de tous les services IPTV

set -e

# Couleurs
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m'

# Variables
SERVER_IP="51.75.204.180"
INSTALL_DIR="/home/ubuntu/iptv-setup"
IPTV_SCRIPTS="/opt/iptv/scripts"

print_header() {
    echo -e "${BLUE}========================================${NC}"
    echo -e "${BLUE}$1${NC}"
    echo -e "${BLUE}========================================${NC}"
    echo ""
}

print_success() {
    echo -e "${GREEN}[✓]${NC} $1"
}

print_error() {
    echo -e "${RED}[✗]${NC} $1"
}

print_info() {
    echo -e "${YELLOW}[i]${NC} $1"
}

show_status() {
    print_header "Statut des services IPTV"
    
    echo "Xtream UI:"
    if systemctl is-active --quiet xtreamcodes 2>/dev/null; then
        print_success "Xtream UI est actif"
    else
        print_error "Xtream UI n'est pas actif"
        echo "  Vérifiez: systemctl status xtreamcodes"
    fi
    
    echo ""
    echo "Nginx:"
    if systemctl is-active --quiet nginx; then
        print_success "Nginx est actif"
        echo "  Port 80: $(netstat -tlnp 2>/dev/null | grep ':80 ' | wc -l) service(s)"
    else
        print_error "Nginx n'est pas actif"
    fi
    
    echo ""
    echo "MariaDB:"
    if systemctl is-active --quiet mariadb; then
        print_success "MariaDB est actif"
    else
        print_error "MariaDB n'est pas actif"
    fi
    
    echo ""
    echo "Timeshift Monitor:"
    if systemctl is-active --quiet iptv-timeshift 2>/dev/null; then
        print_success "Timeshift Monitor est actif"
    else
        print_info "Timeshift Monitor n'est pas actif (optionnel)"
    fi
    
    echo ""
    echo "Espace disque:"
    df -h /opt/iptv 2>/dev/null || print_info "Répertoire /opt/iptv non trouvé"
    
    echo ""
    echo "Replay/Timeshift:"
    if [ -d "/opt/iptv/replay" ]; then
        echo "  24h: $(find /opt/iptv/replay/24h -type f 2>/dev/null | wc -l) fichiers"
        echo "  48h: $(find /opt/iptv/replay/48h -type f 2>/dev/null | wc -l) fichiers"
        echo "  7j:  $(find /opt/iptv/replay/7j -type f 2>/dev/null | wc -l) fichiers"
    else
        print_info "Répertoire replay non configuré"
    fi
    
    echo ""
    echo "EPG:"
    if [ -f "/opt/iptv/epg/epg_fr.xml" ]; then
        EPG_SIZE=$(du -h /opt/iptv/epg/epg_fr.xml 2>/dev/null | cut -f1)
        EPG_DATE=$(stat -c %y /opt/iptv/epg/epg_fr.xml 2>/dev/null | cut -d' ' -f1)
        print_success "EPG disponible ($EPG_SIZE, mis à jour le $EPG_DATE)"
    else
        print_error "EPG non trouvé"
    fi
    
    echo ""
    echo "Accès:"
    # Vérification si Nginx est configuré sur port 80
    if [ -f "/etc/nginx/sites-enabled/tv" ]; then
        echo "  Panel Admin: http://$SERVER_IP"
        echo "  Player Web:  http://$SERVER_IP/player"
    else
        echo "  Panel Admin: http://$SERVER_IP:8000"
        echo "  Player Web:  http://$SERVER_IP:8000/player"
    fi
    echo "  EPG:         http://$SERVER_IP/epg/epg_fr.xml"
}

restart_services() {
    print_header "Redémarrage des services"
    
    print_info "Redémarrage de Nginx..."
    systemctl restart nginx && print_success "Nginx redémarré" || print_error "Erreur Nginx"
    
    print_info "Redémarrage de MariaDB..."
    systemctl restart mariadb && print_success "MariaDB redémarré" || print_error "Erreur MariaDB"
    
    if systemctl list-unit-files | grep -q xtreamcodes; then
        print_info "Redémarrage de Xtream UI..."
        systemctl restart xtreamcodes 2>/dev/null && print_success "Xtream UI redémarré" || print_info "Xtream UI: redémarrage manuel requis"
    fi
    
    if systemctl list-unit-files | grep -q iptv-timeshift; then
        print_info "Redémarrage de Timeshift Monitor..."
        systemctl restart iptv-timeshift 2>/dev/null && print_success "Timeshift Monitor redémarré" || print_info "Timeshift Monitor non configuré"
    fi
    
    print_success "Redémarrage terminé"
}

update_epg() {
    print_header "Mise à jour de l'EPG"
    
    if [ -f "$IPTV_SCRIPTS/download_epg.sh" ]; then
        $IPTV_SCRIPTS/download_epg.sh
        print_success "EPG mis à jour"
    else
        print_error "Script download_epg.sh non trouvé"
        exit 1
    fi
}

add_stream() {
    print_header "Ajout de flux M3U"
    
    if [ -z "$1" ]; then
        echo "Usage: $0 add-stream <url_m3u> [categorie]"
        exit 1
    fi
    
    if [ -f "./add-m3u-streams.sh" ]; then
        ./add-m3u-streams.sh "$1" "$2"
    else
        print_error "Script add-m3u-streams.sh non trouvé"
        exit 1
    fi
}

setup_timeshift() {
    print_header "Configuration Timeshift"
    
    if [ -f "./setup-timeshift.sh" ]; then
        sudo ./setup-timeshift.sh
    else
        print_error "Script setup-timeshift.sh non trouvé"
        exit 1
    fi
}

show_logs() {
    print_header "Logs des services"
    
    echo "=== Dernières lignes des logs ==="
    echo ""
    
    echo "Nginx (erreurs):"
    tail -n 10 /var/log/nginx/error.log 2>/dev/null || print_info "Log Nginx non disponible"
    echo ""
    
    echo "EPG Update:"
    tail -n 10 /var/log/epg_update.log 2>/dev/null || print_info "Log EPG non disponible"
    echo ""
    
    echo "Timeshift Monitor:"
    tail -n 10 /var/log/timeshift_monitor.log 2>/dev/null || print_info "Log Timeshift non disponible"
    echo ""
    
    if [ -d "/home/xtreamcodes/iptv_xtream_codes/logs" ]; then
        echo "Xtream UI (dernier fichier):"
        ls -t /home/xtreamcodes/iptv_xtream_codes/logs/*.log 2>/dev/null | head -1 | xargs tail -n 10 2>/dev/null || print_info "Log Xtream UI non disponible"
    fi
}

show_help() {
    echo "IPTV Manager - Gestion complète du système IPTV"
    echo ""
    echo "Usage: $0 <commande> [options]"
    echo ""
    echo "Commandes disponibles:"
    echo "  status              Affiche le statut de tous les services"
    echo "  restart             Redémarre tous les services"
    echo "  epg-update          Met à jour l'EPG (Guide TV)"
    echo "  add-stream <url>    Ajoute un flux M3U (utilise add-m3u-streams.sh)"
    echo "  setup-timeshift     Configure le timeshift/replay"
    echo "  logs                Affiche les logs des services"
    echo "  backup              Effectue une sauvegarde (utilise backup-iptv.sh)"
    echo "  restore <file>      Restaure depuis une sauvegarde"
    echo "  monitor             Affiche le monitoring en temps réel"
    echo "  install-2025        Installe Xtream UI 2025 (nouvelle version)"
    echo "  help                Affiche cette aide"
    echo ""
    echo "Exemples:"
    echo "  $0 status"
    echo "  $0 add-stream 'https://example.com/playlist.m3u' 'France'"
    echo "  $0 epg-update"
    echo ""
}

# Menu principal
case "$1" in
    status)
        show_status
        ;;
    restart)
        if [ "$EUID" -ne 0 ]; then 
            print_error "Veuillez exécuter avec sudo pour redémarrer les services"
            exit 1
        fi
        restart_services
        ;;
    epg-update)
        if [ "$EUID" -ne 0 ]; then 
            print_error "Veuillez exécuter avec sudo"
            exit 1
        fi
        update_epg
        ;;
    add-stream)
        add_stream "$2" "$3"
        ;;
    setup-timeshift)
        setup_timeshift
        ;;
    logs)
        show_logs
        ;;
    backup)
        if [ -f "./backup-iptv.sh" ]; then
            ./backup-iptv.sh
        else
            print_error "Script backup-iptv.sh non trouvé"
            exit 1
        fi
        ;;
    restore)
        if [ -z "$2" ]; then
            print_error "Usage: $0 restore <fichier_backup>"
            exit 1
        fi
        if [ -f "./backup-iptv.sh" ]; then
            ./backup-iptv.sh restore "$2"
        else
            print_error "Script backup-iptv.sh non trouvé"
            exit 1
        fi
        ;;
    monitor)
        if [ -f "./monitor-iptv.sh" ]; then
            ./monitor-iptv.sh
        else
            print_error "Script monitor-iptv.sh non trouvé"
            exit 1
        fi
        ;;
    install-2025)
        if [ "$EUID" -ne 0 ]; then 
            print_error "Veuillez exécuter avec sudo"
            exit 1
        fi
        if [ -f "./install-xtreamui-2025.sh" ]; then
            ./install-xtreamui-2025.sh
        else
            print_error "Script install-xtreamui-2025.sh non trouvé"
            exit 1
        fi
        ;;
    help|--help|-h|"")
        show_help
        ;;
    *)
        print_error "Commande inconnue: $1"
        echo ""
        show_help
        exit 1
        ;;
esac


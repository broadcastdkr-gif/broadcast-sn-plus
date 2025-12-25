#!/bin/bash

# Script de monitoring en temps réel des services IPTV

# Couleurs
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
CYAN='\033[0;36m'
NC='\033[0m'

SERVER_IP="51.75.204.180"

clear_screen() {
    clear
    echo -e "${BLUE}========================================${NC}"
    echo -e "${BLUE}  Monitoring IPTV - Temps Réel${NC}"
    echo -e "${BLUE}========================================${NC}"
    echo ""
}

check_service() {
    local service=$1
    if systemctl is-active --quiet "$service" 2>/dev/null; then
        echo -e "${GREEN}●${NC} $service"
    else
        echo -e "${RED}○${NC} $service"
    fi
}

check_port() {
    local port=$1
    if netstat -tlnp 2>/dev/null | grep -q ":$port "; then
        echo -e "${GREEN}●${NC} Port $port (ouvert)"
    else
        echo -e "${RED}○${NC} Port $port (fermé)"
    fi
}

monitor_loop() {
    while true; do
        clear_screen
        
        echo -e "${CYAN}=== Services ===${NC}"
        check_service "nginx"
        check_service "mariadb"
        check_service "xtreamcodes" 2>/dev/null || echo -e "${YELLOW}○${NC} xtreamcodes (non configuré)"
        check_service "iptv-timeshift" 2>/dev/null || echo -e "${YELLOW}○${NC} iptv-timeshift (optionnel)"
        echo ""
        
        echo -e "${CYAN}=== Ports ===${NC}"
        check_port "80"
        check_port "8000"
        check_port "3306"
        echo ""
        
        echo -e "${CYAN}=== Ressources Système ===${NC}"
        echo "CPU: $(top -bn1 | grep "Cpu(s)" | sed "s/.*, *\([0-9.]*\)%* id.*/\1/" | awk '{print 100 - $1"%"}')"
        echo "RAM: $(free -h | awk '/^Mem:/ {print $3 "/" $2}')"
        echo "Disque: $(df -h / | tail -1 | awk '{print $3 "/" $2 " (" $5 " utilisé)"}')"
        echo ""
        
        if [ -d "/opt/iptv/replay" ]; then
            echo -e "${CYAN}=== Replay/Timeshift ===${NC}"
            echo "24h: $(find /opt/iptv/replay/24h -type f 2>/dev/null | wc -l) fichiers"
            echo "48h: $(find /opt/iptv/replay/48h -type f 2>/dev/null | wc -l) fichiers"
            echo "7j:  $(find /opt/iptv/replay/7j -type f 2>/dev/null | wc -l) fichiers"
            REPLAY_SIZE=$(du -sh /opt/iptv/replay 2>/dev/null | cut -f1)
            echo "Taille totale: $REPLAY_SIZE"
            echo ""
        fi
        
        if [ -f "/opt/iptv/epg/epg_fr.xml" ]; then
            echo -e "${CYAN}=== EPG ===${NC}"
            EPG_SIZE=$(du -h /opt/iptv/epg/epg_fr.xml 2>/dev/null | cut -f1)
            EPG_DATE=$(stat -c %y /opt/iptv/epg/epg_fr.xml 2>/dev/null | cut -d' ' -f1,2 | cut -d'.' -f1)
            echo "Fichier: epg_fr.xml ($EPG_SIZE)"
            echo "Dernière mise à jour: $EPG_DATE"
            echo ""
        fi
        
        echo -e "${CYAN}=== Accès ===${NC}"
        echo "Panel: http://$SERVER_IP:8000"
        echo "Player: http://$SERVER_IP:8000/player"
        echo ""
        
        echo -e "${YELLOW}Appuyez sur Ctrl+C pour quitter${NC}"
        echo "Mise à jour toutes les 5 secondes..."
        
        sleep 5
    done
}

# Gestion de l'interruption
trap 'echo -e "\n${GREEN}Monitoring arrêté${NC}"; exit 0' INT

monitor_loop


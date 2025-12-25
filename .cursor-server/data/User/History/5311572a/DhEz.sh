#!/bin/bash

# Script de backup et restauration IPTV
# Sauvegarde la configuration et les données importantes

set -e

# Couleurs
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m'

BACKUP_DIR="/home/ubuntu/iptv-backups"
DATE=$(date +%Y%m%d_%H%M%S)

print_success() {
    echo -e "${GREEN}[✓]${NC} $1"
}

print_error() {
    echo -e "${RED}[✗]${NC} $1"
}

print_info() {
    echo -e "${YELLOW}[i]${NC} $1"
}

create_backup() {
    print_info "Création d'une sauvegarde IPTV..."
    
    # Vérification des permissions
    if [ "$EUID" -ne 0 ]; then 
        print_error "Veuillez exécuter avec sudo pour créer une sauvegarde complète"
        exit 1
    fi
    
    # Création du répertoire de backup
    mkdir -p "$BACKUP_DIR"
    BACKUP_FILE="$BACKUP_DIR/iptv_backup_$DATE.tar.gz"
    TEMP_DIR=$(mktemp -d)
    
    print_info "Collecte des fichiers de configuration..."
    
    # Sauvegarde de la configuration Xtream UI
    if [ -d "/home/xtreamcodes" ]; then
        print_info "Sauvegarde Xtream UI..."
        mkdir -p "$TEMP_DIR/xtreamcodes"
        # Sauvegarde de la configuration (pas tout le répertoire qui est volumineux)
        if [ -d "/home/xtreamcodes/iptv_xtream_codes/admin" ]; then
            cp -r /home/xtreamcodes/iptv_xtream_codes/admin "$TEMP_DIR/xtreamcodes/" 2>/dev/null || true
        fi
        if [ -d "/home/xtreamcodes/iptv_xtream_codes/config" ]; then
            cp -r /home/xtreamcodes/iptv_xtream_codes/config "$TEMP_DIR/xtreamcodes/" 2>/dev/null || true
        fi
    fi
    
    # Sauvegarde de la configuration Nginx
    print_info "Sauvegarde configuration Nginx..."
    mkdir -p "$TEMP_DIR/nginx"
    cp -r /etc/nginx/sites-available/iptv "$TEMP_DIR/nginx/" 2>/dev/null || true
    cp -r /etc/nginx/sites-enabled/iptv "$TEMP_DIR/nginx/" 2>/dev/null || true
    
    # Sauvegarde des scripts IPTV
    print_info "Sauvegarde scripts IPTV..."
    mkdir -p "$TEMP_DIR/scripts"
    if [ -d "/opt/iptv/scripts" ]; then
        cp -r /opt/iptv/scripts "$TEMP_DIR/" 2>/dev/null || true
    fi
    
    # Sauvegarde de la configuration timeshift
    print_info "Sauvegarde configuration Timeshift..."
    mkdir -p "$TEMP_DIR/timeshift"
    if [ -d "/opt/iptv/timeshift/config" ]; then
        cp -r /opt/iptv/timeshift/config "$TEMP_DIR/timeshift/" 2>/dev/null || true
    fi
    
    # Sauvegarde de la configuration EPG
    print_info "Sauvegarde configuration EPG..."
    mkdir -p "$TEMP_DIR/epg"
    if [ -d "/opt/iptv/epg" ]; then
        # Sauvegarde seulement les fichiers de config, pas les gros fichiers XML
        find /opt/iptv/epg -name "*.conf" -o -name "*.config" 2>/dev/null | xargs -I {} cp {} "$TEMP_DIR/epg/" 2>/dev/null || true
    fi
    
    # Sauvegarde des playlists
    print_info "Sauvegarde playlists..."
    mkdir -p "$TEMP_DIR/playlists"
    if [ -d "/opt/iptv/playlists" ]; then
        cp -r /opt/iptv/playlists "$TEMP_DIR/" 2>/dev/null || true
    fi
    
    # Sauvegarde de la base de données MariaDB
    print_info "Sauvegarde base de données..."
    mkdir -p "$TEMP_DIR/database"
    if systemctl is-active --quiet mariadb; then
        mysqldump --all-databases > "$TEMP_DIR/database/all_databases.sql" 2>/dev/null || print_info "Sauvegarde DB: échec (peut nécessiter mot de passe)"
    fi
    
    # Création d'un fichier d'information
    cat > "$TEMP_DIR/backup_info.txt" << EOF
Sauvegarde IPTV créée le: $(date)
Système: $(uname -a)
Version Ubuntu: $(lsb_release -d 2>/dev/null | cut -f2 || echo "N/A")
Espace disque utilisé: $(df -h / | tail -1 | awk '{print $3}')
EOF
    
    # Compression
    print_info "Compression de la sauvegarde..."
    tar -czf "$BACKUP_FILE" -C "$TEMP_DIR" .
    rm -rf "$TEMP_DIR"
    
    # Calcul de la taille
    BACKUP_SIZE=$(du -h "$BACKUP_FILE" | cut -f1)
    
    print_success "Sauvegarde créée: $BACKUP_FILE ($BACKUP_SIZE)"
    
    # Nettoyage des anciennes sauvegardes (garde les 7 dernières)
    print_info "Nettoyage des anciennes sauvegardes..."
    ls -t "$BACKUP_DIR"/iptv_backup_*.tar.gz 2>/dev/null | tail -n +8 | xargs rm -f 2>/dev/null || true
    
    echo ""
    print_info "Pour restaurer cette sauvegarde:"
    echo "  sudo ./backup-iptv.sh restore $BACKUP_FILE"
}

restore_backup() {
    RESTORE_FILE="$1"
    
    if [ -z "$RESTORE_FILE" ]; then
        print_error "Usage: $0 restore <fichier_backup>"
        exit 1
    fi
    
    if [ ! -f "$RESTORE_FILE" ]; then
        print_error "Fichier de sauvegarde non trouvé: $RESTORE_FILE"
        exit 1
    fi
    
    # Vérification des permissions
    if [ "$EUID" -ne 0 ]; then 
        print_error "Veuillez exécuter avec sudo pour restaurer"
        exit 1
    fi
    
    print_info "Restauration depuis: $RESTORE_FILE"
    read -p "Êtes-vous sûr de vouloir restaurer cette sauvegarde? (o/n) " -n 1 -r
    echo
    if [[ ! $REPLY =~ ^[OoYy]$ ]]; then
        print_info "Restauration annulée"
        exit 0
    fi
    
    TEMP_DIR=$(mktemp -d)
    
    print_info "Extraction de la sauvegarde..."
    tar -xzf "$RESTORE_FILE" -C "$TEMP_DIR"
    
    # Restauration de la configuration Xtream UI
    if [ -d "$TEMP_DIR/xtreamcodes" ]; then
        print_info "Restauration Xtream UI..."
        if [ -d "/home/xtreamcodes/iptv_xtream_codes" ]; then
            cp -r "$TEMP_DIR/xtreamcodes/"* /home/xtreamcodes/iptv_xtream_codes/ 2>/dev/null || true
        fi
    fi
    
    # Restauration de la configuration Nginx
    if [ -d "$TEMP_DIR/nginx" ]; then
        print_info "Restauration configuration Nginx..."
        cp "$TEMP_DIR/nginx/iptv" /etc/nginx/sites-available/ 2>/dev/null || true
        ln -sf /etc/nginx/sites-available/iptv /etc/nginx/sites-enabled/ 2>/dev/null || true
        nginx -t && systemctl reload nginx || print_error "Erreur lors de la restauration Nginx"
    fi
    
    # Restauration des scripts
    if [ -d "$TEMP_DIR/scripts" ]; then
        print_info "Restauration scripts..."
        mkdir -p /opt/iptv/scripts
        cp -r "$TEMP_DIR/scripts/"* /opt/iptv/scripts/ 2>/dev/null || true
        chmod +x /opt/iptv/scripts/*.sh 2>/dev/null || true
    fi
    
    # Restauration de la configuration timeshift
    if [ -d "$TEMP_DIR/timeshift" ]; then
        print_info "Restauration configuration Timeshift..."
        mkdir -p /opt/iptv/timeshift
        cp -r "$TEMP_DIR/timeshift/"* /opt/iptv/timeshift/ 2>/dev/null || true
    fi
    
    # Restauration des playlists
    if [ -d "$TEMP_DIR/playlists" ]; then
        print_info "Restauration playlists..."
        mkdir -p /opt/iptv/playlists
        cp -r "$TEMP_DIR/playlists/"* /opt/iptv/playlists/ 2>/dev/null || true
    fi
    
    # Restauration de la base de données
    if [ -f "$TEMP_DIR/database/all_databases.sql" ]; then
        print_info "Restauration base de données..."
        read -p "Restaurer la base de données? Cela écrasera les données actuelles! (o/n) " -n 1 -r
        echo
        if [[ $REPLY =~ ^[OoYy]$ ]]; then
            mysql < "$TEMP_DIR/database/all_databases.sql" 2>/dev/null || print_error "Erreur lors de la restauration DB (peut nécessiter mot de passe)"
        fi
    fi
    
    rm -rf "$TEMP_DIR"
    
    print_success "Restauration terminée!"
    print_info "Vous devrez peut-être redémarrer les services:"
    echo "  sudo ./iptv-manager.sh restart"
}

list_backups() {
    print_info "Sauvegardes disponibles:"
    echo ""
    
    if [ ! -d "$BACKUP_DIR" ] || [ -z "$(ls -A $BACKUP_DIR 2>/dev/null)" ]; then
        print_info "Aucune sauvegarde trouvée"
        return
    fi
    
    for backup in "$BACKUP_DIR"/iptv_backup_*.tar.gz; do
        if [ -f "$backup" ]; then
            SIZE=$(du -h "$backup" | cut -f1)
            DATE=$(basename "$backup" | sed 's/iptv_backup_//;s/.tar.gz//')
            echo "  $backup"
            echo "    Taille: $SIZE"
            echo "    Date: $DATE"
            echo ""
        fi
    done
}

# Menu principal
case "$1" in
    restore)
        restore_backup "$2"
        ;;
    list)
        list_backups
        ;;
    *)
        create_backup
        ;;
esac


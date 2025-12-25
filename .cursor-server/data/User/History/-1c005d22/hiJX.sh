#!/bin/bash

# Couleurs pour l'affichage
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

echo -e "${BLUE}╔══════════════════════════════════════════════════════════╗${NC}"
echo -e "${BLUE}║   🎥 OvenMediaEngine IPTV - Installation               ║${NC}"
echo -e "${BLUE}║   Domaine: iptv.broadcastsnplus.com                    ║${NC}"
echo -e "${BLUE}╚══════════════════════════════════════════════════════════╝${NC}"
echo ""

# Vérifier si Docker est installé
if ! command -v docker &> /dev/null; then
    echo -e "${YELLOW}⚠️  Docker n'est pas installé. Installation en cours...${NC}"
    curl -fsSL https://get.docker.com -o get-docker.sh
    sudo sh get-docker.sh
    sudo usermod -aG docker $USER
    rm get-docker.sh
    echo -e "${GREEN}✅ Docker installé${NC}"
else
    echo -e "${GREEN}✅ Docker est déjà installé${NC}"
fi

# Vérifier si Docker Compose est installé
if ! command -v docker-compose &> /dev/null && ! docker compose version &> /dev/null; then
    echo -e "${YELLOW}⚠️  Docker Compose n'est pas installé. Installation en cours...${NC}"
    sudo curl -L "https://github.com/docker/compose/releases/latest/download/docker-compose-$(uname -s)-$(uname -m)" -o /usr/local/bin/docker-compose
    sudo chmod +x /usr/local/bin/docker-compose
    echo -e "${GREEN}✅ Docker Compose installé${NC}"
else
    echo -e "${GREEN}✅ Docker Compose est déjà installé${NC}"
fi

# Créer les dossiers nécessaires
echo -e "${BLUE}📁 Création des dossiers...${NC}"
mkdir -p conf
mkdir -p logs
mkdir -p record
mkdir -p data
mkdir -p web
mkdir -p npm/data
mkdir -p npm/letsencrypt
echo -e "${GREEN}✅ Dossiers créés${NC}"

# Vérifier que les fichiers de configuration existent
if [ ! -f "docker-compose.yml" ]; then
    echo -e "${RED}❌ Erreur: docker-compose.yml introuvable${NC}"
    exit 1
fi

if [ ! -f "conf/Server.xml" ]; then
    echo -e "${RED}❌ Erreur: conf/Server.xml introuvable${NC}"
    exit 1
fi

if [ ! -f "web/index.html" ]; then
    echo -e "${RED}❌ Erreur: web/index.html introuvable${NC}"
    exit 1
fi

echo -e "${GREEN}✅ Fichiers de configuration vérifiés${NC}"

# Arrêter les conteneurs existants s'ils existent
echo -e "${BLUE}🛑 Arrêt des conteneurs existants...${NC}"
docker compose down 2>/dev/null || true

# Démarrer les services
echo -e "${BLUE}🚀 Démarrage des services...${NC}"
docker compose up -d

# Attendre que les services démarrent
echo -e "${YELLOW}⏳ Attente du démarrage des services (30 secondes)...${NC}"
sleep 30

# Vérifier le statut
echo -e "${BLUE}📊 Vérification du statut...${NC}"
docker compose ps

echo ""
echo -e "${GREEN}╔══════════════════════════════════════════════════════════╗${NC}"
echo -e "${GREEN}║   ✅ Installation terminée avec succès !               ║${NC}"
echo -e "${GREEN}╚══════════════════════════════════════════════════════════╝${NC}"
echo ""

# Obtenir l'IP du serveur
SERVER_IP=$(hostname -I | awk '{print $1}')

echo -e "${BLUE}📡 URLs de Streaming (RTMP) :${NC}"
echo ""
for i in {1..10}; do
    echo -e "   ${GREEN}stream${i}${NC}: rtmp://iptv.broadcastsnplus.com:1935/stream${i}/stream"
done

echo ""
echo -e "${BLUE}📡 URLs de Streaming (SRT) :${NC}"
echo ""
for i in {1..10}; do
    echo -e "   ${GREEN}stream${i}${NC}: srt://iptv.broadcastsnplus.com:9000"
    echo -e "      ${YELLOW}StreamID${NC}: app/stream${i}/stream"
done

echo ""
echo -e "${BLUE}📺 URLs de Lecture (HLS) :${NC}"
echo ""
for i in {1..10}; do
    echo -e "   ${GREEN}stream${i}${NC}: https://iptv.broadcastsnplus.com/app/stream${i}/stream/llhls.m3u8"
done

echo ""
echo -e "${BLUE}🌐 Interfaces Web :${NC}"
echo ""
echo -e "   ${GREEN}Nginx Proxy Manager${NC}: http://${SERVER_IP}:81"
echo -e "      ${YELLOW}Email par défaut${NC}: admin@example.com"
echo -e "      ${YELLOW}Mot de passe par défaut${NC}: changeme"
echo ""
echo -e "   ${GREEN}Interface de lecture${NC}: https://iptv.broadcastsnplus.com/stream1"
echo -e "   ${GREEN}API OvenMediaEngine${NC}: http://${SERVER_IP}:8080"
echo -e "      ${YELLOW}Username${NC}: admin"
echo -e "      ${YELLOW}Password${NC}: ome-iptv-2025"

echo ""
echo -e "${YELLOW}⚠️  PROCHAINES ÉTAPES IMPORTANTES :${NC}"
echo ""
echo -e "   1. ${BLUE}Configurez Nginx Proxy Manager${NC}"
echo -e "      → Accédez à http://${SERVER_IP}:81"
echo -e "      → Changez le mot de passe par défaut"
echo -e "      → Créez un Proxy Host pour iptv.broadcastsnplus.com"
echo -e "      → Activez HTTPS avec Let's Encrypt"
echo ""
echo -e "   2. ${BLUE}Configurez votre DNS${NC}"
echo -e "      → Ajoutez un enregistrement A :"
echo -e "        iptv.broadcastsnplus.com → ${SERVER_IP}"
echo ""
echo -e "   3. ${BLUE}Testez un stream${NC}"
echo -e "      → Utilisez OBS Studio avec l'URL RTMP"
echo -e "      → Vérifiez la lecture sur https://iptv.broadcastsnplus.com/stream1"
echo ""
echo -e "   4. ${BLUE}Sécurisez l'API${NC}"
echo -e "      → Changez le mot de passe dans conf/Server.xml"
echo -e "      → Redémarrez : docker compose restart ovenmediaengine"
echo ""

echo -e "${GREEN}📖 Consultez le README.md pour plus d'informations${NC}"
echo ""

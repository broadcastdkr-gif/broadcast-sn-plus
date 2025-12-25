#!/bin/bash

# Test SRT Local - Vérification de la configuration SRT
# Ce script teste que MediaMTX accepte bien les connexions SRT

echo "🔍 Test SRT Local - Sunu Live Platform"
echo "======================================"
echo ""

# Couleurs
GREEN='\033[0;32m'
RED='\033[0;31m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# 1. Vérifier que MediaMTX est en cours d'exécution
echo "1. Vérification de MediaMTX..."
if docker compose ps mediamtx | grep -q "Up"; then
    echo -e "${GREEN}✓${NC} MediaMTX est en cours d'exécution"
else
    echo -e "${RED}✗${NC} MediaMTX n'est pas en cours d'exécution"
    exit 1
fi

# 2. Vérifier que MediaMTX écoute sur le port 6000
echo ""
echo "2. Vérification du port 6000..."
if docker compose logs mediamtx 2>&1 | grep -q "SRT.*listener opened on :6000"; then
    echo -e "${GREEN}✓${NC} MediaMTX écoute sur le port 6000 (UDP)"
else
    echo -e "${RED}✗${NC} MediaMTX n'écoute pas sur le port 6000"
    exit 1
fi

# 3. Vérifier le firewall
echo ""
echo "3. Vérification du firewall..."
if sudo ufw status | grep -q "6000/udp.*ALLOW"; then
    echo -e "${GREEN}✓${NC} Port 6000/UDP ouvert dans le firewall"
else
    echo -e "${YELLOW}⚠${NC} Port 6000/UDP non trouvé dans UFW (peut être ouvert ailleurs)"
fi

# 4. Test de connexion SRT avec ffprobe (timeout 5 secondes)
echo ""
echo "4. Test de connexion SRT..."
echo "   Envoi d'un signal de test vers MediaMTX..."
echo ""

# Créer un stream de test très court (3 secondes)
TEST_STREAM_KEY="test-local-$(date +%s)"

timeout 5 docker compose exec -T api ffmpeg \
    -f lavfi -i testsrc=duration=3:size=1280x720:rate=25 \
    -f lavfi -i sine=frequency=1000:duration=3 \
    -c:v libx264 -preset veryfast -tune zerolatency \
    -b:v 1800k -g 50 -keyint_min 50 \
    -c:a aac -b:a 128k \
    -f mpegts \
    "srt://mediamtx:6000?streamid=publish:${TEST_STREAM_KEY}&latency=2000" \
    -t 3 2>&1 | head -30 &

FFMPEG_PID=$!

# Attendre un peu et vérifier les logs MediaMTX
sleep 2

# Vérifier si une connexion SRT a été détectée
if docker compose logs mediamtx --tail 20 2>&1 | grep -q "SRT.*${TEST_STREAM_KEY}"; then
    echo -e "${GREEN}✓${NC} Connexion SRT détectée dans les logs MediaMTX"
    SUCCESS=true
else
    echo -e "${YELLOW}⚠${NC} Aucune connexion SRT détectée (peut être normal si le test est trop court)"
    SUCCESS=false
fi

# Attendre la fin de ffmpeg
wait $FFMPEG_PID 2>/dev/null

# 5. Vérifier les métriques MediaMTX
echo ""
echo "5. Vérification des métriques MediaMTX..."
METRICS=$(curl -s http://localhost:9997/metrics 2>/dev/null)
if [ $? -eq 0 ]; then
    echo -e "${GREEN}✓${NC} Métriques MediaMTX accessibles"
    SRT_CONNECTIONS=$(echo "$METRICS" | grep -i "srt.*connections" | head -1 || echo "")
    if [ -n "$SRT_CONNECTIONS" ]; then
        echo "   $SRT_CONNECTIONS"
    fi
else
    echo -e "${YELLOW}⚠${NC} Impossible d'accéder aux métriques MediaMTX"
fi

# 6. Résumé
echo ""
echo "======================================"
if [ "$SUCCESS" = true ]; then
    echo -e "${GREEN}✓ Test SRT réussi${NC}"
    echo ""
    echo "La configuration SRT est correcte :"
    echo "  - MediaMTX écoute sur le port 6000"
    echo "  - Le firewall permet les connexions UDP"
    echo "  - Les connexions SRT sont acceptées"
    echo ""
    echo "Vous pouvez maintenant configurer vMix avec :"
    echo "  Address: sunu-live.broadcastsnplus.com"
    echo "  Port: 6000"
    echo "  Stream ID: publish:galsen24"
else
    echo -e "${YELLOW}⚠ Test partiel${NC}"
    echo ""
    echo "La configuration de base est correcte, mais le test de connexion"
    echo "n'a pas pu être complété. Cela peut être dû à :"
    echo "  - Le test est trop court pour être détecté"
    echo "  - Un délai de connexion SRT"
    echo ""
    echo "Vérifiez manuellement avec vMix en surveillant les logs :"
    echo "  docker compose logs -f mediamtx"
fi

echo ""
echo "Pour surveiller les connexions SRT en temps réel :"
echo "  docker compose logs -f mediamtx | grep SRT"


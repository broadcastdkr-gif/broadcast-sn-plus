#!/bin/bash

# Script d'enregistrement automatique des streams
# Usage: ./scripts/record-stream.sh stream1 [duration]

STREAM_NAME=${1:-stream1}
DURATION=${2:-3600}  # Durée par défaut : 1 heure
RECORD_DIR="./record"
API_URL="http://localhost:8081"
API_USER="admin"
API_PASS="ome-iptv-2025"

echo "╔══════════════════════════════════════════════════════════╗"
echo "║   🎬 ENREGISTREMENT DE STREAM                           ║"
echo "╚══════════════════════════════════════════════════════════╝"
echo ""

# Vérifier que le stream est actif
STREAM_STATS=$(curl -s -u "${API_USER}:${API_PASS}" "${API_URL}/v1/stats/current/vhosts/app/apps/${STREAM_NAME}")

if ! echo "$STREAM_STATS" | grep -q '"outputStreams"'; then
    echo "❌ Erreur : Le stream ${STREAM_NAME} n'est pas actif"
    exit 1
fi

echo "✅ Stream ${STREAM_NAME} détecté comme actif"
echo ""

# Créer le dossier d'enregistrement
mkdir -p "${RECORD_DIR}/${STREAM_NAME}"
DATE=$(date +%Y%m%d_%H%M%S)
OUTPUT_FILE="${RECORD_DIR}/${STREAM_NAME}/${STREAM_NAME}_${DATE}.mp4"

echo "📹 Démarrage de l'enregistrement..."
echo "   Stream : ${STREAM_NAME}"
echo "   Durée : ${DURATION} secondes"
echo "   Fichier : ${OUTPUT_FILE}"
echo ""

# Utiliser ffmpeg pour enregistrer depuis HLS
HLS_URL="http://localhost:3333/app/${STREAM_NAME}/stream/llhls.m3u8"

if command -v ffmpeg &> /dev/null; then
    ffmpeg -i "${HLS_URL}" \
        -t ${DURATION} \
        -c copy \
        -f mp4 \
        "${OUTPUT_FILE}" \
        2>&1 | tee "${RECORD_DIR}/${STREAM_NAME}/record_${DATE}.log"
    
    if [ -f "${OUTPUT_FILE}" ]; then
        SIZE=$(du -h "${OUTPUT_FILE}" | cut -f1)
        echo ""
        echo "✅ Enregistrement terminé !"
        echo "   Fichier : ${OUTPUT_FILE}"
        echo "   Taille : ${SIZE}"
    else
        echo "❌ Erreur lors de l'enregistrement"
        exit 1
    fi
else
    echo "❌ ffmpeg n'est pas installé"
    echo "   Installation : sudo apt install ffmpeg"
    exit 1
fi

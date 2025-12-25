#!/bin/bash

# Script pour créer un contenu de fallback HLS
# Exécutez ce script pour générer un stream HLS de fallback quand l'input est perdu

FALLBACK_DIR="/home/ubuntu/sunu-live-platform/nginx/fallback"
DURATION=10  # Durée de chaque segment en secondes

echo "🎬 Création du contenu de fallback HLS..."

# Créer le répertoire
mkdir -p "$FALLBACK_DIR"

# Générer un stream de fallback avec FFmpeg
# Ceci génère un écran noir avec un texte "Stream Offline"
ffmpeg -f lavfi -i color=c=black:s=1280x720:d=$DURATION \
  -f lavfi -i anullsrc=r=48000:cl=stereo \
  -vf "drawtext=text='Stream Offline':fontcolor=white:fontsize=60:x=(w-text_w)/2:y=(h-text_h)/2" \
  -c:v libx264 -preset veryfast -tune zerolatency \
  -b:v 1800k -maxrate 1800k -bufsize 3600k \
  -g 60 -c:a aac -b:a 96k -ar 48000 \
  -f hls -hls_time 2 -hls_list_size 5 \
  -hls_flags delete_segments \
  -hls_segment_filename "$FALLBACK_DIR/segment_%03d.ts" \
  "$FALLBACK_DIR/index.m3u8" &

echo "✅ Contenu de fallback créé dans $FALLBACK_DIR"
echo "⚠️  Note: Ce script génère un stream de 10 secondes. Pour un stream continu, utilisez une boucle."


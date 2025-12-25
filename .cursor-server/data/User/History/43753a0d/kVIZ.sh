#!/bin/bash

# Script to create fallback video with Broadcast Sénégal message
# This creates a looping video that will be used when live input is lost

FALLBACK_DIR="/home/ubuntu/sunu-live-platform/data/fallback"
FALLBACK_FILE="$FALLBACK_DIR/fallback.mp4"
DURATION=30  # Duration of the fallback video in seconds

echo "🎬 Création de la vidéo de fallback..."
echo "Message: Votre signal revient dans un instant"
echo "         by Broadcast Sénégal"
echo "         +221 77 724 56 54"

# Create directory
mkdir -p "$FALLBACK_DIR"

# Check if FFmpeg is available
if ! command -v ffmpeg &> /dev/null; then
    echo "❌ FFmpeg n'est pas installé. Installez-le avec: apt-get install ffmpeg"
    exit 1
fi

# Generate fallback video with text overlay
# This creates a 1280x720 video with black background and white text
ffmpeg -f lavfi -i color=c=black:s=1280x720:d=$DURATION \
  -f lavfi -i anullsrc=r=48000:cl=stereo \
  -vf "drawtext=text='Votre signal revient dans un instant':fontcolor=white:fontsize=48:x=(w-text_w)/2:y=(h-text_h)/2-60,drawtext=text='by Broadcast Sénégal':fontcolor=white:fontsize=36:x=(w-text_w)/2:y=(h-text_h)/2+20,drawtext=text='+221 77 724 56 54':fontcolor=white:fontsize=32:x=(w-text_w)/2:y=(h-text_h)/2+80" \
  -c:v libx264 \
  -preset veryfast \
  -tune zerolatency \
  -b:v 1800k \
  -maxrate 1800k \
  -bufsize 3600k \
  -g 60 \
  -c:a aac \
  -b:a 96k \
  -ar 48000 \
  -t $DURATION \
  -y \
  "$FALLBACK_FILE" 2>&1 | grep -E "(error|Error|ERROR)" || echo "✅ Vidéo créée avec succès"

if [ -f "$FALLBACK_FILE" ]; then
    SIZE=$(du -h "$FALLBACK_FILE" | cut -f1)
    echo ""
    echo "✅ Fichier de fallback créé: $FALLBACK_FILE"
    echo "   Taille: $SIZE"
    echo "   Durée: ${DURATION}s"
    echo ""
    echo "📝 Note: Ce fichier sera lu en boucle quand l'input live est perdu"
else
    echo "❌ Erreur lors de la création du fichier de fallback"
    exit 1
fi


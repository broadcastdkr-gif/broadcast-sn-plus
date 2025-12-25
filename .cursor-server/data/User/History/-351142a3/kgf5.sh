#!/bin/bash

# Script d'affichage de l'état complet du système GaLSEN24 TV

cd /home/ubuntu/webtv-pro

echo "╔══════════════════════════════════════════════════════════╗"
echo "║   GaLSEN24 TV - État du Système                        ║"
echo "╚══════════════════════════════════════════════════════════╝"
echo ""

# Services Docker
echo "📊 SERVICES DOCKER:"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
sudo docker compose ps
echo ""

# Accès aux services
SERVER_IP=$(hostname -I | awk '{print $1}')
echo "🌐 ACCÈS AUX SERVICES:"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo "   • Lecteur Web: https://iptv.broadcastsnplus.com/player/"
echo "   • ErsatzTV: http://${SERVER_IP}:8409"
echo "   • API OME: https://iptv.broadcastsnplus.com/v1/stats/current"
echo ""

# Programmation
echo "📁 PROGRAMMATION:"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
if [ -f scheduler/output/final_playlist.json ]; then
    PLAYLIST_SIZE=$(ls -lh scheduler/output/final_playlist.json | awk '{print $5}')
    BLOCKS_COUNT=$(ls scheduler/output/blocks/*.json 2>/dev/null | wc -l)
    echo "   • Playlist: scheduler/output/final_playlist.json (${PLAYLIST_SIZE})"
    echo "   • Résumé: scheduler/output/summary.json"
    echo "   • Blocs: ${BLOCKS_COUNT} fichiers"
    
    if [ -f scheduler/output/summary.json ]; then
        echo ""
        echo "   📊 Statistiques:"
        /snap/bin/node -e "
        const s = require('./scheduler/output/summary.json');
        console.log('      - Programmes:', s.totalPrograms);
        console.log('      - Vidéos:', s.totalVideos);
        console.log('      - Durée:', s.totalDuration.hours + 'h' + (s.totalDuration.minutes % 60) + 'min');
        console.log('      - Généré:', new Date(s.generatedAt).toLocaleString('fr-FR'));
        " 2>/dev/null || echo "      (Impossible de lire les statistiques)"
    fi
else
    echo "   ⚠️  Aucune programmation générée"
    echo "   💡 Exécutez: npm run build-schedule"
fi
echo ""

# Vidéos disponibles
echo "🎬 VIDÉOS DISPONIBLES:"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
VIDEO_COUNT=$(find ersatztv/media -type f \( -name "*.mp4" -o -name "*.mkv" -o -name "*.avi" -o -name "*.mov" -o -name "*.m4v" \) 2>/dev/null | wc -l)
echo "   • Total: ${VIDEO_COUNT} fichier(s)"
if [ ${VIDEO_COUNT} -gt 0 ]; then
    echo "   • Exemples:"
    find ersatztv/media -type f \( -name "*.mp4" -o -name "*.mkv" -o -name "*.avi" -o -name "*.mov" -o -name "*.m4v" \) 2>/dev/null | head -5 | while read file; do
        echo "     - $(basename "$file")"
    done
fi
echo ""

# Tests de connectivité
echo "✅ TESTS DE CONNECTIVITÉ:"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"

# Test ErsatzTV
if curl -s http://localhost:8409 >/dev/null 2>&1; then
    echo "   • ErsatzTV: ✅ Accessible sur http://${SERVER_IP}:8409"
else
    echo "   • ErsatzTV: ❌ Non accessible"
fi

# Test Lecteur Web
if curl -k -s https://iptv.broadcastsnplus.com/player/ | grep -q "DOCTYPE\|html" 2>/dev/null; then
    echo "   • Lecteur Web: ✅ Accessible"
else
    echo "   • Lecteur Web: ⚠️  Vérifiez Nginx"
fi

# Test OME
if curl -k -s https://iptv.broadcastsnplus.com/v1/stats/current >/dev/null 2>&1; then
    echo "   • API OME: ✅ Accessible"
else
    echo "   • API OME: ⚠️  Vérifiez OvenMediaEngine"
fi
echo ""

# Commandes utiles
echo "🔧 COMMANDES UTILES:"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo "   • Démarrage complet: ./start-webtv.sh"
echo "   • Redémarrer services: sudo docker compose restart"
echo "   • Voir les logs: sudo docker compose logs -f"
echo "   • Régénérer programmation: npm run build-schedule"
echo "   • Statut détaillé: ./status.sh"
echo ""

# Configuration OBS
echo "📺 CONFIGURATION OBS STUDIO:"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo "   • Serveur SRT: srt://iptv.broadcastsnplus.com:9999"
echo "   • Clé de diffusion: app/stream"
echo "   • Protocole: SRT"
echo ""

echo "╔══════════════════════════════════════════════════════════╗"
echo "║   Système opérationnel - Prêt à diffuser ! 📺          ║"
echo "╚══════════════════════════════════════════════════════════╝"

#!/bin/bash

# Script de démarrage complet GaLSEN24 TV
# Démarre tous les services et génère la programmation

set -e

echo "╔══════════════════════════════════════════════════════════╗"
echo "║   GaLSEN24 TV - Démarrage du Système                   ║"
echo "╚══════════════════════════════════════════════════════════╝"
echo ""

cd /home/ubuntu/webtv-pro

# 1. Générer la programmation
echo "📋 Étape 1/3 : Génération de la programmation..."
/snap/bin/node scheduler/build.js
echo ""

# 2. Démarrer les services Docker
echo "🚀 Étape 2/3 : Démarrage des services..."
sudo docker compose up -d
echo ""

# 3. Attendre le démarrage
echo "⏳ Étape 3/3 : Attente du démarrage complet (15 secondes)..."
sleep 15
echo ""

# 4. Vérifier le statut
echo "📊 Statut des services:"
sudo docker compose ps
echo ""

# 5. Afficher les URLs d'accès
SERVER_IP=$(hostname -I | awk '{print $1}')
echo "╔══════════════════════════════════════════════════════════╗"
echo "║   ✅ Système démarré avec succès !                      ║"
echo "╚══════════════════════════════════════════════════════════╝"
echo ""
echo "🌐 Accès aux services:"
echo "   • Lecteur Web: https://iptv.broadcastsnplus.com/player/"
echo "   • ErsatzTV: http://${SERVER_IP}:8409"
echo "   • API OME: https://iptv.broadcastsnplus.com/v1/stats/current"
echo ""
echo "📺 Programmation:"
echo "   • Fichiers générés: scheduler/output/"
echo "   • Playlist: scheduler/output/final_playlist.json"
echo "   • Blocs: scheduler/output/blocks/*.json"
echo ""
echo "💡 Prochaines étapes:"
echo "   1. Accédez à ErsatzTV: http://${SERVER_IP}:8409"
echo "   2. Créez votre compte admin"
echo "   3. Importez les collections depuis les blocs générés"
echo "   4. Configurez la grille horaire"
echo "   5. Activez le playout vers OvenMediaEngine"
echo ""

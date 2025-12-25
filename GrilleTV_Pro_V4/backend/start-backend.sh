#!/bin/bash
# Script de démarrage du backend pour systemd ou nohup
cd /home/ubuntu/GrilleTV_Pro_V4/backend

# Charger les variables d'environnement
if [ -f .env ]; then
    export $(cat .env | grep -v '^#' | xargs)
fi

# Démarrer le serveur avec tsx
exec /snap/bin/node node_modules/tsx/dist/cli.mjs watch src/server.ts


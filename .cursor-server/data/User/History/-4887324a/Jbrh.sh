#!/bin/bash
cd /home/ubuntu/GrilleTV_Pro_V4/backend
export NODE_ENV=production
export PATH=/snap/bin:/usr/bin:/usr/local/bin:$PATH

# Charger les variables d'environnement
if [ -f .env ]; then
    export $(cat .env | grep -v '^#' | xargs)
fi

# Utiliser node directement avec le chemin complet vers tsx
exec /snap/bin/node node_modules/tsx/dist/cli.mjs watch src/server.ts


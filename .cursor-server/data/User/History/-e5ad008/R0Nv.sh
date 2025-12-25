#!/bin/bash
cd /home/ubuntu/GrilleTV_Pro_V4/backend
export PATH=$PATH:/snap/node/10816/bin:/usr/bin
# Utiliser le chemin complet vers node depuis snap
exec /snap/bin/node /home/ubuntu/GrilleTV_Pro_V4/backend/node_modules/.bin/tsx watch src/server.ts


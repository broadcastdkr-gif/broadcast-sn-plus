#!/bin/bash
cd /home/ubuntu/GrilleTV_Pro_V4/backend
export NODE_ENV=production
node node_modules/.bin/tsx src/server.ts

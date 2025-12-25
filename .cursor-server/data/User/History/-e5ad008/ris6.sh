#!/bin/bash
cd /home/ubuntu/GrilleTV_Pro_V4/backend
export PATH=$PATH:/snap/node/10816/bin:/usr/bin
exec npx tsx watch src/server.ts


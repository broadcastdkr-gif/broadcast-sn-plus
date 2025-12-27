vainfo
cd /home/ubuntu/webtv-pro
npm run build-schedule
# Redémarrer tout
cd /home/ubuntu/webtv-pro && ./start-webtv.sh
# Voir les logs
sudo docker compose logs -f
cd /home/ubuntu/webtv-pro
./status.sh
cd /home/ubuntu/ovenmedia
./install.sh
cd /home/ubuntu/ovenmedia
./install.sh
   docker compose down
   docker compose up -d
cd /home/ubuntu/ovenmedia
./scripts/status.sh
./scripts/health-check.sh
sudo ss -tuln | grep -E "1935|9000|443"
./scripts/watchdog.sh
cd /home/ubuntu/ovenmedia
source .env
./scripts/telegram-get-chat-id.sh
cd /home/ubuntu/ovenmedia
source .env
./scripts/telegram-get-chat-id.sh
cd /home/ubuntu/ovenmedia
source .env
./scripts/notify-telegram.sh "Test IPTV OK"
./scripts/notify-telegram.sh "Test IPTV OK"
cd /home/ubuntu/ovenmedia
source .env
./scripts/notify-telegram.sh "Test IPTV OK"
cd /home/ubuntu/ovenmedia
ls -la .env
source .env
./scripts/telegram-get-chat-id.sh
./scripts/notify-telegram.sh "Test IPTV OK"
cd /home/ubuntu/ovenmedia
nano .env
cd /home/ubuntu/ovenmedia
source .env
./scripts/telegram-get-chat-id.sh
source .env
cd /home/ubuntu/ovenmedia
nano .env
cd /home/ubuntu/ovenmedia
source .env
./scripts/telegram-get-chat-id.sh
cd /home/ubuntu/ovenmedia
source .env
./scripts/telegram-get-chat-id.sh
nano .env
source .env
./scripts/notify-telegram.sh "Test IPTV OK"
docker compose down
docker compose build --no-cache
docker compose up -d
docker compose ps
cd /home/ubuntu/sunu-live-platform
docker compose ps
docker compose logs -f api
cd /home/ubuntu/sunu-live-platform
docker compose logs mediamtx --tail=100
docker compose ps
sudo ss -tulpn | grep -E '1935|6000|9997|80|443'
curl -I https://sunu-live.broadcastsnplus.com/grille/
cd /home/ubuntu/GrilleTV_Pro_V4/backend
/snap/bin/node node_modules/tsx/dist/cli.mjs watch src/server.ts
cd /home/ubuntu/GrilleTV_Pro_V4/backend
nohup /snap/bin/node node_modules/tsx/dist/cli.mjs watch src/server.ts > /tmp/backend.log 2>&1 &
curl https://sunu-live.broadcastsnplus.com/grille/api/v3/grids
# Retourne: {"error":"Missing token"} ✅ (normal sans authentification)
pm2 logs grilletv-backend --lines 50
pm2 logs grilletv-backend --lines 100
   pm2 logs grilletv-backend --lines 50
   pm2 logs grilletv-backend --lines 50

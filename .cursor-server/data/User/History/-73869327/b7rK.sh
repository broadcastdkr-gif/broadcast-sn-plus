#!/bin/bash
# Affiche les chat_id détectés pour votre bot Telegram.
# Prérequis : TELEGRAM_BOT_TOKEN défini (ex: via /home/ubuntu/ovenmedia/.env)
# Usage:
#   TELEGRAM_BOT_TOKEN="xxxx" ./scripts/telegram-get-chat-id.sh
# ou:
#   source .env && ./scripts/telegram-get-chat-id.sh

set -euo pipefail

PROJECT_DIR="$(cd "$(dirname "$0")/.." && pwd)"
cd "$PROJECT_DIR"

TOKEN="${TELEGRAM_BOT_TOKEN:-}"
if [[ -z "$TOKEN" ]]; then
  echo "❌ TELEGRAM_BOT_TOKEN manquant."
  echo "   Définissez-le dans .env ou en variable d'environnement."
  exit 1
fi

# Récupère les updates (vous devez d'abord envoyer un message au bot depuis Telegram)
JSON=$(curl -fsS "https://api.telegram.org/bot${TOKEN}/getUpdates" || true)

if [[ -z "$JSON" ]]; then
  echo "❌ Impossible de récupérer getUpdates."
  exit 1
fi

python3 - <<'PY' <<<"$JSON"
import json, os, sys
raw = sys.stdin.read()
try:
    data = json.loads(raw)
except Exception as e:
    print('❌ JSON invalide:', e)
    sys.exit(1)

results = data.get('result') or []
chats = {}
for r in results:
    msg = r.get('message') or r.get('channel_post') or r.get('edited_message') or {}
    chat = msg.get('chat') or {}
    cid = chat.get('id')
    title = chat.get('title') or chat.get('username') or (chat.get('first_name','') + ' ' + chat.get('last_name','')).strip() or 'unknown'
    if cid is not None:
        chats[int(cid)] = title

if not chats:
    print('⚠️  Aucun chat_id trouvé.')
    print('   1) Ouvrez Telegram')
    print('   2) Envoyez un message au bot (ex: "ping")')
    print('   3) Relancez ce script')
    sys.exit(0)

print('✅ chat_id détectés:')
for cid, title in sorted(chats.items()):
    print(f' - {cid}  ({title})')
PY

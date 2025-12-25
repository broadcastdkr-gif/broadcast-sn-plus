#!/bin/bash
set -euo pipefail

# SRT -> SRT (Push) via OvenMediaEngine REST API
#
# Usage:
#   ./scripts/srt-to-srt.sh start stream1 "srt://DEST:9000?mode=caller&latency=120000&streamid=app/stream1/stream"
#   ./scripts/srt-to-srt.sh stop  stream1 "push-stream1-srt"
#
# Notes:
# - Le Push Publisher doit être activé dans conf/Server.xml (c’est fait pour stream1).
# - OME API est sur 8081 (local) et protégée par Basic Auth.

PROJECT_DIR="/home/ubuntu/ovenmedia"
API_BASE="http://127.0.0.1:8081"
AUTH_USER="admin"
AUTH_PASS="ome-iptv-2025"
VHOST="app"

cmd="${1:-}"
app="${2:-}"

if [[ -z "$cmd" || -z "$app" ]]; then
  echo "Usage:"
  echo "  $0 start <app> <srt_url> [push_id]"
  echo "  $0 stop  <app> <push_id>"
  exit 1
fi

case "$cmd" in
  start)
    srt_url="${3:-}"
    push_id="${4:-push-${app}-srt}"
    if [[ -z "$srt_url" ]]; then
      echo "❌ srt_url manquant"
      echo "Ex: srt://DEST:9000?mode=caller&latency=120000&streamid=app/${app}/stream"
      exit 1
    fi

    payload="$(PUSH_ID="$push_id" SRT_URL="$srt_url" python3 - <<PY
import json, os
print(json.dumps({
  "id": os.environ["PUSH_ID"],
  "stream": {"name": "stream", "variantNames": []},
  "protocol": "srt",
  "url": os.environ["SRT_URL"],
  "streamKey": ""
}))
PY
)"

    echo "▶️  startPush: app=$app id=$push_id"
    curl -sS -u "${AUTH_USER}:${AUTH_PASS}" \
      -H "Content-Type: application/json" \
      -X POST "${API_BASE}/v1/vhosts/${VHOST}/apps/${app}:startPush" \
      -d "$payload" | python3 -c "import sys,json; print(json.dumps(json.load(sys.stdin), indent=2)[:1200])"
    ;;

  stop)
    push_id="${3:-}"
    if [[ -z "$push_id" ]]; then
      echo "❌ push_id manquant"
      echo "Ex: $0 stop ${app} push-${app}-srt"
      exit 1
    fi
    echo "⏹️  stopPush: app=$app id=$push_id"
    curl -sS -u "${AUTH_USER}:${AUTH_PASS}" \
      -H "Content-Type: application/json" \
      -X POST "${API_BASE}/v1/vhosts/${VHOST}/apps/${app}:stopPush" \
      -d "{\"id\":\"${push_id}\"}" | python3 -c "import sys,json; print(json.dumps(json.load(sys.stdin), indent=2))"
    ;;

  *)
    echo "❌ commande inconnue: $cmd (attendu: start|stop)"
    exit 1
    ;;
esac


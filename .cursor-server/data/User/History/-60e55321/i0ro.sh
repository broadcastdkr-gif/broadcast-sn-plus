#!/bin/bash
# Redondance: miroir SRT (OME Push) vers un serveur backup
# Usage:
#   ./scripts/mirror-srt.sh start backup.example.com 9000 stream1,stream2
#   ./scripts/mirror-srt.sh stop  stream1,stream2
#
# Le push ne transporte réellement des paquets que si le stream source est ON.

set -euo pipefail

PROJECT_DIR="$(cd "$(dirname "$0")/.." && pwd)"
cd "$PROJECT_DIR"

CMD="${1:-}"
BACKUP_HOST="${2:-}"
BACKUP_PORT="${3:-9000}"
STREAMS_CSV="${4:-stream1}"

if [[ "$CMD" != "start" && "$CMD" != "stop" ]]; then
  echo "Usage: $0 start <backup_host> [backup_port] <streams_csv>"
  echo "       $0 stop <streams_csv>"
  exit 1
fi

if [[ "$CMD" == "start" && -z "$BACKUP_HOST" ]]; then
  echo "❌ backup_host manquant"
  exit 1
fi

# Profil SRT robuste (internet) : augmente buffers + NAK + TLPKTDROP
SRT_OPTS="mode=caller&transtype=live&latency=200000&rcvbuf=67108864&sndbuf=67108864&tlpktdrop=1&nakreport=1"

IFS=',' read -r -a streams <<< "$STREAMS_CSV"

for s in "${streams[@]}"; do
  s="$(echo "$s" | xargs)"
  [[ -z "$s" ]] && continue

  if [[ "$CMD" == "start" ]]; then
    PUSH_URL="srt://${BACKUP_HOST}:${BACKUP_PORT}?${SRT_OPTS}&streamid=app/${s}/stream"
    echo "▶️  Mirror start: ${s} -> ${PUSH_URL}"
    ./scripts/srt-to-srt.sh start "$s" "$PUSH_URL"
  else
    PUSH_ID="push-${s}-srt"
    echo "⏹️  Mirror stop: ${s} (id=${PUSH_ID})"
    ./scripts/srt-to-srt.sh stop "$s" "$PUSH_ID"
  fi

done

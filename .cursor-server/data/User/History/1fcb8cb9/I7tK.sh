#!/bin/bash
# Watchdog / Auto-healing (prod 24/7)
# - Redémarre automatiquement les conteneurs si DOWN/UNHEALTHY
# - Alerte Telegram (si configuré)
# - Surveille disque/RAM + streams attendus

set -euo pipefail

PROJECT_DIR="$(cd "$(dirname "$0")/.." && pwd)"
cd "$PROJECT_DIR"

# Charger un .env si présent (Telegram, overrides, etc.)
if [[ -f "$PROJECT_DIR/.env" ]]; then
  # shellcheck disable=SC1091
  set -a
  source "$PROJECT_DIR/.env"
  set +a
fi

API_URL="${OME_API_URL:-http://localhost:8081}"
API_USER="${OME_API_USER:-admin}"
API_PASS="${OME_API_PASS:-ome-iptv-2025}"

# Streams dont l'OFF doit déclencher une alerte (CSV)
# Exemple: WATCHDOG_EXPECTED_STREAMS="stream1,stream2"
# Si vide ou "none", aucune alerte stream OFF.
WATCHDOG_EXPECTED_STREAMS="${WATCHDOG_EXPECTED_STREAMS:-}"

# Seuils
DISK_WARN_PCT="${DISK_WARN_PCT:-80}"
DISK_CRIT_PCT="${DISK_CRIT_PCT:-90}"
MEM_WARN_PCT="${MEM_WARN_PCT:-85}"
MEM_CRIT_PCT="${MEM_CRIT_PCT:-95}"
CPU_WARN_PCT="${CPU_WARN_PCT:-80}"
CPU_CRIT_PCT="${CPU_CRIT_PCT:-90}"

# Anti-spam Telegram
ALERT_SUPPRESS_SECONDS="${ALERT_SUPPRESS_SECONDS:-300}"
STATE_DIR="$PROJECT_DIR/data/watchdog"
mkdir -p "$STATE_DIR" "$PROJECT_DIR/logs"
LOG_FILE="$PROJECT_DIR/logs/watchdog.log"

log() {
  echo "[$(date '+%Y-%m-%d %H:%M:%S')] $*" | tee -a "$LOG_FILE"
}

should_alert() {
  local key="$1"
  local now
  now=$(date +%s)
  local f="$STATE_DIR/alert_${key}.ts"
  if [[ -f "$f" ]]; then
    local last
    last=$(cat "$f" 2>/dev/null || echo 0)
    if (( now - last < ALERT_SUPPRESS_SECONDS )); then
      return 1
    fi
  fi
  echo "$now" > "$f"
  return 0
}

notify() {
  local msg="$1"
  if [[ -n "${TELEGRAM_BOT_TOKEN:-}" && -n "${TELEGRAM_CHAT_ID:-}" && -x "$PROJECT_DIR/scripts/notify-telegram.sh" ]]; then
    if should_alert "$(echo -n "$msg" | sha1sum | awk '{print $1}')"; then
      TELEGRAM_BOT_TOKEN="$TELEGRAM_BOT_TOKEN" TELEGRAM_CHAT_ID="$TELEGRAM_CHAT_ID" \
        "$PROJECT_DIR/scripts/notify-telegram.sh" "$msg" >/dev/null 2>&1 || true
    fi
  fi
}

container_health() {
  local name="$1"
  # retourne: running|exited + health si présent
  docker inspect -f '{{.State.Status}} {{if .State.Health}}{{.State.Health.Status}}{{end}}' "$name" 2>/dev/null || echo "missing"
}

restart_container() {
  local name="$1"
  log "🔁 Restart container: $name"
  docker restart "$name" >/dev/null
}

wait_healthy() {
  local name="$1"
  local max_seconds="${2:-60}"
  local start
  start=$(date +%s)
  while true; do
    local status
    status=$(docker inspect -f '{{if .State.Health}}{{.State.Health.Status}}{{else}}none{{end}}' "$name" 2>/dev/null || echo "missing")
    if [[ "$status" == "healthy" || "$status" == "none" ]]; then
      return 0
    fi
    local now
    now=$(date +%s)
    if (( now - start >= max_seconds )); then
      return 1
    fi
    sleep 2
  done
}

check_ome_api() {
  curl -fsS -u "${API_USER}:${API_PASS}" "${API_URL}/v1/stats/current" 2>/dev/null | grep -q '"message":"OK"'
}

check_resources() {
  local disk
  disk=$(df -P "$PROJECT_DIR" | tail -1 | awk '{print $5}' | sed 's/%//')
  local mem
  mem=$(free | awk '/Mem:/ {printf "%.0f", $3/$2*100}')
  local cpu
  # CPU% via /proc/stat (évite parsing fragile de `top`)
  local cpu_line1 cpu_line2
  cpu_line1=$(awk '/^cpu /{print $2,$3,$4,$5,$6,$7,$8}' /proc/stat)
  sleep 1
  cpu_line2=$(awk '/^cpu /{print $2,$3,$4,$5,$6,$7,$8}' /proc/stat)
  # user nice system idle iowait irq softirq
  read -r u1 n1 s1 i1 w1 q1 sq1 <<< "$cpu_line1"
  read -r u2 n2 s2 i2 w2 q2 sq2 <<< "$cpu_line2"
  local idle1=$((i1 + w1))
  local idle2=$((i2 + w2))
  local non1=$((u1 + n1 + s1 + q1 + sq1))
  local non2=$((u2 + n2 + s2 + q2 + sq2))
  local total1=$((idle1 + non1))
  local total2=$((idle2 + non2))
  local totald=$((total2 - total1))
  local idled=$((idle2 - idle1))
  if (( totald <= 0 )); then
    cpu=0
  else
    cpu=$(( (100 * (totald - idled) + totald/2) / totald ))
  fi

  if (( disk >= DISK_CRIT_PCT )); then
    log "🚨 DISK CRITIQUE: ${disk}%"
    notify "🚨 IPTV: DISK CRITIQUE ${disk}% sur $(hostname)"
  elif (( disk >= DISK_WARN_PCT )); then
    log "⚠️  DISK élevé: ${disk}%"
  else
    log "✅ Disk: ${disk}%"
  fi

  if (( mem >= MEM_CRIT_PCT )); then
    log "🚨 RAM CRITIQUE: ${mem}%"
    notify "🚨 IPTV: RAM CRITIQUE ${mem}% sur $(hostname)"
  elif (( mem >= MEM_WARN_PCT )); then
    log "⚠️  RAM élevée: ${mem}%"
  else
    log "✅ RAM: ${mem}%"
  fi

  if (( cpu >= CPU_CRIT_PCT )); then
    log "🚨 CPU CRITIQUE: ${cpu}%"
    notify "🚨 IPTV: CPU CRITIQUE ${cpu}% sur $(hostname)"
  elif (( cpu >= CPU_WARN_PCT )); then
    log "⚠️  CPU élevé: ${cpu}%"
  else
    log "✅ CPU: ${cpu}%"
  fi
}

check_expected_streams() {
  if [[ -z "$WATCHDOG_EXPECTED_STREAMS" || "$WATCHDOG_EXPECTED_STREAMS" == "none" ]]; then
    return 0
  fi

  IFS=',' read -r -a streams <<< "$WATCHDOG_EXPECTED_STREAMS"
  for s in "${streams[@]}"; do
    s="$(echo "$s" | xargs)"
    [[ -z "$s" ]] && continue

    # Statut "live": outputStreams non vide
    local st
    st=$(curl -fsS -u "${API_USER}:${API_PASS}" "${API_URL}/v1/stats/current/vhosts/app/apps/${s}" 2>/dev/null || true)
    if [[ -z "$st" ]]; then
      log "⚠️  Stream ${s}: stats indisponibles"
      continue
    fi

    if echo "$st" | grep -q '"outputStreams":\[' && ! echo "$st" | grep -q '"outputStreams":\[\]'; then
      log "✅ Stream ${s}: ON"
    else
      log "🚨 Stream ${s}: OFF"
      notify "🚨 IPTV: ${s} OFF (attendu) sur $(hostname)"
    fi
  done
}

main() {
  log "═══════════════════════════════════════════════════════════"
  log "WATCHDOG (auto-heal)"

  # 1) Ressources host
  check_resources

  # 2) Auto-heal conteneurs critiques
  for c in ome-iptv nginx-web-iptv npm-iptv; do
    local h
    h=$(container_health "$c")
    log "ℹ️  $c => $h"

    if [[ "$h" == "missing" ]]; then
      log "⚠️  Container manquant: $c"
      notify "🚨 IPTV: container manquant: $c sur $(hostname)"
      continue
    fi

    # DOWN
    if echo "$h" | grep -q '^exited\|^dead\|^created'; then
      restart_container "$c"
      if ! wait_healthy "$c" 90; then
        notify "🚨 IPTV: $c ne redevient pas healthy après restart sur $(hostname)"
      fi
      continue
    fi

    # UNHEALTHY
    if echo "$h" | grep -q 'unhealthy'; then
      restart_container "$c"
      if ! wait_healthy "$c" 90; then
        notify "🚨 IPTV: $c reste unhealthy après restart sur $(hostname)"
      fi
    fi
  done

  # 3) API OME
  if ! check_ome_api; then
    log "🚨 API OME KO => restart ome-iptv"
    notify "🚨 IPTV: API OME KO, restart OME sur $(hostname)"
    restart_container "ome-iptv"
    wait_healthy "ome-iptv" 120 || notify "🚨 IPTV: OME ne revient pas healthy après restart sur $(hostname)"
  else
    log "✅ API OME OK"
  fi

  # 4) Streams attendus
  check_expected_streams

  log "✅ Watchdog terminé"
}

main "$@"

#!/bin/bash
# Tuning kernel (UDP/SRT/IO) pour exploitation 24/7
# Usage: sudo ./scripts/tune-kernel.sh

set -euo pipefail

if [[ "$EUID" -ne 0 ]]; then
  echo "❌ Ce script doit être exécuté avec sudo"
  echo "   sudo ./scripts/tune-kernel.sh"
  exit 1
fi

CONF_FILE="/etc/sysctl.d/99-iptv-ovenmedia.conf"

cat > "$CONF_FILE" <<'EOF'
# IPTV / OvenMediaEngine - tuning production 24/7

# File descriptors
fs.file-max = 2097152

# Socket queues
net.core.somaxconn = 4096
net.core.netdev_max_backlog = 250000

# UDP buffers (SRT s'appuie sur UDP)
net.core.rmem_default = 262144
net.core.wmem_default = 262144
net.core.rmem_max = 67108864
net.core.wmem_max = 67108864
net.ipv4.udp_rmem_min = 16384
net.ipv4.udp_wmem_min = 16384

# TCP (API/HTTP) - résilience
net.ipv4.tcp_fin_timeout = 15
net.ipv4.tcp_keepalive_time = 60
net.ipv4.tcp_keepalive_intvl = 10
net.ipv4.tcp_keepalive_probes = 6

# Conntrack (utile si beaucoup de viewers et reverse proxy)
net.netfilter.nf_conntrack_max = 262144
EOF

sysctl --system

echo "✅ Tuning appliqué: $CONF_FILE"

echo "ℹ️  Recommandations complémentaires (à vérifier selon VPS):"
echo "   - Vérifier limites systemd: /etc/security/limits.conf (nofile)"
echo "   - Surveiller drops UDP: 'netstat -su' / 'ss -u -a'"

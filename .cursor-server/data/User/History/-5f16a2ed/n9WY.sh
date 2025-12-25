#!/bin/sh
cat > /config/mediamtx.yml << 'CONFIGEOF'
logLevel: info
logDestinations:
  - stdout
rtmp: true
rtmpAddress: :1935
srt: true
srtAddress: :6000
metrics: true
metricsAddress: :9997
paths:
  all:
    source: publisher
    sourceOnDemand: true
    sourceOnDemandStartTimeout: 10s
    sourceOnDemandCloseAfter: 10s
CONFIGEOF


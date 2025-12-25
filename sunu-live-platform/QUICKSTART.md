# 🚀 Guide de Démarrage Rapide

## Installation en 5 minutes

### 1. Prérequis
- Ubuntu 20.04+ VPS
- Accès root/sudo
- Domaine pointant vers le serveur (sunu-live.broadcastsnplus.com)

### 2. Installation

```bash
# Aller dans le répertoire
cd /home/ubuntu/sunu-live-platform

# Installer les dépendances
sudo ./scripts/install.sh

# Configurer SSL
sudo ./scripts/ssl.sh
# ⚠️ Modifiez l'email dans ssl.sh avant d'exécuter

# Configurer l'environnement
cp env.example .env
nano .env  # Modifiez ADMIN_PASSWORD et JWT_SECRET

# Démarrer la plateforme
docker compose up -d
```

### 3. Accès

- **Interface Admin**: https://sunu-live.broadcastsnplus.com
- **Grafana**: https://sunu-live.broadcastsnplus.com/grafana

### 4. Créer votre premier stream

1. Connectez-vous à l'interface admin
2. Allez dans "Streams" → "Nouveau Stream"
3. Configurez:
   - Nom: "Stream Principal"
   - Stream Key: "main-live"
   - Input: SRT (recommandé)
   - Template: 720p (pour bande passante limitée)
   - Outputs: HLS
4. Cliquez sur "Démarrer"

### 5. Streamer depuis OBS/Larix

#### OBS Studio (SRT)
```
Service: Custom
Server: srt://sunu-live.broadcastsnplus.com:6000?streamid=publish:main-live
```

#### Larix Broadcaster
```
Server: sunu-live.broadcastsnplus.com
Port: 6000
Stream ID: publish:main-live
```

### 6. Vérifier le stream

- **HLS Playback**: https://sunu-live.broadcastsnplus.com/hls/main-live/index.m3u8
- Testez avec VLC ou un player HLS

## Commandes utiles

```bash
# Voir les logs
docker compose logs -f

# Redémarrer un service
docker compose restart api

# Arrêter tout
docker compose down

# Redémarrer tout
docker compose restart
```

## Problèmes courants

### Le stream ne démarre pas
```bash
# Vérifier les logs FFmpeg
tail -f data/logs/ffmpeg_main-live.log

# Vérifier MediaMTX
docker compose logs mediamtx | grep main-live
```

### SSL ne fonctionne pas
```bash
# Vérifier les certificats
ls -la nginx/ssl/

# Renouveler
sudo certbot renew
```

## Support

Consultez le README.md complet pour plus de détails.


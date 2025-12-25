# 🎥 Sunu Live - Plateforme de Streaming Broadcast

Plateforme de streaming professionnelle, open-source et prête pour la production, basée sur MediaMTX, optimisée pour la diffusion TV 24/7 avec bande passante limitée.

## 📋 Table des matières

- [Fonctionnalités](#fonctionnalités)
- [Architecture](#architecture)
- [Installation](#installation)
- [Configuration](#configuration)
- [Utilisation](#utilisation)
- [Monitoring](#monitoring)
- [Dépannage](#dépannage)
- [Scaling](#scaling)

## ✨ Fonctionnalités

### Inputs
- **RTMP ingest** (port 1935)
- **SRT ingest** (port 6000) - Optimisé pour bande passante limitée (1.5-2.5 Mbps)

### Outputs
- **HLS** - Distribution web avec fallback automatique
- **SRT** - Republish pour distribution
- **RTMP** - Republish pour compatibilité

### Templates de Transcoding
- **Passthrough** - Pas de transcoding (copy)
- **720p @ 1800 kbps** - Qualité principale
- **480p @ 800 kbps** - Qualité fallback
- **ABR** - 720p + 480p (adaptive bitrate)

### Interface Admin
- Dashboard avec cartes de streams
- Gestion complète des streams (CRUD)
- **Enregistrements** - Démarrer/arrêter et télécharger les enregistrements
- Monitoring en temps réel
- Logs par stream
- Intégration Grafana

### Fallback Broadcast (TV 24/7)
- **Commutation automatique** - Basculer vers une vidéo de fallback si l'input live est perdu > 5s
- **Message personnalisé** - Affiche "Votre signal revient dans un instant by Broadcast Sénégal +221 77 724 56 54"
- **Retour automatique** - Reprendre le live dès que le signal revient
- **Continuité TV** - Aucune interruption de l'URL HLS publique

### Monitoring & Alerting
- Prometheus pour les métriques
- Grafana pour la visualisation
- Alertes automatiques (perte d'input, crash FFmpeg, CPU élevé)
- cAdvisor pour les métriques containers
- Node Exporter pour les métriques système

## 🏗️ Architecture

```
┌─────────────┐
│   Client    │ (OBS, Larix, vMix)
│   (SRT/RTMP)│
└──────┬──────┘
       │
       ▼
┌─────────────┐
│  MediaMTX    │ (Ingest & Republish)
└──────┬──────┘
       │
       ├──► FFmpeg ──► HLS (720p/480p)
       │
       ├──► SRT Republish
       │
       └──► RTMP Republish
       
┌─────────────┐
│    Nginx     │ (Reverse Proxy + HLS Delivery)
└──────┬──────┘
       │
       ├──► Admin UI (React)
       ├──► API (Node.js)
       └──► Grafana
```

### Services Docker

- **mediamtx** - Ingest RTMP/SRT
- **api** - Orchestration Node.js/TypeScript
- **admin-ui** - Interface React
- **nginx** - Reverse proxy + HLS
- **prometheus** - Métriques
- **grafana** - Visualisation
- **cadvisor** - Métriques containers
- **node-exporter** - Métriques système

## 🚀 Installation

### Prérequis

- Ubuntu 20.04+ (VPS recommandé)
- 2+ CPU cores
- 4GB+ RAM
- 50GB+ espace disque
- Accès root/sudo

### Installation automatique

```bash
# Clone ou téléchargez le projet
cd /home/ubuntu/sunu-live-platform

# Exécutez le script d'installation
sudo ./scripts/install.sh
```

Le script installe:
- Docker & Docker Compose
- Dépendances système
- Configuration du pare-feu
- Structure de répertoires

### Configuration SSL

```bash
# Configurez SSL avec Let's Encrypt
sudo ./scripts/ssl.sh
```

**Important**: Modifiez l'adresse email dans `scripts/ssl.sh` avant l'exécution.

### Configuration

1. Copiez le fichier d'exemple:
```bash
cp env.example .env
```

2. Modifiez `.env` avec vos paramètres:
```env
ADMIN_USER=admin
ADMIN_PASSWORD=votre_mot_de_passe_securise
JWT_SECRET=votre_secret_jwt_aleatoire
DOMAIN=sunu-live.broadcastsnplus.com
```

### Déploiement

```bash
# Démarrez tous les services
docker compose up -d

# Vérifiez le statut
docker compose ps

# Consultez les logs
docker compose logs -f
```

## ⚙️ Configuration

### MediaMTX

Le fichier `mediamtx.yml` configure:
- RTMP sur le port 1935
- SRT sur le port 6000 (ingest) et 7000 (output)
- Paths dynamiques pour les streams

### Nginx

Configuration dans `nginx/conf.d/default.conf`:
- Reverse proxy pour l'API et l'UI
- Distribution HLS avec CORS
- Support WebSocket
- TLS/SSL

### Templates FFmpeg

Les templates sont définis dans `api/src/services/ffmpeg.ts`:

- **720p**: Optimisé pour bande passante limitée (1800 kbps)
- **480p**: Fallback qualité (800 kbps)
- **ABR**: Génère les deux qualités simultanément

## 📱 Utilisation

### Accès à l'interface

1. Ouvrez votre navigateur: `https://sunu-live.broadcastsnplus.com`
2. Connectez-vous avec les identifiants configurés dans `.env`
3. Créez votre premier stream dans la section "Streams"

### Configuration d'un Stream

1. **Nom**: Nom descriptif du stream
2. **Stream Key**: Identifiant unique (ex: `main-live`)
3. **Input Type**: SRT (recommandé) ou RTMP
4. **Template**: Choisissez selon votre bande passante
5. **Outputs**: Sélectionnez HLS (obligatoire), SRT, RTMP
6. **Auto-restart**: Activez pour redémarrage automatique

### URLs d'Ingest

#### SRT (Recommandé pour bande passante limitée)

**OBS Studio:**
```
URL: srt://sunu-live.broadcastsnplus.com:6000?streamid=publish:VOTRE_STREAM_KEY
```

**Larix Broadcaster (iOS/Android):**
```
Server: sunu-live.broadcastsnplus.com
Port: 6000
Stream ID: publish:VOTRE_STREAM_KEY
```

**vMix:**
```
Output: SRT
Address: sunu-live.broadcastsnplus.com:6000
Stream ID: publish:VOTRE_STREAM_KEY
```

#### RTMP

**OBS Studio:**
```
Server: rtmp://sunu-live.broadcastsnplus.com:1935
Stream Key: VOTRE_STREAM_KEY
```

**Larix Broadcaster:**
```
Server: sunu-live.broadcastsnplus.com
Port: 1935
Stream Key: VOTRE_STREAM_KEY
```

### URLs de Playback

#### HLS

**720p (si template ABR):**
```
https://sunu-live.broadcastsnplus.com/hls/VOTRE_STREAM_KEY/720p.m3u8
```

**480p (si template ABR):**
```
https://sunu-live.broadcastsnplus.com/hls/VOTRE_STREAM_KEY/480p.m3u8
```

**Standard:**
```
https://sunu-live.broadcastsnplus.com/hls/VOTRE_STREAM_KEY/index.m3u8
```

#### SRT

```
srt://sunu-live.broadcastsnplus.com:7000/VOTRE_STREAM_KEY?streamid=play:VOTRE_STREAM_KEY
```

#### RTMP

```
rtmp://sunu-live.broadcastsnplus.com:1935/republish/VOTRE_STREAM_KEY
```

### Exemples de Players

#### Video.js (HTML5)

```html
<video-js
  id="player"
  class="vjs-default-skin"
  controls
  preload="auto"
  data-setup='{}'>
  <source src="https://sunu-live.broadcastsnplus.com/hls/VOTRE_STREAM_KEY/index.m3u8" type="application/x-mpegURL">
</video-js>
<script src="https://vjs.zencdn.net/8.5.2/video.min.js"></script>
<script src="https://cdn.jsdelivr.net/npm/@videojs/http-streaming@latest/dist/videojs-http-streaming.min.js"></script>
```

#### HLS.js

```html
<video id="video"></video>
<script src="https://cdn.jsdelivr.net/npm/hls.js@latest"></script>
<script>
  const video = document.getElementById('video');
  const videoSrc = 'https://sunu-live.broadcastsnplus.com/hls/VOTRE_STREAM_KEY/index.m3u8';
  
  if (Hls.isSupported()) {
    const hls = new Hls();
    hls.loadSource(videoSrc);
    hls.attachMedia(video);
  } else if (video.canPlayType('application/vnd.apple.mpegurl')) {
    video.src = videoSrc;
  }
</script>
```

## 📊 Monitoring

### Grafana

Accédez à Grafana via l'interface admin (section Monitoring) ou directement:
```
https://sunu-live.broadcastsnplus.com/grafana
```

**Dashboards disponibles:**
- Server Health (CPU, RAM, Disk)
- FFmpeg Load
- Stream Status
- Network Traffic

### Prometheus

Métriques disponibles sur:
```
http://localhost:9090
```

### Alertes

Les alertes sont configurées dans `prometheus/alerts.yml`:
- Stream input perdu > 5s
- FFmpeg crash
- CPU > 85%
- Pas de sortie HLS > 10s
- Mémoire > 90%
- Espace disque < 10%

## 🔧 Dépannage

### Stream ne démarre pas

1. Vérifiez les logs:
```bash
docker compose logs api
docker compose logs mediamtx
```

2. Vérifiez que MediaMTX reçoit l'input:
```bash
docker compose logs mediamtx | grep "path"
```

3. Vérifiez les logs FFmpeg:
```bash
tail -f data/logs/ffmpeg_VOTRE_STREAM_KEY.log
```

### HLS ne se génère pas

1. Vérifiez que le répertoire existe:
```bash
ls -la data/hls/VOTRE_STREAM_KEY/
```

2. Vérifiez les permissions:
```bash
chmod -R 755 data/hls
```

3. Vérifiez que FFmpeg tourne:
```bash
docker compose exec api ps aux | grep ffmpeg
```

### Problèmes de bande passante

Pour une bande passante limitée (1.5-2.5 Mbps):
- Utilisez **SRT** comme input (meilleure gestion de la perte de paquets)
- Utilisez le template **720p** (1800 kbps) ou **480p** (800 kbps)
- Évitez le template **ABR** si la bande passante est très limitée
- Activez **auto-restart** pour récupération automatique

### Problèmes SSL

1. Vérifiez que les certificats existent:
```bash
ls -la nginx/ssl/
```

2. Renouvelez manuellement si nécessaire:
```bash
sudo certbot renew
```

### Redémarrer un service

```bash
# Redémarrer un service spécifique
docker compose restart api

# Redémarrer tous les services
docker compose restart
```

### Voir les logs en temps réel

```bash
# Tous les services
docker compose logs -f

# Service spécifique
docker compose logs -f api
docker compose logs -f mediamtx
```

## 📈 Scaling

### Optimisations pour la production

1. **Ressources système:**
   - CPU: 4+ cores recommandés pour transcoding
   - RAM: 8GB+ pour plusieurs streams simultanés
   - Disque: SSD recommandé pour HLS

2. **FFmpeg:**
   - Ajustez les presets dans `api/src/services/ffmpeg.ts`
   - Utilisez `veryfast` pour faible latence
   - Réduisez `hls_time` pour latence plus faible (augmente la charge)

3. **Nginx:**
   - Augmentez `worker_processes` dans `nginx/nginx.conf`
   - Ajustez `worker_connections` selon la charge

4. **Base de données:**
   - SQLite par défaut (suffisant pour < 100 streams)
   - Pour plus de streams, migrez vers PostgreSQL

### Scaling horizontal

Pour plusieurs serveurs:
1. Utilisez un load balancer (HAProxy, Nginx)
2. Partagez le répertoire HLS via NFS ou S3
3. Utilisez une base de données centralisée (PostgreSQL)
4. Configurez MediaMTX en cluster (nécessite configuration avancée)

## 🔐 Sécurité

### Recommandations

1. **Changez tous les mots de passe** dans `.env`
2. **Utilisez des secrets forts** pour JWT_SECRET
3. **Activez le pare-feu** (déjà configuré par `install.sh`)
4. **Limitez l'accès SSH** (clés uniquement)
5. **Surveillez les logs** régulièrement
6. **Mettez à jour régulièrement** Docker et les images

### SRT Passphrase

Pour sécuriser les streams SRT, configurez un passphrase dans l'interface admin lors de la création du stream.

## 📝 API Documentation

### Authentification

Toutes les routes (sauf `/api/auth/login`) nécessitent un token JWT:

```bash
Authorization: Bearer YOUR_JWT_TOKEN
```

### Endpoints

#### POST /api/auth/login
```json
{
  "username": "admin",
  "password": "password"
}
```

#### GET /api/streams
Liste tous les streams

#### POST /api/streams
Crée un nouveau stream
```json
{
  "streamKey": "main-live",
  "name": "Stream Principal",
  "inputType": "srt",
  "outputTypes": ["hls"],
  "template": "720p",
  "enabled": true,
  "autoRestart": true
}
```

#### PUT /api/streams/:id
Met à jour un stream

#### DELETE /api/streams/:id
Supprime un stream

#### POST /api/streams/:id/start
Démarre un stream

#### POST /api/streams/:id/stop
Arrête un stream

#### GET /api/streams/:id/status
Récupère le statut et les URLs d'un stream

#### GET /api/streams/:id/logs
Récupère les logs d'un stream

#### POST /api/streams/:id/record/start
Démarre l'enregistrement d'un stream

#### POST /api/streams/:id/record/stop
Arrête l'enregistrement d'un stream

#### GET /api/streams/:id/recordings
Liste tous les enregistrements d'un stream

#### GET /api/streams/:id/recordings/:filename
Télécharge un enregistrement

#### DELETE /api/streams/:id/recordings/:filename
Supprime un enregistrement

## 🛠️ Maintenance

### Sauvegarde

```bash
# Sauvegarder la base de données
cp data/db/streams.db backups/streams_$(date +%Y%m%d).db

# Sauvegarder la configuration
tar -czf backups/config_$(date +%Y%m%d).tar.gz \
  mediamtx.yml \
  nginx/ \
  prometheus/ \
  grafana/ \
  .env
```

### Mise à jour

```bash
# Arrêter les services
docker compose down

# Mettre à jour les images
docker compose pull

# Redémarrer
docker compose up -d
```

### Nettoyage

```bash
# Nettoyer les anciens segments HLS (automatique)
# Les segments sont supprimés automatiquement après 5 segments

# Nettoyer les logs anciens
find data/logs -name "*.log" -mtime +30 -delete

# Nettoyer Docker
docker system prune -a
```

## 📄 Licence

Ce projet est open-source et libre d'utilisation pour usage commercial et non-commercial.

## 🎯 Fonctionnalités Avancées

### Fallback Broadcast - Détails Techniques

Le système de fallback utilise un **watchdog timer** qui surveille les paquets reçus:

1. **Détection de perte de signal**:
   - Le watchdog vérifie toutes les 5 secondes
   - Si aucun paquet n'est reçu pendant 5+ secondes en mode LIVE → bascule vers FALLBACK
   - FFmpeg est redémarré avec la vidéo de fallback en boucle

2. **Détection de retour du signal**:
   - En mode FALLBACK, le système vérifie périodiquement si l'input live est disponible
   - Utilise `ffprobe` pour tester la disponibilité de l'input
   - Si disponible → bascule automatiquement vers LIVE

3. **Logs de commutation**:
   ```
   [FFmpeg main-live] No packets for 5s, switching to FALLBACK
   [FFmpeg main-live] LIVE → FALLBACK: Restarting with fallback video
   [FFmpeg main-live] Live input restored, switching back to LIVE
   [FFmpeg main-live] FALLBACK → LIVE: Restarting with live input
   ```

### Enregistrements - Détails Techniques

1. **Processus FFmpeg séparé**:
   - Chaque enregistrement utilise un processus FFmpeg indépendant
   - Lit directement depuis MediaMTX (même source que le stream HLS)
   - N'interfère pas avec le stream principal

2. **Gestion des fichiers**:
   - Format: MP4 avec faststart pour lecture web optimale
   - Nommage: Timestamp au démarrage de l'enregistrement
   - Stockage: Un répertoire par streamKey

3. **API Endpoints**:
   - `POST /api/streams/:id/record/start` - Démarrer l'enregistrement
   - `POST /api/streams/:id/record/stop` - Arrêter l'enregistrement
   - `GET /api/streams/:id/recordings` - Lister les enregistrements
   - `GET /api/streams/:id/recordings/:filename` - Télécharger
   - `DELETE /api/streams/:id/recordings/:filename` - Supprimer

4. **Sécurité**:
   - Tous les endpoints nécessitent une authentification JWT
   - Protection path traversal (validation des noms de fichiers)
   - Logs d'audit pour toutes les actions

## 🤝 Support

Pour toute question ou problème:
1. Consultez les logs: `docker compose logs`
2. Vérifiez la section Dépannage
3. Consultez la documentation MediaMTX: https://github.com/bluenviron/mediamtx

## 🎯 Roadmap

- [x] DVR (enregistrement) ✅
- [x] Fallback Broadcast (TV 24/7) ✅
- [ ] Support WebRTC
- [ ] Multi-serveur avec synchronisation
- [ ] API GraphQL
- [ ] Webhooks pour événements
- [ ] Support DASH
- [ ] Analytics avancés

---

**Développé pour la stabilité 24/7 et optimisé pour la bande passante limitée** 🚀


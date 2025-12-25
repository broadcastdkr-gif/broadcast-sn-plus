# WebTV Pro - Documentation Complète

Architecture professionnelle de streaming avec **OvenMediaEngine** et **ErsatzTV** pour une WebTV 24/7 avec latence ultra-faible et Adaptive Bitrate.

## 🏗️ Architecture

```
┌─────────────────┐
│  OBS Studio     │  ──SRT──>  ┌──────────────────┐
│  (Source Direct)│             │                  │
└─────────────────┘             │  OvenMediaEngine │
                                │  (Transcodage)   │
┌─────────────────┐             │                  │
│  ErsatzTV       │  ──RTMP──>  │                  │
│  (Playout 24/7) │             └────────┬─────────┘
└─────────────────┘                      │
                                         │
                                         │ HLS/LL-HLS
                                         ▼
                                ┌──────────────────┐
                                │   Nginx Proxy    │
                                └────────┬─────────┘
                                         │
                                         │
                                         ▼
                                ┌──────────────────┐
                                │  Spectateurs     │
                                │  (Web/Mobile)    │
                                └──────────────────┘
```

## 📦 Composants

### 1. OvenMediaEngine (OME)
- **Rôle** : Serveur de streaming principal
- **Fonctionnalités** :
  - Réception de flux SRT (depuis OBS)
  - Réception de flux RTMP (depuis ErsatzTV)
  - Transcodage Adaptive Bitrate (1080p/720p/480p/360p)
  - Diffusion HLS/LL-HLS (latence < 1 seconde)
  - Diffusion WebRTC (optionnel)
- **Ports** :
  - `9998` : SRT (entrée)
  - `1935` : RTMP (entrée)
  - `80` : HLS/LL-HLS (sortie)
  - `3333` : WebRTC (optionnel)

### 2. ErsatzTV
- **Rôle** : Playout et automation 24/7
- **Fonctionnalités** :
  - Grille de programmes visuelle
  - Lecture automatique de fichiers vidéo
  - Insertion de publicités
  - Basculement automatique entre playout et direct
- **Port** : `8409` (interface web)

### 3. Nginx
- **Rôle** : Reverse proxy et serveur web
- **Fonctionnalités** :
  - Proxy vers OvenMediaEngine
  - Cache pour segments HLS
  - Serveur web pour le lecteur vidéo
- **Ports** : `80` (HTTP), `443` (HTTPS)

## 🚀 Installation

### Prérequis VPS

- **CPU** : 4 vCPU minimum (CPU Optimized recommandé)
- **RAM** : 8 Go minimum
- **Disque** : SSD NVMe (pour lecture fluide des fichiers)
- **OS** : Ubuntu 22.04 ou 24.04 LTS
- **Bande passante** : Selon votre audience (1 Mbps par spectateur)

### Installation automatique

```bash
cd /home/ubuntu
chmod +x webtv-pro/install-webtv-pro.sh
./webtv-pro/install-webtv-pro.sh
```

### Installation manuelle

```bash
cd /home/ubuntu/webtv-pro

# Créer le fichier .env
cp .env.example .env
nano .env  # Modifiez selon vos besoins

# Démarrer les services
docker compose up -d

# Vérifier les logs
docker compose logs -f
```

## ⚙️ Configuration

### 1. Configuration OvenMediaEngine

Le fichier principal est `ome/conf/Server.xml`. Les paramètres importants :

- **SRT Port** : `9998` (pour recevoir depuis OBS)
- **RTMP Port** : `1935` (pour recevoir depuis ErsatzTV)
- **HLS Port** : `80` (pour la diffusion)

Pour modifier la configuration :

```bash
nano webtv-pro/ome/conf/Server.xml
docker compose restart ovenmediaengine
```

### 2. Configuration ErsatzTV

1. Accédez à l'interface : `http://VOTRE_IP:8409`
2. Créez un compte administrateur
3. Configurez les sources :
   - **Collections** : Ajoutez vos fichiers vidéo
   - **Channels** : Créez vos chaînes
   - **Schedules** : Créez votre grille de programmes
4. Configurez la sortie RTMP vers OvenMediaEngine :
   - **Stream URL** : `rtmp://localhost:1935/app/stream`
   - **Stream Key** : `stream` (ou selon votre configuration OME)

### 3. Configuration OBS Studio (Source Direct)

Pour envoyer votre flux en direct depuis OBS :

1. Ouvrez OBS Studio
2. Allez dans **Paramètres** → **Stream**
3. **Service** : Personnalisé
4. **Serveur** : `srt://VOTRE_IP:9998`
5. **Clé de diffusion** : `stream` (ou selon votre configuration)
6. **Protocole** : SRT

**Paramètres SRT recommandés :**
- **Latency** : 2000 ms
- **Encryption** : 16 (AES-128)
- **Passphrase** : (optionnel, pour sécuriser)

### 4. Configuration du lecteur web

Le lecteur est accessible à : `http://VOTRE_IP/player`

Pour intégrer le lecteur sur votre site :

```html
<script src="https://cdn.jsdelivr.net/npm/ovenplayer/dist/ovenplayer.js"></script>
<div id="player"></div>
<script>
    const player = OvenPlayer.create('player', {
        sources: [{
            type: 'llhls',
            file: 'http://VOTRE_IP/app/stream/playlist.m3u8'
        }],
        autoStart: true
    });
</script>
```

## 📡 Flux de données

### Scénario 1 : Direct (OBS → OME → Spectateurs)

1. OBS Studio envoie le flux en **SRT** vers `srt://VOTRE_IP:9998`
2. OvenMediaEngine reçoit le flux et le transcode (ABR)
3. OME génère des segments HLS/LL-HLS
4. Les spectateurs accèdent à `http://VOTRE_IP/app/stream/playlist.m3u8`

### Scénario 2 : Playout 24/7 (ErsatzTV → OME → Spectateurs)

1. ErsatzTV lit les fichiers vidéo selon la grille
2. ErsatzTV envoie le flux en **RTMP** vers `rtmp://localhost:1935/app/stream`
3. OvenMediaEngine reçoit, transcode et diffuse en HLS
4. Les spectateurs accèdent au même URL HLS

### Scénario 3 : Basculement automatique

ErsatzTV peut être configuré pour :
- Détecter quand un flux direct arrive
- Basculer automatiquement du playout vers le direct
- Revenir au playout quand le direct s'arrête

## 🔧 Commandes utiles

### Gestion des services

```bash
cd /home/ubuntu/webtv-pro

# Démarrer
docker compose up -d

# Arrêter
docker compose down

# Redémarrer
docker compose restart

# Voir les logs
docker compose logs -f

# Logs d'un service spécifique
docker compose logs -f ovenmediaengine
docker compose logs -f ersatztv
```

### Vérification du statut

```bash
# Statut des conteneurs
docker compose ps

# Utilisation des ressources
docker stats

# Vérifier les ports
sudo netstat -tuln | grep -E ':(80|1935|3333|8409|9998)'
```

### Accès aux services

```bash
# API OvenMediaEngine (statistiques)
curl http://localhost:8080/v1/stats/current

# Interface ErsatzTV
curl http://localhost:8409/api/status
```

## 🎬 Utilisation

### Ajouter des fichiers vidéo pour le playout

```bash
# Copier vos fichiers dans le répertoire media
cp /chemin/vers/vos/videos/*.mp4 /home/ubuntu/webtv-pro/ersatztv/media/

# Les fichiers seront visibles dans ErsatzTV après un scan
```

### Créer une grille de programmes

1. Connectez-vous à ErsatzTV : `http://VOTRE_IP:8409`
2. Allez dans **Collections** → Créez une collection avec vos vidéos
3. Allez dans **Schedules** → Créez un programme
4. Ajoutez des blocs de contenu (vidéos, publicités, etc.)
5. Activez le programme

### Monitoring

```bash
# Logs en temps réel
docker compose logs -f

# Statistiques OME
watch -n 2 'curl -s http://localhost:8080/v1/stats/current | jq'

# Utilisation disque
df -h /home/ubuntu/webtv-pro
```

## 🔒 Sécurité

### 1. Firewall

```bash
# Autoriser uniquement les ports nécessaires
sudo ufw allow 80/tcp
sudo ufw allow 443/tcp
sudo ufw allow 9998/udp  # SRT
sudo ufw allow 1935/tcp  # RTMP
sudo ufw enable
```

### 2. HTTPS (Let's Encrypt)

```bash
# Installer Certbot
sudo apt install certbot python3-certbot-nginx

# Générer le certificat
sudo certbot --nginx -d votre-domaine.com

# Le certificat sera automatiquement renouvelé
```

### 3. Authentification SRT

Dans `ome/conf/Server.xml`, vous pouvez configurer l'authentification SRT avec une passphrase.

### 4. Sécuriser ErsatzTV

Changez le mot de passe par défaut dans l'interface ErsatzTV.

## 🐛 Dépannage

### Le flux ne démarre pas

1. Vérifiez les logs :
   ```bash
   docker compose logs ovenmediaengine
   ```

2. Vérifiez que les ports sont ouverts :
   ```bash
   sudo netstat -tuln | grep 9998
   ```

3. Testez la connexion SRT depuis OBS avec les logs OME ouverts

### ErsatzTV ne se connecte pas à OME

1. Vérifiez que OME est démarré :
   ```bash
   docker compose ps
   ```

2. Testez la connexion RTMP :
   ```bash
   ffmpeg -re -i test.mp4 -c copy -f flv rtmp://localhost:1935/app/stream
   ```

3. Vérifiez les logs :
   ```bash
   docker compose logs ersatztv
   ```

### Latence élevée

1. Vérifiez que vous utilisez **LL-HLS** (Low Latency HLS) et non HLS classique
2. Réduisez la latence SRT dans OBS (2000ms → 1000ms)
3. Vérifiez la configuration OME : `SegmentDuration` doit être à `1` pour LL-HLS

### Problèmes de transcodage

1. Vérifiez les ressources CPU :
   ```bash
   docker stats
   ```

2. Réduisez le nombre de qualités dans la configuration OME
3. Utilisez un VPS avec plus de CPU

## 📊 Optimisation

### Performance

- **CPU** : Le transcodage est très gourmand. Pour 100 spectateurs simultanés, prévoyez 8+ vCPU
- **RAM** : 2 Go par qualité de transcodage active
- **Disque** : SSD NVMe pour les fichiers vidéo du playout
- **Réseau** : 1 Mbps par spectateur (ex: 100 spectateurs = 100 Mbps)

### Qualité vidéo

Dans la configuration OME, vous pouvez définir plusieurs profils de transcodage :

```xml
<Encoders>
    <VPU>false</VPU>
    <Software>
        <H264>
            <Preset>veryfast</Preset>
            <Profile>baseline</Profile>
        </H264>
    </Software>
</Encoders>
```

## 📚 Ressources

- **OvenMediaEngine** : https://github.com/AirenSoft/OvenMediaEngine
- **ErsatzTV** : https://github.com/jasongdove/ErsatzTV
- **OvenPlayer** : https://github.com/AirenSoft/OvenPlayer
- **Documentation SRT** : https://www.srtalliance.org/

## 🆘 Support

En cas de problème :

1. Consultez les logs : `docker compose logs -f`
2. Vérifiez la documentation officielle
3. Vérifiez les issues GitHub des projets

---

**Bonne diffusion ! 📺**

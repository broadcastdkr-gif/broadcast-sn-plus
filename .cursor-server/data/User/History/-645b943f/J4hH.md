# 🎥 OvenMediaEngine - Serveur de Streaming Live

Serveur de streaming professionnel auto-hébergé avec support multi-streams (10 streams simultanés).

## 🚀 Démarrage Rapide

### Installation et lancement

```bash
# Exécutez le script d'installation
chmod +x install.sh
./install.sh

# Ou manuellement
docker compose up -d
```

### Vérification

```bash
# Vérifier que le conteneur est démarré
docker ps

# Voir les logs
docker compose logs -f
```

## 📡 URLs de Streaming pour vos Clients

### RTMP (Port 1935)

Remplacez `VOTRE_IP` par l'adresse IP de votre serveur.

| Stream | URL RTMP | Clé |
|--------|----------|-----|
| stream1 | `rtmp://VOTRE_IP:1935/stream1/stream` | (aucune) |
| stream2 | `rtmp://VOTRE_IP:1935/stream2/stream` | (aucune) |
| stream3 | `rtmp://VOTRE_IP:1935/stream3/stream` | (aucune) |
| stream4 | `rtmp://VOTRE_IP:1935/stream4/stream` | (aucune) |
| stream5 | `rtmp://VOTRE_IP:1935/stream5/stream` | (aucune) |
| stream6 | `rtmp://VOTRE_IP:1935/stream6/stream` | (aucune) |
| stream7 | `rtmp://VOTRE_IP:1935/stream7/stream` | (aucune) |
| stream8 | `rtmp://VOTRE_IP:1935/stream8/stream` | (aucune) |
| stream9 | `rtmp://VOTRE_IP:1935/stream9/stream` | (aucune) |
| stream10 | `rtmp://VOTRE_IP:1935/stream10/stream` | (aucune) |

### SRT (Port 9000/UDP)

| Stream | URL SRT | StreamID |
|--------|---------|----------|
| stream1 | `srt://VOTRE_IP:9000` | `live/stream1/stream` |
| stream2 | `srt://VOTRE_IP:9000` | `live/stream2/stream` |
| stream3 | `srt://VOTRE_IP:9000` | `live/stream3/stream` |
| stream4 | `srt://VOTRE_IP:9000` | `live/stream4/stream` |
| stream5 | `srt://VOTRE_IP:9000` | `live/stream5/stream` |
| stream6 | `srt://VOTRE_IP:9000` | `live/stream6/stream` |
| stream7 | `srt://VOTRE_IP:9000` | `live/stream7/stream` |
| stream8 | `srt://VOTRE_IP:9000` | `live/stream8/stream` |
| stream9 | `srt://VOTRE_IP:9000` | `live/stream9/stream` |
| stream10 | `srt://VOTRE_IP:9000` | `live/stream10/stream` |

## 🌐 Interface Web d'Administration

**URL de l'interface :** `http://VOTRE_IP:8080`

✅ **Interface graphique disponible !** Une interface web moderne et intuitive est maintenant accessible pour gérer votre serveur OvenMediaEngine.

### Accès à l'interface

1. **Ouvrez votre navigateur** et allez sur : `http://VOTRE_IP:8080`
2. Vous verrez une **interface graphique** avec :
   - 📊 Dashboard avec statistiques
   - 📡 Liste de tous les endpoints API
   - 🔘 Boutons pour tester chaque endpoint directement
   - 📋 Informations sur vos 10 streams configurés
   - 📖 Instructions d'utilisation

### Authentification API

Pour utiliser les endpoints API (via l'interface ou directement), l'authentification est requise :

- **Username :** `admin`
- **Password :** `ome-live-token-2025`

### Endpoints API principaux :

1. **Statistiques globales :**
   ```
   GET http://VOTRE_IP:8080/v1/stats/current
   ```

2. **Liste des VirtualHosts :**
   ```
   GET http://VOTRE_IP:8080/v1/vhosts
   ```

3. **Liste des applications :**
   ```
   GET http://VOTRE_IP:8080/v1/vhosts/live/apps
   ```

4. **Statistiques d'une application :**
   ```
   GET http://VOTRE_IP:8080/v1/stats/current/vhosts/live/apps/stream1
   ```

### Utiliser l'API avec curl

```bash
# Statistiques globales
curl -u "admin:ome-live-token-2025" http://VOTRE_IP:8080/v1/stats/current

# Liste des VirtualHosts
curl -u "admin:ome-live-token-2025" http://VOTRE_IP:8080/v1/vhosts

# Liste des applications
curl -u "admin:ome-live-token-2025" http://VOTRE_IP:8080/v1/vhosts/live/apps
```

### Architecture

- **Nginx** : Sert l'interface web sur le port **8080**
- **OvenMediaEngine** : API REST sur le port **8081** (proxifiée via Nginx)
- Les requêtes vers `/v1/` sont automatiquement redirigées vers l'API OME

📖 **Consultez `API-ENDPOINTS.md` pour la liste complète des endpoints.**

## 📺 URLs de Lecture (HLS/LL-HLS)

Une fois qu'un stream est actif, il est accessible via :

**LL-HLS (Low Latency)** :
- `http://VOTRE_IP:3333/stream1/stream/llhls.m3u8`
- `http://VOTRE_IP:3333/stream2/stream/llhls.m3u8`
- ... (remplacez stream1 par stream2, stream3, etc.)

**HLS Standard** :
- `http://VOTRE_IP:3333/stream1/stream/playlist.m3u8`
- `http://VOTRE_IP:3333/stream2/stream/playlist.m3u8`
- ... (remplacez stream1 par stream2, stream3, etc.)

## ⚙️ Activation/Désactivation des Destinations

### Méthode 1 : Via le fichier de configuration (Recommandé)

1. Éditez `conf/Server.xml`
2. Pour chaque application, trouvez la section `<Publishers>`
3. Décommentez les blocs `<Push>` que vous voulez activer
4. Remplissez les clés de streaming :
   - **YouTube** : `rtmp://a.rtmp.youtube.com/live2` + votre clé YouTube
   - **Facebook** : `rtmp://live-api-s.facebook.com:80/rtmp` + votre clé Facebook
   - **Twitch** : `rtmp://live.twitch.tv/app` + votre clé Twitch
   - **TikTok** : `rtmp://live.tiktok.com/live` + votre clé TikTok
   - **Custom RTMP** : Votre URL RTMP personnalisée
   - **Custom SRT** : Votre URL SRT personnalisée

5. Redémarrez le conteneur :
```bash
docker compose restart
```

### Exemple de configuration activée

```xml
<Publishers>
    <LLHLS><OriginMode>true</OriginMode></LLHLS>
    
    <!-- YouTube activé -->
    <Push>
        <StreamKey>VOTRE_CLE_YOUTUBE_ICI</StreamKey>
        <Url>rtmp://a.rtmp.youtube.com/live2</Url>
        <Protocol>rtmp</Protocol>
        <StreamName>YouTube</StreamName>
    </Push>
    
    <!-- Facebook activé -->
    <Push>
        <StreamKey>VOTRE_CLE_FACEBOOK_ICI</StreamKey>
        <Url>rtmp://live-api-s.facebook.com:80/rtmp</Url>
        <Protocol>rtmp</Protocol>
        <StreamName>Facebook</StreamName>
    </Push>
</Publishers>
```

> **Note :** DASH n'est pas activé par défaut dans cette configuration. Seul LL-HLS est activé pour une meilleure compatibilité.

## 🔒 HTTPS + Domaine + Authentification (Bonus)

### Option 1 : Nginx Proxy Manager (Recommandé - Interface graphique)

1. Installez Nginx Proxy Manager :
```bash
docker run -d \
  --name nginx-proxy-manager \
  -p 80:80 -p 443:443 -p 81:81 \
  -v nginx-proxy-data:/data \
  -v nginx-proxy-ssl:/etc/letsencrypt \
  --restart unless-stopped \
  jc21/nginx-proxy-manager:latest
```

2. Accédez à `http://VOTRE_IP:81`
3. Créez un nouveau proxy host :
   - Domain Names : `stream.votredomaine.com`
   - Forward Hostname/IP : `VOTRE_IP`
   - Forward Hostname/IP : `VOTRE_IP`
   - Forward Port : `8080` (interface web)
   - Activez SSL avec Let's Encrypt
   - Activez SSL avec Let's Encrypt
   - Ajoutez une authentification basique (onglet Access List)

### Option 2 : Traefik (Avancé)

Ajoutez ce service à votre `docker-compose.yml` :

```yaml
  traefik:
    image: traefik:v2.10
    container_name: traefik
    restart: unless-stopped
    network_mode: host
    volumes:
      - /var/run/docker.sock:/var/run/docker.sock:ro
      - ./traefik:/etc/traefik
    command:
      - --api.insecure=true
      - --providers.docker=true
      - --entrypoints.web.address=:80
      - --entrypoints.websecure.address=:443
      - --certificatesresolvers.letsencrypt.acme.tlschallenge=true
      - --certificatesresolvers.letsencrypt.acme.email=votre@email.com
      - --certificatesresolvers.letsencrypt.acme.storage=/etc/traefik/acme.json
```

### Option 3 : Nginx simple avec Let's Encrypt

1. Installez Certbot :
```bash
sudo apt update
sudo apt install certbot python3-certbot-nginx nginx
```

2. Configurez Nginx pour proxy vers OME :
```nginx
server {
    listen 80;
    server_name stream.votredomaine.com;
    
    location / {
        proxy_pass http://localhost:8080;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
    }
    
    # Authentification basique
    auth_basic "Accès restreint";
    auth_basic_user_file /etc/nginx/.htpasswd;
}
```

3. Obtenez un certificat SSL :
```bash
sudo certbot --nginx -d stream.votredomaine.com
```

## 🔧 Commandes Utiles

```bash
# Démarrer les services
docker compose up -d

# Arrêter les services
docker compose down

# Voir les logs
docker compose logs -f

# Redémarrer
docker compose restart

# Voir les stats (avec authentification)
curl -u "admin:ome-live-token-2025" http://localhost:8080/v1/stats/current

# Accéder à l'interface web
# Ouvrez http://VOTRE_IP:8080 dans votre navigateur
```

## 📊 Ports Utilisés

| Port | Protocole | Service |
|------|-----------|---------|
| 1935 | TCP | RTMP (ingest) |
| 9000 | UDP | SRT (ingest) |
| 8080 | TCP | Interface Web (Nginx) + API (proxy) |
| 8081 | TCP | API OvenMediaEngine (interne) |
| 3333 | TCP | LL-HLS / WebRTC (lecture) |
| 3334 | TCP | LL-HLS / WebRTC TLS (lecture) |
| 3478 | TCP | WebRTC TURN |
| 10000-10010 | UDP | WebRTC ICE Candidates |

## 🛠️ Dépannage

### Le stream ne démarre pas

1. Vérifiez les logs : `docker compose logs -f`
2. Vérifiez que le port est ouvert dans le firewall
3. Testez la connexion depuis OBS avec les logs ouverts

### L'interface web n'est pas accessible

1. Vérifiez que les conteneurs sont démarrés : `docker compose ps`
2. Vérifiez les logs :
   ```bash
   docker compose logs nginx
   docker compose logs ovenmediaengine
   ```
3. Testez l'interface web : Ouvrez `http://VOTRE_IP:8080` dans votre navigateur
4. Testez l'API directement :
   ```bash
   curl -u "admin:ome-live-token-2025" http://localhost:8080/v1/stats/current
   ```
5. Si vous obtenez une erreur 404 sur `/`, c'est normal - l'interface est maintenant disponible sur `/`

### Les destinations externes ne fonctionnent pas

1. Vérifiez que vous avez bien décommenté les blocs `<Push>`
2. Vérifiez que les clés de streaming sont correctes
3. Redémarrez après modification : `docker compose restart`

## 📝 Notes

- Les streams sont persistants (redémarrage automatique)
- Timezone configuré : Europe/Paris
- Tous les logs sont dans `./logs/`
- Les enregistrements sont dans `./record/`
- **Interface web** : Accessible sur le port 8080 avec une interface graphique moderne
- **API** : Accessible via le proxy Nginx sur le port 8080 (routes `/v1/`) ou directement sur le port 8081
- **Services** : OvenMediaEngine + Nginx (pour l'interface web)

---

**Créé avec ❤️ pour le streaming professionnel en 2025**

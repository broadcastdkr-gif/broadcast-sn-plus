# 🎥 OvenMediaEngine IPTV - Serveur de Streaming Professionnel

Serveur de streaming professionnel auto-hébergé pour **iptv.broadcastsnplus.com** avec support de 10 streams simultanés, HTTPS, monitoring avancé, automatisation complète, et interface de gestion complète.

> ✅ **Déploiement complet** : Tous les services sont opérationnels et l'automatisation est configurée. Consultez `DEPLOYMENT-COMPLETE.md` pour le résumé du déploiement.

## 🚀 Installation en 1 Ligne

```bash
chmod +x install.sh && ./install.sh
```

C'est tout ! Le script crée tous les dossiers nécessaires et lance les services automatiquement.

> 📖 **Guide de démarrage rapide** : Consultez `QUICK-START.md` pour la configuration complète de Nginx Proxy Manager et le déploiement.

> 🎉 **Déploiement complet** : Utilisez `./scripts/full-deployment.sh` pour un déploiement complet avec monitoring et automatisation.

> 🚀 **Guide opérationnel** : Consultez `GUIDE-OPERATIONNEL.md` pour un guide étape par étape complet pour rendre votre plateforme 100% opérationnelle.

## 📡 URLs de Streaming pour vos Clients

### RTMP (Port 1935)

**Format :** `rtmp://iptv.broadcastsnplus.com:1935/STREAM_NAME/stream`

**Exemples :**
- stream1 : `rtmp://iptv.broadcastsnplus.com:1935/stream1/stream`
- stream2 : `rtmp://iptv.broadcastsnplus.com:1935/stream2/stream`
- stream10 : `rtmp://iptv.broadcastsnplus.com:1935/stream10/stream`

**Configuration OBS Studio :**
- **Option A (simple)** :
  - **Serveur :** `rtmp://iptv.broadcastsnplus.com:1935`
  - **Clé de stream :** `stream1/stream` (remplacez `stream1` par `stream2`, `stream3`, etc.)
- **Option B (recommandée)** :
  - **Serveur :** `rtmp://iptv.broadcastsnplus.com:1935/stream1`
  - **Clé de stream :** `stream`

### SRT (Port 9000/UDP)

**URL :** `srt://iptv.broadcastsnplus.com:9000`  
**StreamID :** `app/STREAM_NAME/stream` (VirtualHost/app/stream)

**Exemples :**
- stream1 : StreamID = `app/stream1/stream`
- stream5 : StreamID = `app/stream5/stream`
- stream10 : StreamID = `app/stream10/stream`

**Format complet pour OBS :**
```
srt://iptv.broadcastsnplus.com:9000?streamid=app/stream1/stream
```
(Remplacez `stream1` par le numéro de votre stream)

### SRT (Sortie / Lecture) — SRT Publisher (Port 9998/UDP)

Permet de **lire** le flux en SRT (ou de le relayer facilement vers un autre système).

**URL :** `srt://iptv.broadcastsnplus.com:9998`

**StreamID (format OME) :** `app/STREAM_NAME/stream/master`

**Exemple :**
```
srt://iptv.broadcastsnplus.com:9998?streamid=app/stream1/stream/master
```

## 📺 URLs de Lecture (HLS/LL-HLS)

Une fois qu'un stream est actif, il est accessible via HTTPS :

### LL-HLS (Low Latency - Recommandé)

**Format :** `https://iptv.broadcastsnplus.com/STREAM_NAME/stream/llhls.m3u8`

**Exemples :**
- stream1 : `https://iptv.broadcastsnplus.com/stream1/stream/llhls.m3u8`
- stream5 : `https://iptv.broadcastsnplus.com/stream5/stream/llhls.m3u8`

> ✅ **VLC / Lecteurs externes** : utilisez directement l’URL `llhls.m3u8` ci‑dessus.

> 💡 **Astuce :** Remplacez `STREAM_NAME` par `stream1`, `stream2`, ..., `stream10` selon votre stream.

## 🖥️ Interface Web (Player)

- **Player public** : `https://iptv.broadcastsnplus.com/stream1` (idem `stream2`…`stream10`)
- **Admin (console pro)** : `https://iptv.broadcastsnplus.com/admin`
- **Panneau tout‑en‑un** : `https://iptv.broadcastsnplus.com/panel`

> Note navigateur : le player démarre en **mute** (autoplay), il faut parfois activer le son manuellement.
> Si vous voyez une erreur console liée à `ovenplayer.css` (MIME/nosniff), faites un **hard refresh** (Ctrl+F5) pour vider le cache.

## 🌐 Configuration Nginx Proxy Manager

### Étape 1 : Accéder à Nginx Proxy Manager

1. Ouvrez votre navigateur et allez sur : `http://VOTRE_IP:81`
2. Connectez-vous avec vos identifiants NPM
   - **Première connexion (installation neuve)** : `admin@example.com` / `changeme`
   - **Sinon** : utilisez l’email/mot de passe que vous avez déjà défini
3. **Changez immédiatement le mot de passe** lors de la première connexion

### Étape 2 : Configurer le Proxy Host (recommandé)

1. Cliquez sur **"Proxy Hosts"** dans le menu
2. Cliquez sur **"Add Proxy Host"**
3. Configurez comme suit :

   **Onglet "Details" :**
   - **Domain Names** : `iptv.broadcastsnplus.com`
   - **Scheme** : `http`
   - **Forward Hostname/IP** : `172.17.0.1` *(gateway Docker → votre VPS)*  
     *(important : `127.0.0.1` ne fonctionne pas depuis le conteneur NPM)*
   - **Forward Port** : `8080` *(nginx-web : player + proxy LL‑HLS + API via `/api/`)*
   - Cochez **"Block Common Exploits"**
   - Cochez **"Websockets Support"** (recommandé)

   **Onglet "SSL" :**
   - Cochez **"SSL Certificate"**
   - Sélectionnez **"Request a new SSL Certificate"**
   - Cochez **"Force SSL"**
   - Cochez **"HTTP/2 Support"**
   - Cochez **"I Agree to the Let's Encrypt Terms of Service"**
   - Cliquez sur **"Save"**

4. Attendez quelques minutes que Let's Encrypt génère le certificat SSL

### Étape 3 : Configuration de l'API (Optionnel)

> **Note :** L'API OvenMediaEngine est accessible via le proxy `/api/` sur **nginx-web** (port 8080).  
> Avec le Proxy Host ci‑dessus, vous n'avez pas besoin de créer un proxy host séparé pour l'API.

## 🔁 Relais SRT → SRT (Push)

Pour renvoyer ton `stream1` (ou `stream2…stream10`) vers un autre serveur SRT (SRT→SRT), utilise l’API OME avec le script :

```bash
cd /home/ubuntu/ovenmedia
./scripts/srt-to-srt.sh start stream1 "srt://DESTINATION:9000?mode=caller&latency=120000&streamid=app/stream1/stream"
```

Arrêter le push :

```bash
./scripts/srt-to-srt.sh stop stream1 "push-stream1-srt"
```

**Exemple pour stream5 :**

```bash
./scripts/srt-to-srt.sh start stream5 "srt://DESTINATION:9000?mode=caller&latency=120000&streamid=app/stream5/stream"
./scripts/srt-to-srt.sh stop  stream5 "push-stream5-srt"
```

> Important : le push sera réellement “envoi” quand `stream1` est **EN DIRECT** (OBS ON).

Si vous souhaitez exposer l'API directement (non recommandé pour la sécurité) :

1. Cliquez à nouveau sur **"Add Proxy Host"**
2. Configurez comme suit :

   **Onglet "Details" :**
   - **Domain Names** : `api.iptv.broadcastsnplus.com` (ou utilisez un sous-domaine)
   - **Scheme** : `http`
   - **Forward Hostname/IP** : `127.0.0.1`
   - **Forward Port** : `8080` (nginx-web qui proxy vers l'API sur 8081)
   - **Custom locations** : `/api/` → `http://127.0.0.1:8081`
   - Cochez **"Block Common Exploits"**

   **Onglet "SSL" :**
   - Cochez **"SSL Certificate"**
   - Sélectionnez **"Request a new SSL Certificate"**
   - Cochez **"Force SSL"**
   - Cochez **"HTTP/2 Support"**
   - Cliquez sur **"Save"**

   **Onglet "Access List" :**
   - Cliquez sur **"Add Access List"**
   - Créez une liste avec authentification basique
   - Ajoutez un utilisateur et un mot de passe
   - Appliquez cette liste au proxy host

### Étape 4 : Configuration DNS

Assurez-vous que votre domaine pointe vers l'IP de votre serveur :

```
A    iptv.broadcastsnplus.com    →    VOTRE_IP
A    api.iptv.broadcastsnplus.com →    VOTRE_IP (si vous utilisez un sous-domaine)
```

## 🔧 Activation/Désactivation des Pushs en Live

### Méthode 1 : Via l'API REST (Recommandé)

Vous pouvez activer/désactiver les pushs vers YouTube, Facebook, Twitch, etc. en temps réel via l'API REST d'OvenMediaEngine.

**Authentification API :**
- Username : `admin`
- Password : `ome-iptv-2025`

**Exemple avec curl :**

```bash
# Lister les applications
curl -u "admin:ome-iptv-2025" \
  https://iptv.broadcastsnplus.com/api/v1/vhosts/app/apps

# Activer un push (via POST) - exemple RTMP (YouTube)
curl -u "admin:ome-iptv-2025" \
  -X POST \
  -H "Content-Type: application/json" \
  -d '{
    "id": "youtube",
    "stream": { "name": "stream", "variantNames": [] },
    "protocol": "rtmp",
    "url": "rtmp://a.rtmp.youtube.com/live2",
    "streamKey": "VOTRE_CLE_YOUTUBE"
  }' \
  https://iptv.broadcastsnplus.com/api/v1/vhosts/app/apps/stream1:startPush

# Stopper un push
curl -u "admin:ome-iptv-2025" \
  -X POST \
  -H "Content-Type: application/json" \
  -d '{ "id": "youtube" }' \
  https://iptv.broadcastsnplus.com/api/v1/vhosts/app/apps/stream1:stopPush
```

### Méthode 2 : Via le fichier de configuration

1. Éditez `conf/Server.xml`
2. Pour chaque application (stream1 à stream10), trouvez la section `<Publishers>`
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
docker compose restart ovenmediaengine
```

### Exemple de configuration activée

```xml
<Publishers>
    <HLS><OriginMode>true</OriginMode></HLS>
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

## 🎬 Interfaces Web

### Interface de Lecture (Public)

Une interface web professionnelle est disponible pour lire vos streams directement depuis votre navigateur.

**URL :** `https://iptv.broadcastsnplus.com/stream1` (remplacez stream1 par stream2, stream3, etc.)

**Fonctionnalités :**
- ✅ **Détection automatique** : L'interface détecte automatiquement le stream depuis l'URL
- ✅ **OvenPlayer intégré** : Lecteur vidéo professionnel avec support LL-HLS
- ✅ **Design moderne** : Interface noire professionnelle avec logo personnalisable
- ✅ **Sélecteur de streams** : Boutons pour basculer entre les 10 streams
- ✅ **Responsive** : Compatible mobile, tablette et desktop

### Console Admin (Pro)

Une console “pro” pour l’exploitation : état global OME, table des 10 streams, liens/copie (RTMP/SRT/LL‑HLS/SRT sortie), et actions Push (SRT→SRT / RTMP…).

**URL :** `https://iptv.broadcastsnplus.com/admin`

**Fonctionnalités :**
- ✅ **Vue d'ensemble** : Statistiques globales du système en temps réel
  - Streams actifs, connexions, débit entrant/sortant, dernière MAJ
- ✅ **Monitoring des streams** : Statut ON/OFF de `stream1` à `stream10`
- ✅ **Liens & copies** : RTMP ingest, SRT ingest, LL‑HLS, SRT sortie (9998)
- ✅ **Push SRT→SRT** : start/stop via API

> 🔐 L’UI ne contient pas le mot de passe en dur : vous le saisissez dans la page (stockage local navigateur).

### Panneau “tout‑en‑un”

Un panneau unique qui regroupe toutes les fonctions (statuts, liens, push, raccourcis monitoring/logs).

**URL :** `https://iptv.broadcastsnplus.com/panel`

### Configuration Nginx Proxy Manager pour les Interfaces Web

Pour servir les interfaces web via HTTPS, configurez un proxy host dans Nginx Proxy Manager :

1. **Domain Names** : `iptv.broadcastsnplus.com`
2. **Forward Hostname/IP** : `172.17.0.1` *(gateway Docker → VPS)*
3. **Forward Port** : `8080` (service nginx-web)
4. Activez **SSL** avec Let's Encrypt
5. Activez **Force SSL** et **HTTP/2 Support**

> **Note :** Les interfaces web sont dans le dossier `web/` :
> - `index.html` : Interface de lecture publique
> - `admin.html` : Interface de contrôle et monitoring
> 
> Elles sont servies automatiquement par le service `nginx-web` sur le port 8080.

## 🔒 Sécurité

### Authentification API

L'API OvenMediaEngine est protégée par authentification HTTP Basic :
- Username : `admin`
- Password : `ome-iptv-2025`

**⚠️ Important :** Changez ce mot de passe dans `conf/Server.xml` après l'installation !

### Firewall

Assurez-vous que les ports suivants sont ouverts (**prod 24/7 recommandée** : on expose uniquement le nécessaire, le reste est **restreint**/interne) :

| Port | Protocole | Service | Public |
|------|-----------|---------|--------|
| 80 | TCP | HTTP (Nginx Proxy Manager) | ✅ Oui |
| 443 | TCP | HTTPS (Nginx Proxy Manager) | ✅ Oui |
| 81 | TCP | Interface Nginx Proxy Manager | ⚠️ Restreint (IP/VPN) |
| 1935 | TCP | RTMP (ingest - OvenMediaEngine) | ✅ Oui |
| 9000 | UDP | SRT (ingest - OvenMediaEngine) | ✅ Oui |
| 9998 | UDP | SRT Publisher (sortie/lecture) | ✅ Oui |
| 3333 | TCP | LL-HLS / WebRTC direct (OME) | ❌ Non (reco) |
| 8080 | TCP | Interfaces web (nginx-web) | ❌ Non (reco) |
| 8081 | TCP | API OvenMediaEngine (interne) | ❌ Non exposé publiquement |
| 10000-10010 | UDP | WebRTC ICE Candidates (OvenMediaEngine) | ✅ Oui |
| 3000 | TCP | Grafana | ⚠️ Restreint (IP/VPN) |
| 9090 | TCP | Prometheus | ⚠️ Restreint (IP/VPN) |
| 9100 | TCP | Node Exporter | ⚠️ Restreint (IP/VPN) |
| 7979 | TCP | JSON Exporter | ⚠️ Restreint (IP/VPN) |
| 3100 | TCP | Loki | ⚠️ Restreint (IP/VPN) |

**Important (Docker + UFW)**  
Si vous activez UFW, **Nginx Proxy Manager** (en bridge Docker) doit pouvoir joindre `nginx-web` sur le port 8080.  
On recommande d’autoriser **uniquement** les réseaux Docker :

- `8080/tcp` **depuis** `172.16.0.0/12` (bridges Docker)

## 🔧 Commandes Utiles

### Services Docker

```bash
# Installation complète (recommandé)
chmod +x install.sh && ./install.sh

# Déploiement complet avec monitoring
./scripts/full-deployment.sh

# Démarrer les services principaux
docker compose up -d

# Démarrer avec monitoring (Prometheus + Grafana)
docker compose -f docker-compose.yml -f docker-compose.monitoring.yml up -d

# Démarrer avec logging (Loki + Promtail)
docker compose -f docker-compose.yml -f docker-compose.logging.yml up -d

# Arrêter les services
docker compose down

# Voir les logs en temps réel
docker compose logs -f

# Voir les logs d'un service spécifique
docker compose logs -f ovenmediaengine
docker compose logs -f nginx-proxy-manager

# Redémarrer tous les services
docker compose restart

# Redémarrer un service spécifique
docker compose restart ovenmediaengine
docker compose restart nginx-proxy-manager

# Vérifier le statut des conteneurs
docker compose ps

# Vérifier les ports ouverts
sudo ss -tuln | grep -E "1935|9000|3333|8080|80|443|81"
```

### Scripts d'Automatisation

```bash
# Statut complet du système
./scripts/status.sh

# Monitoring des streams
./scripts/monitor.sh

# Monitoring avec alertes
./scripts/monitor.sh --alert

# Health check complet
./scripts/health-check.sh

# Backup manuel
./scripts/backup.sh

# Backup complet (avec NPM)
./scripts/backup.sh --full

# Enregistrer un stream
./scripts/record-stream.sh stream1 [durée_en_secondes]

# Rotation des logs
./scripts/rotate-logs.sh

# Watchdog / auto-healing (prod 24/7)
./scripts/watchdog.sh

# Tuning kernel UDP/SRT (prod 24/7) - nécessite sudo
sudo ./scripts/tune-kernel.sh

# Redondance : miroir SRT vers un serveur backup
./scripts/mirror-srt.sh start backup.example.com 9000 stream1,stream2
./scripts/mirror-srt.sh stop  stream1,stream2

# Mise à jour du système
./scripts/update.sh

# Mise à jour avec backup automatique
./scripts/update.sh --backup

# Configuration Nginx Proxy Manager (guide interactif)
./scripts/setup-npm.sh

# Configuration des tâches cron
./scripts/setup-cron.sh

# Sécurisation du serveur (nécessite sudo)
sudo ./scripts/secure-setup.sh

# Notifications Telegram (nécessite variables dans `.env`)
./scripts/notify-telegram.sh "Message de test"
```

### API OvenMediaEngine

```bash
# Voir les stats de l'API
curl -u "admin:ome-iptv-2025" http://localhost:8081/v1/stats/current

# Lister les applications
curl -u "admin:ome-iptv-2025" http://localhost:8081/v1/vhosts/app/apps

# Stats d'une application spécifique
curl -u "admin:ome-iptv-2025" http://localhost:8081/v1/stats/current/vhosts/app/apps/stream1
```

### Monitoring

```bash
# Accéder à Grafana
# URL : http://localhost:3000
# Login : admin / admin (changez-le !)

# Accéder à Prometheus
# URL : http://localhost:9090

# Vérifier Node Exporter
curl http://localhost:9100/metrics
```

## 🛠️ Dépannage

### Le stream ne démarre pas

1. Vérifiez les logs : `docker compose logs -f ovenmediaengine`
2. Vérifiez que le port est ouvert dans le firewall
3. Testez la connexion depuis OBS avec les logs ouverts
4. Vérifiez que vous utilisez le bon VirtualHost (`app`) et le bon nom d'application (`stream1` à `stream10`)
5. Vérifiez la configuration dans `conf/Server.xml` (structure XML valide)

### L'interface web n'est pas accessible

1. Vérifiez que les conteneurs sont démarrés : `docker compose ps`
2. Vérifiez les logs :
   ```bash
   docker compose logs nginx-web
   docker compose logs nginx-proxy-manager
   docker compose logs ovenmediaengine
   ```
3. Testez l'accès local : `curl http://localhost:8080/admin`
4. Vérifiez la configuration DNS de votre domaine
5. Vérifiez que les certificats SSL sont valides dans Nginx Proxy Manager

### OvenMediaEngine redémarre en boucle

1. Vérifiez les logs : `docker compose logs ovenmediaengine | grep -i error`
2. Vérifiez la syntaxe XML dans `conf/Server.xml`
3. Assurez-vous que la structure suit le format attendu :
   - `<Applications>` contient les `<Application>`
   - Chaque `<Application>` a `<OutputProfiles>` avec un `<OutputProfile>`
   - Pas de `<Encodes>` dans les OutputProfiles (profil bypass)
   - Pas de `<DASH>` dans les Publishers
4. Redémarrez : `docker compose restart ovenmediaengine`

### Les destinations externes ne fonctionnent pas

1. Vérifiez que vous avez bien décommenté les blocs `<Push>` dans `conf/Server.xml`
2. Vérifiez que les clés de streaming sont correctes
3. Redémarrez après modification : `docker compose restart ovenmediaengine`
4. Vérifiez les logs pour voir les erreurs de connexion

### Erreur SSL dans Nginx Proxy Manager

1. Vérifiez que votre domaine pointe bien vers l'IP du serveur
2. Vérifiez que le port 80 est accessible (nécessaire pour Let's Encrypt)
3. Attendez quelques minutes après la création du proxy host
4. Vérifiez les logs : `docker compose logs nginx-proxy-manager`

## 📊 Architecture

```
┌─────────────────────────────────────────────────────────┐
│                    Clients (OBS, etc.)                   │
└────────────────────┬────────────────────────────────────┘
                     │
                     │ RTMP (1935) / SRT (9000)
                     │
┌────────────────────▼────────────────────────────────────┐
│            OvenMediaEngine (Port 8081 API)               │
│  - VirtualHost: app                                     │
│  - Applications: stream1 à stream10                     │
│  - Publishers: HLS, LL-HLS                              │
│  - OutputProfile: bypass (pas de transcodage)           │
└─────┬───────────────────────────────────────────────────┘
      │
      ├─── LL-HLS (3333) ───┐
      │                      │
      └─── API (8081) ───────┤
                             │
┌────────────────────────────▼────────────────────────────┐
│         Nginx Web (Port 8080)                          │
│  - Interface publique (index.html)                     │
│  - Console admin (admin.html)                           │
│  - Panneau tout-en-un (panel.html)                      │
│  - Proxy API vers OME (8081)                            │
│  - Proxy LL-HLS vers OME (3333)                         │
└────────────────────────────┬────────────────────────────┘
                             │
                             │ HTTP (8080)
                             │
┌────────────────────────────▼────────────────────────────┐
│         Nginx Proxy Manager (Ports 80, 443, 81)         │
│  - HTTPS avec Let's Encrypt                             │
│  - Proxy vers nginx-web (8080) pour interfaces + LL-HLS  │
└────────────────────────────┬────────────────────────────┘
                             │
                             │ HTTPS
                             │
┌────────────────────────────▼────────────────────────────┐
│              Spectateurs (Navigateurs)                   │
│  - https://iptv.broadcastsnplus.com/stream1             │
│  - https://iptv.broadcastsnplus.com/admin                │
│  - https://iptv.broadcastsnplus.com/panel                │
│  - https://iptv.broadcastsnplus.com/stream1/...         │
└─────────────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────────────┐
│              Services de Monitoring (Optionnels)         │
│                                                          │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐ │
│  │ Prometheus   │  │  Grafana     │  │ Node Exporter│ │
│  │ (Port 9090)  │  │  (Port 3000) │  │ (Port 9100)  │ │
│  └──────────────┘  └──────────────┘  └──────────────┘ │
│                                                          │
│  ┌──────────────┐  ┌──────────────┐                    │
│  │ Loki         │  │  Promtail    │                    │
│  │ (Port 3100)  │  │              │                    │
│  └──────────────┘  └──────────────┘                    │
└─────────────────────────────────────────────────────────┘
```

## 🤖 Automatisation et Monitoring

### Tâches Cron Configurées

Le système est configuré avec des tâches automatiques :

| Tâche | Fréquence | Script | Log |
|-------|-----------|--------|-----|
| Backup | Quotidien 2h00 | `backup.sh` | `logs/backup.log` |
| Health Check | Toutes les 5 min | `health-check.sh` | `logs/health-check.log` |
| Monitoring | Toutes les 10 min | `monitor.sh --alert` | `logs/monitor.log` |
| Watchdog (auto-heal) | Toutes les 1 min | `watchdog.sh` | `logs/watchdog.log` |
| Rotation logs | Quotidien 3h00 | `rotate-logs.sh` | `logs/rotate.log` |
| Mise à jour | Dimanche 4h00 | `update.sh --backup` | `logs/update.log` |

**Configuration cron :** `./scripts/setup-cron.sh`

### Monitoring Avancé

**Prometheus + Grafana :**
- Collecte de métriques système et streaming
- Dashboards personnalisables
- Alertes configurables
- Historique des performances

**Loki + Promtail (optionnel) :**
- Agrégation centralisée des logs
- Recherche et analyse des logs
- Intégration avec Grafana

**Accès :**
- Grafana : http://localhost:3000 (admin/admin)
- Prometheus : http://localhost:9090
- Node Exporter : http://localhost:9100/metrics

### Scripts Disponibles

Le projet inclut **15 scripts d'automatisation** :

1. `install.sh` - Installation complète
2. `backup.sh` - Backup automatique
3. `monitor.sh` - Monitoring des streams
4. `health-check.sh` - Vérification de santé
5. `status.sh` - Statut complet du système
6. `setup-npm.sh` - Configuration Nginx Proxy Manager
7. `secure-setup.sh` - Sécurisation du serveur
8. `notify-telegram.sh` - Notifications Telegram
9. `record-stream.sh` - Enregistrement de streams
10. `rotate-logs.sh` - Rotation des logs
11. `update.sh` - Mise à jour du système
12. `full-deployment.sh` - Déploiement complet
13. `watchdog.sh` - Auto-healing (restart si unhealthy + alertes)
14. `tune-kernel.sh` - Tuning sysctl (UDP/SRT/conntrack)
15. `mirror-srt.sh` - Redondance SRT (miroir vers serveur backup)

## 📝 Notes Importantes

### Configuration

- **VirtualHost** : `app` (utilisé dans toutes les URLs)
- **Applications** : `stream1` à `stream10` (10 streams simultanés)
- **OutputProfile** : `bypass` (pas de transcodage, stream direct)
- **OutputStreamName** : `stream` (fixe pour toutes les applications)
- **Publishers** : HLS et LLHLS activés (DASH non supporté dans cette configuration)
- **Domaine** : `iptv.broadcastsnplus.com` (configuré partout)
- **Timezone** : Europe/Paris
- **API Port** : 8081 (proxied via nginx-web sur /api/)

### Services Docker

Le projet utilise plusieurs services Docker :

**Services principaux (obligatoires) :**
- **ovenmediaengine** : Serveur de streaming (ports 1935, 9000, 3333, 8081)
- **nginx-web** : Serveur web pour les interfaces (port 8080)
- **nginx-proxy-manager** : Reverse proxy avec gestion SSL (ports 80, 443, 81)

**Services de monitoring (optionnels) :**
- **prometheus** : Collecte de métriques (port 9090)
- **grafana** : Visualisation et dashboards (port 3000)
- **node-exporter** : Métriques système (port 9100)

**Services de logging (optionnels) :**
- **loki** : Agrégation de logs (port 3100)
- **promtail** : Collecteur de logs

### Persistance et Stockage

- ✅ Les streams sont persistants (redémarrage automatique)
- ✅ Tous les logs sont dans `./logs/` (avec rotation automatique)
- ✅ Logs nginx-web (pour Fail2Ban) : `./nginx/logs/`
- ✅ Cache LL‑HLS (micro‑cache segments) : `./nginx/cache/`
- ✅ Les enregistrements sont dans `./record/`
- ✅ Les backups sont dans `./backups/` (conservation de 7 derniers)
- ✅ Les données de Nginx Proxy Manager sont dans `./npm/data/`
- ✅ Les certificats SSL sont dans `./npm/letsencrypt/`
- ✅ La configuration OME est dans `./conf/Server.xml`
- ✅ Les interfaces web sont dans `./web/`
- ✅ Les configurations de monitoring sont dans `./monitoring/`

### Sécurité

- ⚠️ **Changez le mot de passe API** : `admin:ome-iptv-2025` dans `conf/Server.xml`
- ⚠️ **Changez le mot de passe Nginx Proxy Manager** lors de la première connexion
- ⚠️ **Changez le mot de passe Grafana** (admin/admin par défaut)
- ⚠️ **Configurez le firewall** : Utilisez `sudo ./scripts/secure-setup.sh`
- ⚠️ **Utilisez HTTPS** pour toutes les connexions publiques
- ⚠️ **Protégez l'interface admin** avec une authentification supplémentaire si nécessaire
- ⚠️ **Rate limiting** : Configuré sur nginx-web pour l'API et les interfaces
- ⚠️ **Fail2Ban** : Installé via `secure-setup.sh` (lecture des logs nginx-web dans `./nginx/logs/`)
- ⚠️ **UFW + Docker** : autorisez `8080/tcp` depuis `172.16.0.0/12` (bridges Docker) sinon `/admin` peut faire 504

### Format des URLs

Toutes les URLs suivent ce format :
- **RTMP** : `rtmp://iptv.broadcastsnplus.com:1935/STREAM_NAME/stream`
- **SRT** : `srt://iptv.broadcastsnplus.com:9000` avec StreamID `app/STREAM_NAME/stream`
- **HLS** : `https://iptv.broadcastsnplus.com/STREAM_NAME/stream/llhls.m3u8`
- **Interface publique** : `https://iptv.broadcastsnplus.com/STREAM_NAME`
- **Interface admin** : `https://iptv.broadcastsnplus.com/admin`

Où `STREAM_NAME` = `stream1`, `stream2`, ..., `stream10`

## 🎯 Guide de Démarrage Rapide

### 1. Installation

```bash
cd /home/ubuntu/ovenmedia
chmod +x install.sh
./install.sh
```

### 2. Configuration Nginx Proxy Manager

1. Accédez à `http://VOTRE_IP:81`
2. Connectez-vous (identifiants NPM)
3. **Changez le mot de passe immédiatement** (si première connexion)
4. Créez un **Proxy Host** :
   - **Domain** : `iptv.broadcastsnplus.com`
   - **Forward Host** : `172.17.0.1`
   - **Forward Port** : `8080`
5. Activez HTTPS avec Let's Encrypt + **Force SSL**

### 3. Configuration DNS

Ajoutez un enregistrement A dans votre DNS :
```
A    iptv.broadcastsnplus.com    →    VOTRE_IP_SERVEUR
```

### 4. Test d'un Stream

1. Ouvrez OBS Studio
2. Configurez :
   - **Service** : Personnalisé
   - **Option A (simple)** : Serveur `rtmp://iptv.broadcastsnplus.com:1935` / Clé `stream1/stream`
   - **Option B (recommandée)** : Serveur `rtmp://iptv.broadcastsnplus.com:1935/stream1` / Clé `stream`
3. Démarrez le stream
4. Vérifiez la lecture sur : `https://iptv.broadcastsnplus.com/stream1`

### 5. Activation des Pushs (Optionnel)

Si vous voulez rediriger vers YouTube/Facebook/Twitch :
1. Éditez `conf/Server.xml`
2. Décommentez les blocs `<Push>` souhaités
3. Remplissez les clés de streaming
4. Redémarrez : `docker compose restart ovenmediaengine`

### 6. Partage avec vos Spectateurs

Partagez les URLs de lecture :
- `https://iptv.broadcastsnplus.com/stream1`
- `https://iptv.broadcastsnplus.com/stream2`
- etc.

Ou les URLs HLS directes pour intégration dans d'autres lecteurs.

### 7. Monitoring et Automatisation (Optionnel)

```bash
# Activer le monitoring (Prometheus + Grafana)
docker compose -f docker-compose.yml -f docker-compose.monitoring.yml up -d

# Activer le logging centralisé (Loki + Promtail)
docker compose -f docker-compose.yml -f docker-compose.logging.yml up -d

# Configurer les tâches cron
./scripts/setup-cron.sh

# Sécuriser le serveur
sudo ./scripts/secure-setup.sh
```

## 📚 Documentation Complète

Le projet inclut une documentation complète :

- **`README.md`** (ce fichier) - Documentation principale
- **`GUIDE-OPERATIONNEL.md`** ⭐ - **Guide étape par étape pour rendre la plateforme 100% opérationnelle**
- **`QUICK-START.md`** - Guide de démarrage rapide
- **`DEPLOYMENT-COMPLETE.md`** - Résumé du déploiement complet
- **`DEPLOYMENT-CHECKLIST.md`** - Checklist de déploiement professionnel
- **`API-ENDPOINTS.md`** - Documentation de l'API OvenMediaEngine
- **`IMPROVEMENTS.md`** - Améliorations et fonctionnalités avancées
- **`START-HERE.md`** - Guide de démarrage pour nouveaux utilisateurs

> 🚀 **Pour mettre en production** : Commencez par `GUIDE-OPERATIONNEL.md` qui vous guide étape par étape de A à Z.

## 🎯 Fonctionnalités Professionnelles

✅ **10 streams simultanés** (stream1 à stream10)  
✅ **HTTPS/SSL** avec Let's Encrypt via Nginx Proxy Manager  
✅ **Interfaces web** (publique + admin avec graphiques)  
✅ **Monitoring avancé** (Prometheus + Grafana)  
✅ **Logging centralisé** (Loki + Promtail)  
✅ **Backup automatique** (quotidien avec rotation)  
✅ **Health checks** automatiques (toutes les 5 minutes)  
✅ **Monitoring des streams** avec alertes (toutes les 10 minutes)  
✅ **Rotation des logs** automatique  
✅ **Mise à jour** automatique hebdomadaire  
✅ **Sécurisation** (Firewall, Fail2Ban, Rate limiting)  
✅ **Notifications** (Telegram)  
✅ **Enregistrement** de streams  
✅ **API REST** complète pour gestion  

---

**Créé avec ❤️ pour le streaming professionnel en 2025**

**Domaine :** `iptv.broadcastsnplus.com`  
**Version :** 1.0 - Production Ready  
**Dernière mise à jour :** Décembre 2025

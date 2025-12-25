# 🎥 OvenMediaEngine IPTV - Serveur de Streaming Professionnel

Serveur de streaming professionnel auto-hébergé pour **iptv.broadcastsnplus.com** avec support de 10 streams simultanés, HTTPS, et interface de gestion complète.

## 🚀 Installation en 1 Ligne

```bash
chmod +x install.sh && ./install.sh
```

C'est tout ! Le script crée tous les dossiers nécessaires et lance les services automatiquement.

> 📖 **Guide de démarrage rapide** : Consultez `QUICK-START.md` pour la configuration complète de Nginx Proxy Manager et le déploiement.

## 📡 URLs de Streaming pour vos Clients

### RTMP (Port 1935)

**Format :** `rtmp://iptv.broadcastsnplus.com:1935/app/STREAM_NAME/stream`

**Exemples :**
- stream1 : `rtmp://iptv.broadcastsnplus.com:1935/app/stream1/stream`
- stream2 : `rtmp://iptv.broadcastsnplus.com:1935/app/stream2/stream`
- stream10 : `rtmp://iptv.broadcastsnplus.com:1935/app/stream10/stream`

**Configuration OBS Studio :**
- **Serveur :** `rtmp://iptv.broadcastsnplus.com:1935/app`
- **Clé de stream :** `stream1/stream` (remplacez `stream1` par `stream2`, `stream3`, etc.)

### SRT (Port 9000/UDP)

**URL :** `srt://iptv.broadcastsnplus.com:9000`  
**StreamID :** `app/STREAM_NAME/stream`

**Exemples :**
- stream1 : StreamID = `app/stream1/stream`
- stream5 : StreamID = `app/stream5/stream`
- stream10 : StreamID = `app/stream10/stream`

**Format complet pour OBS :**
```
srt://iptv.broadcastsnplus.com:9000?streamid=#!::h=app/stream1/stream,m=publish
```
(Remplacez `stream1` par le numéro de votre stream)

## 📺 URLs de Lecture (HLS/LL-HLS)

Une fois qu'un stream est actif, il est accessible via HTTPS :

### LL-HLS (Low Latency - Recommandé)

**Format :** `https://iptv.broadcastsnplus.com/app/STREAM_NAME/stream/llhls.m3u8`

**Exemples :**
- stream1 : `https://iptv.broadcastsnplus.com/app/stream1/stream/llhls.m3u8`
- stream5 : `https://iptv.broadcastsnplus.com/app/stream5/stream/llhls.m3u8`

### HLS Standard

**Format :** `https://iptv.broadcastsnplus.com/app/STREAM_NAME/stream/playlist.m3u8`

**Exemple :** `https://iptv.broadcastsnplus.com/app/stream1/stream/playlist.m3u8`

### DASH

**Format :** `https://iptv.broadcastsnplus.com/app/STREAM_NAME/stream/manifest.mpd`

**Exemple :** `https://iptv.broadcastsnplus.com/app/stream1/stream/manifest.mpd`

> 💡 **Astuce :** Remplacez `STREAM_NAME` par `stream1`, `stream2`, ..., `stream10` selon votre stream.

## 🌐 Configuration Nginx Proxy Manager

### Étape 1 : Accéder à Nginx Proxy Manager

1. Ouvrez votre navigateur et allez sur : `http://VOTRE_IP:81`
2. Connectez-vous avec les identifiants par défaut :
   - Email : `admin@example.com`
   - Password : `changeme`
3. **Changez immédiatement le mot de passe** lors de la première connexion

### Étape 2 : Configurer le Proxy Host pour les Streams (Port 3333)

1. Cliquez sur **"Proxy Hosts"** dans le menu
2. Cliquez sur **"Add Proxy Host"**
3. Configurez comme suit :

   **Onglet "Details" :**
   - **Domain Names** : `iptv.broadcastsnplus.com`
   - **Scheme** : `http`
   - **Forward Hostname/IP** : `127.0.0.1` (ou l'IP interne de votre serveur)
   - **Forward Port** : `3333`
   - Cochez **"Block Common Exploits"**
   - Cochez **"Websockets Support"** (important pour WebRTC)

   **Onglet "SSL" :**
   - Cochez **"SSL Certificate"**
   - Sélectionnez **"Request a new SSL Certificate"**
   - Cochez **"Force SSL"**
   - Cochez **"HTTP/2 Support"**
   - Cochez **"I Agree to the Let's Encrypt Terms of Service"**
   - Cliquez sur **"Save"**

4. Attendez quelques minutes que Let's Encrypt génère le certificat SSL

### Étape 3 : Configurer le Proxy Host pour l'API (Port 8080)

1. Cliquez à nouveau sur **"Add Proxy Host"**
2. Configurez comme suit :

   **Onglet "Details" :**
   - **Domain Names** : `api.iptv.broadcastsnplus.com` (ou utilisez un sous-domaine)
   - **Scheme** : `http`
   - **Forward Hostname/IP** : `127.0.0.1`
   - **Forward Port** : `8080`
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
  https://api.iptv.broadcastsnplus.com/v1/vhosts/app/apps

# Voir les pushs actifs d'une application
curl -u "admin:ome-iptv-2025" \
  https://api.iptv.broadcastsnplus.com/v1/vhosts/app/apps/stream1/publishers/push

# Activer un push (via POST)
curl -u "admin:ome-iptv-2025" \
  -X POST \
  -H "Content-Type: application/json" \
  -d '{
    "id": "youtube",
    "streamKey": "VOTRE_CLE_YOUTUBE",
    "url": "rtmp://a.rtmp.youtube.com/live2",
    "protocol": "rtmp"
  }' \
  https://api.iptv.broadcastsnplus.com/v1/vhosts/app/apps/stream1/publishers/push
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
    <DASH><OriginMode>true</OriginMode></DASH>
    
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

### Interface de Contrôle et Monitoring (Admin)

Une interface complète de contrôle et monitoring pour gérer tous vos streams en temps réel.

**URL :** `https://iptv.broadcastsnplus.com/admin`

**Fonctionnalités :**
- ✅ **Vue d'ensemble** : Statistiques globales du système en temps réel
  - Nombre de streams actifs
  - Total des connexions
  - Débit entrant/sortant global
  - Statut système (en ligne/hors ligne)
- ✅ **Monitoring des streams** : Statut en direct de chaque stream (stream1 à stream10)
  - Indicateur visuel (● EN DIRECT / ● HORS LIGNE)
  - Nombre de connexions par stream
  - Débit entrant/sortant par stream
  - Durée de diffusion en temps réel
- ✅ **Contrôles rapides** :
  - Bouton "Voir" : Ouvre le stream dans l'interface publique
  - Bouton "Stats" : Affiche les statistiques détaillées
  - Toggles pour activer/désactiver les pushs (YouTube, Facebook, Twitch, TikTok)
- ✅ **Auto-refresh** : Mise à jour automatique toutes les 5 secondes
- ✅ **Design professionnel** : Interface moderne avec indicateurs visuels et cartes par stream

**Authentification :** L'interface utilise l'API OvenMediaEngine (username: `admin`, password: `ome-iptv-2025`)

### Configuration Nginx Proxy Manager pour les Interfaces Web

Pour servir les interfaces web via HTTPS, configurez un proxy host dans Nginx Proxy Manager :

1. **Domain Names** : `iptv.broadcastsnplus.com`
2. **Forward Hostname/IP** : `127.0.0.1`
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

Assurez-vous que les ports suivants sont ouverts :

| Port | Protocole | Service | Public |
|------|-----------|---------|--------|
| 80 | TCP | HTTP (Nginx Proxy Manager) | ✅ Oui |
| 443 | TCP | HTTPS (Nginx Proxy Manager) | ✅ Oui |
| 81 | TCP | Interface Nginx Proxy Manager | ⚠️ Restreint (VPN recommandé) |
| 1935 | TCP | RTMP (ingest - OvenMediaEngine) | ✅ Oui |
| 9000 | UDP | SRT (ingest - OvenMediaEngine) | ✅ Oui |
| 3333 | TCP | LL-HLS / WebRTC (lecture - OvenMediaEngine) | ✅ Oui |
| 8080 | TCP | Interfaces web (nginx-web) + API OME | ⚠️ Via Nginx Proxy Manager recommandé |
| 10000-10010 | UDP | WebRTC ICE Candidates (OvenMediaEngine) | ✅ Oui |

## 🔧 Commandes Utiles

```bash
# Installation complète (recommandé)
chmod +x install.sh && ./install.sh

# Démarrer les services
docker compose up -d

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

# Voir les stats de l'API
curl -u "admin:ome-iptv-2025" http://localhost:8080/v1/stats/current

# Lister les applications
curl -u "admin:ome-iptv-2025" http://localhost:8080/v1/vhosts/app/apps

# Vérifier le statut des conteneurs
docker compose ps

# Vérifier les ports ouverts
sudo ss -tuln | grep -E "1935|9000|3333|8080|80|443|81"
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
│            OvenMediaEngine (Port 8080 API)               │
│  - VirtualHost: app                                     │
│  - Applications: stream1 à stream10                     │
│  - Publishers: HLS, LL-HLS                              │
│  - OutputProfile: bypass (pas de transcodage)           │
└─────┬───────────────────────────────────────────────────┘
      │
      ├─── LL-HLS (3333) ───┐
      │                      │
      └─── API (8080) ───────┤
                             │
┌────────────────────────────▼────────────────────────────┐
│         Nginx Web (Port 8080)                          │
│  - Interface publique (index.html)                      │
│  - Interface admin (admin.html)                         │
│  - Proxy API vers OME                                   │
└────────────────────────────┬────────────────────────────┘
                             │
                             │ HTTP (8080)
                             │
┌────────────────────────────▼────────────────────────────┐
│         Nginx Proxy Manager (Ports 80, 443, 81)         │
│  - HTTPS avec Let's Encrypt                             │
│  - Proxy vers nginx-web (8080) pour interfaces          │
│  - Proxy vers OME (3333) pour streams                  │
└────────────────────────────┬────────────────────────────┘
                             │
                             │ HTTPS
                             │
┌────────────────────────────▼────────────────────────────┐
│              Spectateurs (Navigateurs)                   │
│  - https://iptv.broadcastsnplus.com/stream1             │
│  - https://iptv.broadcastsnplus.com/admin                │
│  - https://iptv.broadcastsnplus.com/app/stream1/...     │
└─────────────────────────────────────────────────────────┘
```

## 📝 Notes Importantes

### Configuration

- **VirtualHost** : `app` (utilisé dans toutes les URLs)
- **Applications** : `stream1` à `stream10` (10 streams simultanés)
- **OutputProfile** : `bypass` (pas de transcodage, stream direct)
- **OutputStreamName** : `stream` (fixe pour toutes les applications)
- **Publishers** : HLS et LLHLS activés (DASH non supporté dans cette configuration)
- **Domaine** : `iptv.broadcastsnplus.com` (configuré partout)
- **Timezone** : Europe/Paris

### Services Docker

Le projet utilise 3 services Docker :
- **ovenmediaengine** : Serveur de streaming (ports 1935, 9000, 3333, 8080)
- **nginx-web** : Serveur web pour les interfaces (port 8080)
- **nginx-proxy-manager** : Reverse proxy avec gestion SSL (ports 80, 443, 81)

### Persistance et Stockage

- ✅ Les streams sont persistants (redémarrage automatique)
- ✅ Tous les logs sont dans `./logs/`
- ✅ Les enregistrements sont dans `./record/`
- ✅ Les données de Nginx Proxy Manager sont dans `./npm/data/`
- ✅ Les certificats SSL sont dans `./npm/letsencrypt/`
- ✅ La configuration OME est dans `./conf/Server.xml`
- ✅ Les interfaces web sont dans `./web/`

### Sécurité

- ⚠️ **Changez le mot de passe API** : `admin:ome-iptv-2025` dans `conf/Server.xml`
- ⚠️ **Changez le mot de passe Nginx Proxy Manager** lors de la première connexion
- ⚠️ **Configurez le firewall** pour limiter l'accès au port 81 (interface NPM)
- ⚠️ **Utilisez HTTPS** pour toutes les connexions publiques
- ⚠️ **Protégez l'interface admin** avec une authentification supplémentaire si nécessaire

### Format des URLs

Toutes les URLs suivent ce format :
- **RTMP** : `rtmp://iptv.broadcastsnplus.com:1935/app/STREAM_NAME/stream`
- **SRT** : `srt://iptv.broadcastsnplus.com:9000` avec StreamID `app/STREAM_NAME/stream`
- **HLS** : `https://iptv.broadcastsnplus.com/app/STREAM_NAME/stream/llhls.m3u8`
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
2. Connectez-vous (email: `admin@example.com`, password: `changeme`)
3. **Changez le mot de passe immédiatement**
4. Créez un Proxy Host pour `iptv.broadcastsnplus.com` → port `3333` (streams)
5. Activez HTTPS avec Let's Encrypt

### 3. Configuration DNS

Ajoutez un enregistrement A dans votre DNS :
```
A    iptv.broadcastsnplus.com    →    VOTRE_IP_SERVEUR
```

### 4. Test d'un Stream

1. Ouvrez OBS Studio
2. Configurez :
   - **Service** : Personnalisé
   - **Serveur** : `rtmp://iptv.broadcastsnplus.com:1935/app`
   - **Clé de stream** : `stream1/stream`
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

---

**Créé avec ❤️ pour le streaming professionnel en 2025**

**Domaine :** `iptv.broadcastsnplus.com`

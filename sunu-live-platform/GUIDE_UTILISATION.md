# 📺 Guide d'Utilisation - Sunu Live Platform

Guide complet pour utiliser votre plateforme de streaming professionnelle.

---

## 🚀 Accès à la Plateforme

### Interface Web Admin

1. **Accéder à l'interface** :
   - URL : `https://sunu-live.broadcastsnplus.com` (ou `http://VOTRE_IP` si SSL non configuré)
   - Identifiants par défaut (à changer dans `.env`) :
     - Username : `admin`
     - Password : `changeme_please`

2. **Pages disponibles** :
   - **Dashboard** : Vue d'ensemble de tous les streams
   - **Gestion des Streams** : Créer/modifier/supprimer des streams
   - **Enregistrements** : Gérer les enregistrements vidéo
   - **Logs & Status** : Consulter les logs des streams
   - **Monitoring** : Dashboards Grafana intégrés

---

## 📡 Création et Configuration d'un Stream

### Étape 1 : Créer un Stream

1. Aller dans **"Gestion des Streams"**
2. Cliquer sur **"Nouveau Stream"**
3. Remplir le formulaire :
   - **Stream Key** : Identifiant unique (ex: `main-live`, `news-24h`)
   - **Nom** : Nom descriptif (ex: "Stream Principal")
   - **Type d'Input** : `RTMP` ou `SRT`
   - **Outputs** : Sélectionner `HLS` (obligatoire), optionnellement `SRT` ou `RTMP`
   - **Template** : Choisir le template de transcoding
   - **Auto-restart** : Activer pour redémarrage automatique en cas d'erreur
   - **SRT Passphrase** : (Optionnel) Mot de passe pour SRT

### Étape 2 : Choisir un Template

| Template | Description | Bitrate | Usage |
|----------|-------------|---------|-------|
| **passthrough** | Pas de transcoding (copie) | Original | Bandwidth élevé, qualité maximale |
| **720p** | 720p @ 1800 kbps | ~1800 kbps | **Recommandé pour TV 24/7** |
| **480p** | 480p @ 800 kbps | ~800 kbps | Fallback, faible bandwidth |
| **1080p** | 1080p @ 6000 kbps | ~6000 kbps | ⚠️ **Déconseillé pour contribution terrain au Sénégal (upload 1.5–2.5 Mbps). À utiliser uniquement en studio avec connexion stable.** |
| **abr** | Adaptive Bitrate (720p + 480p) | Variable | Web streaming adaptatif |

**💡 Recommandation pour TV 24/7** : Utiliser `720p` (1800 kbps) pour un bon équilibre qualité/bandwidth.

### Étape 3 : Démarrer le Stream

1. Retourner au **Dashboard**
2. Trouver votre stream dans les cartes
3. Cliquer sur **"Démarrer"**
4. Le statut passe à **"🔴 LIVE"** quand le stream est actif

---

## 🎥 Configuration des Logiciels d'Ingest

### OBS Studio

#### OBS Studio en SRT (Recommandé - OBS 28.0+)

**Configuration SRT dans OBS** :

1. **Paramètres** → **Diffusion**
2. **Service** : **Personnalisé**
3. **Serveur** : `srt://sunu-live.broadcastsnplus.com:6000?streamid=publish:VOTRE_STREAM_KEY`
   - Exemple pour `galsen24` : `srt://sunu-live.broadcastsnplus.com:6000?streamid=publish:galsen24`
4. **Clé de diffusion** : Laisser vide (le Stream ID est dans l'URL)
5. **Paramètres de sortie** :
   - **Mode** : Avancé
   - **Encoder** : x264 ou NVENC
   - **Bitrate** : 1800-2000 kbps (pour template 720p)
   - **Keyframe Interval** : 2 secondes (50 frames à 25fps)
   - **Latency** : 2000 ms (ou 3000-4000 ms si réseau instable)
6. **Paramètres vidéo** :
   - **Résolution de base** : 1280x720
   - **Résolution de sortie** : 1280x720
   - **FPS** : 25 ou 30
7. Cliquer sur **"Commencer la diffusion"**

**Exemple de configuration OBS SRT pour `galsen24`** :
```
Service: Personnalisé
Serveur: srt://sunu-live.broadcastsnplus.com:6000?streamid=publish:galsen24
Clé: (laisser vide)
Bitrate: 1800 kbps
Résolution: 1280x720
FPS: 25
Latency: 2000 ms
```

**⚠️ Important** :
- Le Stream ID doit être dans l'URL avec le préfixe `publish:`
- OBS 28.0+ requis pour le support SRT natif
- Si vous avez une version plus ancienne, utilisez RTMP ou Larix Broadcaster

#### OBS Studio en RTMP

1. **Paramètres** → **Diffusion**
2. **Service** : Personnalisé
3. **Serveur** : `rtmp://sunu-live.broadcastsnplus.com:1935/live`
4. **Clé de diffusion** : Votre `streamKey` (ex: `main-live`)
5. **Paramètres de sortie** :
   - **Mode** : Avancé
   - **Encoder** : x264 ou NVENC
   - **Bitrate** : 1800-2500 kbps (pour template 720p)
   - **Keyframe Interval** : 2 secondes
6. Cliquer sur **"Commencer la diffusion"**

**Exemple de configuration OBS RTMP** :
```
Serveur: rtmp://sunu-live.broadcastsnplus.com:1935/live
Clé: main-live
Bitrate: 2000 kbps
Résolution: 1280x720
FPS: 25 ou 30
```

### Larix Broadcaster (SRT - Recommandé)

**Pourquoi SRT ?**
- ✅ Meilleur pour faible bandwidth (1.5-2.5 Mbps)
- ✅ Correction d'erreurs automatique
- ✅ Latence réduite
- ✅ Idéal pour connexions instables

**Configuration Larix** :

1. **Nouvelle connexion** → **SRT**
2. **Adresse** : `sunu-live.broadcastsnplus.com`
3. **Port** : `6000`
4. **Stream ID** : `publish:VOTRE_STREAM_KEY`
   - Exemple : `publish:main-live`
5. **Passphrase** : (Si configuré dans le stream)
6. **Latency** : 2000 ms (2 secondes)
   - ⚠️ **Réseau instable** : Augmenter à 3000–4000 ms pour meilleure stabilité
7. **Bitrate** : 1800 kbps
8. **Résolution** : 1280x720
9. **FPS** : 25

**Exemple Stream ID Larix** :
```
publish:main-live
```

### vMix

#### vMix en SRT (Recommandé)

1. **Output** → **Add Output**
2. **Type** : **SRT**
3. **Address** : `sunu-live.broadcastsnplus.com`
4. **Port** : `6000`
5. **Stream ID** : `publish:VOTRE_STREAM_KEY`
   - Exemple pour `galsen24` : `publish:galsen24`
   - ⚠️ **Important** : Le Stream ID doit commencer par `publish:`
6. **Latency** : 2000 ms (ou 3000–4000 ms si réseau instable)
7. **Bitrate** : 1800–2000 kbps
8. **Résolution** : 1280x720
9. **FPS** : 25 ou 30

**Exemple de configuration pour `galsen24`** :
```
Type: SRT
Address: sunu-live.broadcastsnplus.com
Port: 6000
Stream ID: publish:galsen24
Latency: 2000 ms
```

#### vMix en RTMP

1. **Output** → **Add Output**
2. **Type** : RTMP
3. **URL** : `rtmp://sunu-live.broadcastsnplus.com:1935/live`
4. **Stream Key** : Votre `streamKey`
5. **Bitrate** : 2000 kbps
6. **Résolution** : 1280x720

---

## 📺 Lecture des Streams (Playback)

### HLS (Web, Mobile, TV)

**URL principale** :
```
https://sunu-live.broadcastsnplus.com/hls/VOTRE_STREAM_KEY/index.m3u8
```

**Exemple** :
```
https://sunu-live.broadcastsnplus.com/hls/main-live/index.m3u8
```

**Pour template ABR** :
- 720p : `https://sunu-live.broadcastsnplus.com/hls/main-live/720p.m3u8`
- 480p : `https://sunu-live.broadcastsnplus.com/hls/main-live/480p.m3u8`

**Intégration HTML5** :
```html
<video controls>
  <source src="https://sunu-live.broadcastsnplus.com/hls/main-live/index.m3u8" type="application/x-mpegURL">
</video>
```

**Avec HLS.js (recommandé)** :
```html
<script src="https://cdn.jsdelivr.net/npm/hls.js@latest"></script>
<video id="video" controls></video>
<script>
  const video = document.getElementById('video');
  const hls = new Hls();
  hls.loadSource('https://sunu-live.broadcastsnplus.com/hls/main-live/index.m3u8');
  hls.attachMedia(video);
</script>
```

### SRT (Republish)

**URL SRT de sortie** :
```
srt://sunu-live.broadcastsnplus.com:7000?streamid=read:VOTRE_STREAM_KEY
```

**Exemple** :
```
srt://sunu-live.broadcastsnplus.com:7000?streamid=read:main-live
```

### RTMP (Republish)

**URL RTMP de sortie** :
```
rtmp://sunu-live.broadcastsnplus.com:1935/republish/VOTRE_STREAM_KEY
```

---

## 📺 Mode TV Principale (Recommandé)

### Configuration Recommandée

Pour une diffusion TV 24/7 professionnelle, utilisez une **clé de stream fixe** :

- **Stream Key** : `tv` (recommandé)
- **Template** : `720p` (1800 kbps)
- **Auto-restart** : ✅ Activé
- **Output** : HLS (obligatoire)

### Avantages

- ✅ **URL de lecture stable** : L'URL HLS ne change jamais (`https://sunu-live.broadcastsnplus.com/hls/tv/index.m3u8`)
- ✅ **Intégration simplifiée** : Une seule URL pour site web, app mobile, IPTV
- ✅ **Pas de reconfiguration** : Les viewers n'ont pas besoin de mettre à jour leurs URLs
- ✅ **Qualité optimale** : 720p @ 1800 kbps adapté au contexte sénégalais (upload 1.5–2.5 Mbps)

### Configuration Ingest

**OBS (RTMP)** :
```
Serveur: rtmp://sunu-live.broadcastsnplus.com:1935/live
Clé: tv
```

**Larix (SRT)** :
```
Adresse: sunu-live.broadcastsnplus.com
Port: 6000
Stream ID: publish:tv
```

---

## 🔄 Fallback Broadcast (TV 24/7)

### Fonctionnement

Le système bascule automatiquement vers une vidéo de fallback quand :
- L'input live est perdu pendant **> 5 secondes**
- Le message affiché : *"Votre signal revient dans un instant by Broadcast Sénégal +221 77 724 56 54"*

### Configuration

1. **Placer le fichier fallback** :
   ```bash
   # Sur le serveur
   cp votre-video.mp4 /home/ubuntu/sunu-live-platform/data/fallback/fallback.mp4
   ```

2. **Le système détecte automatiquement** :
   - Si le fichier existe → Fallback activé
   - Si le fichier n'existe pas → Pas de fallback (stream s'arrête)

3. **Comportement** :
   - ✅ Bascule automatique LIVE → FALLBACK
   - ✅ Bascule automatique FALLBACK → LIVE (quand input revient)
   - ✅ L'URL HLS ne change **PAS** (continuité pour les viewers)
   - ✅ Boucle infinie du fallback

### Badge dans l'Interface

- **🔴 LIVE** : Stream en direct normal
- **🟡 FALLBACK** : Vidéo de fallback active

---

## ⏺️ Enregistrements

### Démarrer un Enregistrement

1. Aller au **Dashboard**
2. Trouver votre stream actif
3. Cliquer sur **"⏺️ Enregistrer"**
4. Le badge **"⏺️ ENREGISTREMENT"** apparaît

### Arrêter un Enregistrement

1. Cliquer sur **"⏹️ Arrêter Enregistrement"**
2. Le fichier est sauvegardé automatiquement

### Télécharger un Enregistrement

1. Aller dans **"⏺️ Enregistrements"**
2. Sélectionner un stream dans le menu déroulant
3. Voir la liste des enregistrements :
   - **Nom** : `YYYY-MM-DD_HH-mm.mp4`
   - **Date** : Date de création
   - **Taille** : Taille du fichier
4. Cliquer sur **⬇️** pour télécharger
5. Cliquer sur **🗑️** pour supprimer

### Emplacement des Fichiers

```bash
/home/ubuntu/sunu-live-platform/data/recordings/VOTRE_STREAM_KEY/
```

**Exemple** :
```
/home/ubuntu/sunu-live-platform/data/recordings/main-live/2025-12-21_14-30.mp4
```

---

## 📊 Monitoring et Logs

### Dashboard Grafana

1. Aller dans **"Monitoring"**
2. Dashboards disponibles :
   - **Server Health** : CPU, RAM, Disque
   - **FFmpeg Load** : Charge des processus FFmpeg
   - **Stream Status** : État des streams
   - **Network Traffic** : Trafic réseau

### Logs des Streams

1. Aller dans **"Logs & Status"**
2. Sélectionner un stream
3. Voir les logs en temps réel :
   - Démarrage/arrêt
   - Erreurs FFmpeg
   - Changements de statut
   - Fallback activé/désactivé

### Healthcheck API

**Endpoint** : `GET /api/system/health`

**Vérifie** :
- ✅ MediaMTX accessible (port 9997)
- ✅ HLS segments récents (< 30s)
- ✅ FFmpeg processus actifs

**Exemple** :
```bash
curl http://localhost:3001/api/system/health
```

**Réponse** :
```json
{
  "status": "healthy",
  "checks": {
    "mediamtx": { "status": "ok" },
    "hls": { "status": "ok", "recentSegments": 5 },
    "ffmpeg": { "status": "ok", "activeProcesses": 1 }
  }
}
```

---

## 🔧 Gestion Avancée

### Modifier un Stream

1. **Gestion des Streams** → Cliquer sur un stream
2. Modifier :
   - Nom
   - Template
   - Outputs
   - Auto-restart
3. **Important** : Si le stream est actif, il sera redémarré automatiquement

### Redémarrer un Stream

1. **Dashboard** → Trouver le stream
2. Cliquer sur **"Arrêter"** puis **"Démarrer"**
   - Ou utiliser **"Restart"** si disponible

### Supprimer un Stream

1. **Gestion des Streams** → Sélectionner un stream
2. Cliquer sur **"Supprimer"**
3. ⚠️ **Attention** : Le stream actif sera arrêté et toutes les données supprimées

---

## 🚨 Dépannage

### Stream ne démarre pas

1. **Vérifier les logs** :
   ```bash
   docker compose logs api | grep "FFmpeg"
   ```

2. **Vérifier MediaMTX** :
   ```bash
   docker compose logs mediamtx | tail -20
   ```

3. **Vérifier que l'input est actif** :
   - OBS/Larix doit être en train de streamer
   - Vérifier l'URL et le streamKey

### Stream en FALLBACK permanent

1. **Vérifier l'input** :
   - L'input live est-il actif ?
   - La connexion réseau est-elle stable ?

2. **Vérifier les logs** :
   ```bash
   docker compose logs api | grep "FALLBACK"
   ```

3. **Redémarrer le stream** :
   - Arrêter puis redémarrer depuis l'interface

### Pas de segments HLS

1. **Vérifier FFmpeg** :
   ```bash
   docker compose logs api | grep "FFmpeg"
   ```

2. **Vérifier les permissions** :
   ```bash
   ls -la /home/ubuntu/sunu-live-platform/data/hls/
   ```

3. **Vérifier l'espace disque** :
   ```bash
   df -h
   ```

### Erreur "MediaMTX not accessible"

1. **Vérifier MediaMTX** :
   ```bash
   docker compose ps mediamtx
   docker compose logs mediamtx | tail -20
   ```

2. **Tester le port** :
   ```bash
   curl http://localhost:9997/metrics
   ```

3. **Redémarrer MediaMTX** :
   ```bash
   docker compose restart mediamtx
   ```

### Enregistrement ne démarre pas

1. **Vérifier que le stream est actif** :
   - L'enregistrement nécessite un stream en cours

2. **Vérifier l'espace disque** :
   ```bash
   df -h /home/ubuntu/sunu-live-platform/data/recordings/
   ```

3. **Vérifier les logs** :
   ```bash
   docker compose logs api | grep "Recording"
   ```

---

## 📱 Exemples d'URLs Complètes

### Stream Key : `tv` (Recommandé pour TV 24/7)

**Ingest RTMP** :
```
Serveur: rtmp://sunu-live.broadcastsnplus.com:1935/live
Stream Key: tv
```

**Ingest SRT** :
```
srt://sunu-live.broadcastsnplus.com:6000?streamid=publish:tv
```

**Playback HLS** :
```
https://sunu-live.broadcastsnplus.com/hls/tv/index.m3u8
```

**Playback SRT** :
```
srt://sunu-live.broadcastsnplus.com:7000?streamid=read:tv
```

**Playback RTMP** :
```
rtmp://sunu-live.broadcastsnplus.com:1935/republish/tv
```

### Stream Key : `main-live` (Exemple secondaire)

**Ingest RTMP** :
```
Serveur: rtmp://sunu-live.broadcastsnplus.com:1935/live
Stream Key: main-live
```

**Ingest SRT** :
```
srt://sunu-live.broadcastsnplus.com:6000?streamid=publish:main-live
```

**Playback HLS** :
```
https://sunu-live.broadcastsnplus.com/hls/main-live/index.m3u8
```

**Playback SRT** :
```
srt://sunu-live.broadcastsnplus.com:7000?streamid=read:main-live
```

**Playback RTMP** :
```
rtmp://sunu-live.broadcastsnplus.com:1935/republish/main-live
```

---

## 🎯 Workflow Recommandé pour TV 24/7

### 1. Préparation

```bash
# Créer le stream
Nom: "Stream Principal TV"
Stream Key: tv
Input: SRT
Output: HLS
Template: 720p
Auto-restart: ✅ Activé
```

### 2. Configuration Larix

```
Adresse: sunu-live.broadcastsnplus.com
Port: 6000
Stream ID: publish:tv
Bitrate: 1800 kbps
Résolution: 1280x720
FPS: 25
Latency: 2000 ms (3000–4000 ms si réseau instable)
```

### 3. Démarrage

1. Démarrer le stream depuis l'interface
2. Lancer Larix
3. Vérifier le badge **🔴 LIVE**

### 4. Monitoring

- Surveiller le Dashboard
- Vérifier les logs si problème
- Le fallback s'active automatiquement si input perdu

### 5. Enregistrement (optionnel)

- Cliquer sur **⏺️ Enregistrer** pour capturer
- Arrêter quand nécessaire
- Télécharger depuis **Enregistrements**

---

## 🔐 Sécurité

### Changer les Mots de Passe

1. Éditer `.env` :
   ```bash
   ADMIN_USER=votre_username
   ADMIN_PASSWORD=votre_password_securise
   JWT_SECRET=votre_secret_jwt_long_et_aleatoire
   ```

2. Redémarrer l'API :
   ```bash
   docker compose restart api
   ```

### SRT Passphrase

Pour sécuriser l'ingest SRT :
1. Créer/modifier le stream
2. Remplir **SRT Passphrase**
3. Utiliser la même passphrase dans Larix

---

## 📞 Support

**Contact** : Broadcast Sénégal  
**Téléphone** : +221 77 724 56 54

**Documentation** :
- `README.md` : Installation et configuration
- `QUICKSTART.md` : Démarrage rapide
- `MEDIAMTX_FIX_SUMMARY.md` : Dépannage MediaMTX

---

## ✅ Checklist de Démarrage

- [ ] Interface admin accessible
- [ ] Stream créé avec bon template (720p recommandé)
- [ ] OBS/Larix configuré avec bonnes URLs
- [ ] Stream démarré depuis l'interface
- [ ] Badge **🔴 LIVE** visible
- [ ] Playback HLS fonctionne
- [ ] Fallback configuré (fichier `fallback.mp4` présent)
- [ ] Monitoring Grafana accessible
- [ ] Healthcheck API répond `healthy`

---

**🎉 Votre plateforme est prête pour la production !**

---

## 📝 Changelog

### Mise à jour - Guide Broadcast-Grade

**Corrections requises** :
- ✅ **RTMP ingest** : URLs standardisées avec chemin `/live` (ex: `rtmp://sunu-live.broadcastsnplus.com:1935/live` avec Stream Key séparé)
- ✅ **SRT playback** : Format cohérent sans chemin dans URL (ex: `srt://sunu-live.broadcastsnplus.com:7000?streamid=read:<streamKey>`)
- ✅ **Template 1080p** : Ajout d'avertissement déconseillant son utilisation pour contribution terrain au Sénégal (upload limité 1.5–2.5 Mbps)

**Améliorations** :
- ✅ **Nouvelle section** : "Mode TV Principale (Recommandé)" avec recommandation d'utiliser la clé `tv` pour diffusion 24/7
- ✅ **Note Larix** : Ajout de recommandation pour augmenter la latence SRT (3000–4000 ms) en cas de réseau instable
- ✅ **Exemples cohérents** : Utilisation de `tv` comme exemple principal, `main-live` comme exemple secondaire
- ✅ **Documentation alignée** : Conformité avec les meilleures pratiques MediaMTX et contexte sénégalais


# Configuration OBS Studio en SRT - Guide Détaillé

## Problème : "SRT connection closed" dans OBS

Si vous voyez cette erreur dans les logs OBS :
```
[obs-ffmpeg mpegts muxer / libsrt]: SRT connection closed
[obs-ffmpeg mpegts muxer: 'adv_stream']: Failed to open the url or invalid stream
```

## Solution : Configuration Correcte pour OBS

### Méthode 1 : Utiliser le Mode Avancé (Recommandé)

1. **Paramètres** → **Diffusion**
2. **Service** : **Personnalisé**
3. **Serveur** : Utiliser l'un des formats suivants :

#### Format 1 : Avec Stream ID dans l'URL (Recommandé)
```
srt://sunu-live.broadcastsnplus.com:6000?streamid=publish:galsen24
```

#### Format 2 : Séparer l'adresse et le Stream ID
Dans OBS, certains formats nécessitent :
- **Serveur** : `srt://sunu-live.broadcastsnplus.com:6000`
- **Stream Key** : `publish:galsen24`

### Méthode 2 : Utiliser le Mode Avancé avec Output Personnalisé

1. **Paramètres** → **Sortie**
2. **Mode** : **Avancé**
3. **Diffusion** → **Type** : **Service personnalisé**
4. **Serveur** : `srt://sunu-live.broadcastsnplus.com:6000?streamid=publish:galsen24`
5. **Clé de diffusion** : Laisser **vide**

### Configuration des Paramètres SRT dans OBS

Dans **Paramètres** → **Avancé** → **Sortie** :

1. **Type de sortie** : **Diffusion**
2. **Encoder** : x264 ou Apple VT H264 (sur macOS)
3. **Bitrate** : 1800-2000 kbps
4. **Keyframe Interval** : 2 secondes (50 frames à 25fps, 60 frames à 30fps)
5. **Format** : MPEG-TS (pour SRT)

### Paramètres Vidéo

1. **Paramètres** → **Vidéo**
2. **Résolution de base** : 1280x720 (ou votre résolution)
3. **Résolution de sortie** : 1280x720
4. **FPS** : 25 ou 30

### Vérification de la Configuration

#### Test 1 : Vérifier l'URL
L'URL doit être exactement :
```
srt://sunu-live.broadcastsnplus.com:6000?streamid=publish:galsen24
```

**Points importants** :
- Commencer par `srt://` (pas `http://` ou `https://`)
- Le port est `6000` (pas 1935)
- Le Stream ID doit commencer par `publish:`
- Pas d'espace dans l'URL

#### Test 2 : Vérifier le Firewall
Le port 6000/UDP doit être ouvert sur le serveur (déjà fait).

#### Test 3 : Vérifier les Logs
Surveillez les logs MediaMTX :
```bash
docker compose logs -f mediamtx | grep SRT
```

Vous devriez voir une connexion avec votre IP externe (pas 172.19.0.7).

### Problèmes Courants

#### Problème 1 : Format d'URL Incorrect
**Symptôme** : "Failed to open the url"

**Solution** : Vérifiez que l'URL est exactement :
```
srt://sunu-live.broadcastsnplus.com:6000?streamid=publish:galsen24
```

#### Problème 2 : Stream ID Manquant
**Symptôme** : Connexion se ferme immédiatement

**Solution** : Assurez-vous que le Stream ID est dans l'URL avec le préfixe `publish:`

#### Problème 3 : Port Incorrect
**Symptôme** : Timeout

**Solution** : Utilisez le port `6000` (UDP), pas 1935

#### Problème 4 : OBS Version Ancienne
**Symptôme** : Pas d'option SRT

**Solution** : OBS 28.0+ requis pour le support SRT natif. Mettez à jour OBS.

### Alternative : Utiliser RTMP

Si SRT ne fonctionne toujours pas, utilisez RTMP qui est plus simple :

1. **Service** : Personnalisé
2. **Serveur** : `rtmp://sunu-live.broadcastsnplus.com:1935/live`
3. **Clé de diffusion** : `galsen24`

### Test de Connectivité

Testez la connectivité depuis votre Mac :
```bash
# Dans Terminal sur macOS
nc -u -v sunu-live.broadcastsnplus.com 6000
```

Si cela fonctionne, vous devriez voir une connexion.

### Support

Si le problème persiste :
1. Vérifiez les logs OBS complets
2. Vérifiez les logs MediaMTX
3. Testez avec RTMP pour confirmer que le problème est spécifique à SRT


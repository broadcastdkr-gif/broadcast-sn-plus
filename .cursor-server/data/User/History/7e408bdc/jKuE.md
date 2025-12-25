# 📺 Configuration OBS Studio pour GaLSEN24 TV

## Paramètres OBS

### Configuration SRT (Recommandé)

1. **Ouvrez OBS Studio**
2. Allez dans **Paramètres** → **Stream**
3. Configurez :
   - **Service** : Personnalisé
   - **Serveur** : `srt://iptv.broadcastsnplus.com:9999`
   - **Clé de diffusion** : `app/stream`
   - **Protocole** : SRT

### Paramètres SRT avancés

- **Latency** : 2000 ms (ajustable selon votre connexion)
- **Encryption** : 16 (AES-128) - Optionnel
- **Passphrase** : (laissez vide ou configurez si sécurisé)

### Configuration de sortie

**Vidéo :**
- **Encoder** : x264 (ou votre GPU si disponible)
- **Bitrate** : 3000-5000 Kbps (pour 1080p)
- **Keyframe Interval** : 2 secondes
- **Preset** : veryfast ou faster

**Audio :**
- **Bitrate** : 128-160 Kbps
- **Codec** : AAC

## 📡 URLs du flux

Une fois le flux démarré dans OBS, il sera accessible via :

- **LL-HLS (Low Latency)** : `https://iptv.broadcastsnplus.com/app/stream/llhls.m3u8`
- **HLS Standard** : `https://iptv.broadcastsnplus.com/app/stream/playlist.m3u8`

## 🌐 Lecteur Web

Accédez au lecteur pour voir votre flux :

**https://iptv.broadcastsnplus.com/player/**

Le lecteur chargera automatiquement le flux si vous entrez l'URL dans le champ.

## ✅ Vérification

### Vérifier que le flux est reçu

```bash
cd /home/ubuntu/webtv-pro
sudo docker compose logs ovenmediaengine | grep -i "app/stream.*ready"
```

Vous devriez voir : `LLHlsStream(#default#app/stream) - Ready to play`

### Tester le flux

```bash
# Tester le flux HLS
curl -k https://iptv.broadcastsnplus.com/app/stream/llhls.m3u8

# Ou ouvrir dans VLC
vlc https://iptv.broadcastsnplus.com/app/stream/llhls.m3u8
```

## 🔧 Dépannage

### Le flux ne démarre pas

1. Vérifiez que le port 9999 (UDP) est ouvert dans le firewall
2. Vérifiez les logs OME : `sudo docker compose logs ovenmediaengine`
3. Testez la connexion depuis OBS avec les logs ouverts

### Le flux n'est pas accessible

1. Vérifiez que le flux est "Ready to play" dans les logs
2. Attendez quelques secondes après le démarrage
3. Vérifiez que Nginx est démarré : `sudo docker compose ps nginx`

### Latence élevée

- Réduisez la latence SRT dans OBS (2000ms → 1000ms)
- Utilisez LL-HLS au lieu de HLS standard
- Vérifiez votre connexion réseau

---

**Configuration prête !** Lancez votre flux dans OBS et il sera accessible sur votre site web. 📺

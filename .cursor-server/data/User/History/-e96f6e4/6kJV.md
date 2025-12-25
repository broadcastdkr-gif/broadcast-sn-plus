# 🚀 Guide de Démarrage Rapide - WebTV Pro

## Installation en 3 étapes

### 1. Installation automatique

```bash
cd /home/ubuntu
./webtv-pro/install-webtv-pro.sh
```

### 2. Accéder aux interfaces

- **Lecteur Web** : http://VOTRE_IP/player
- **ErsatzTV** : http://VOTRE_IP:8409
- **API OME** : http://VOTRE_IP:8080/v1/stats/current

### 3. Configuration OBS Studio

1. **Paramètres** → **Stream**
2. **Service** : Personnalisé
3. **Serveur** : `srt://VOTRE_IP:9998`
4. **Clé de diffusion** : `stream`
5. **Protocole** : SRT

## Configuration ErsatzTV

1. Ouvrez http://VOTRE_IP:8409
2. Créez un compte admin
3. **Collections** → Ajoutez vos vidéos
4. **Channels** → Créez votre chaîne
5. **Schedules** → Créez votre grille
6. **Output** → Configurez RTMP vers `rtmp://localhost:1935/app/stream`

## URL du flux HLS

Une fois le flux démarré (OBS ou ErsatzTV), accédez à :

```
http://VOTRE_IP/app/stream/playlist.m3u8
```

## Commandes essentielles

```bash
cd /home/ubuntu/webtv-pro

# Démarrer
docker compose up -d

# Logs
docker compose logs -f

# Arrêter
docker compose down

# Redémarrer
docker compose restart
```

## Vérification

```bash
# Vérifier que les services tournent
docker compose ps

# Tester l'API OME
curl http://localhost:8080/v1/stats/current

# Voir les logs en temps réel
docker compose logs -f ovenmediaengine
```

## Problèmes courants

### Le flux ne démarre pas
- Vérifiez les logs : `docker compose logs ovenmediaengine`
- Vérifiez que le port 9998 est ouvert : `sudo netstat -tuln | grep 9998`

### ErsatzTV ne se connecte pas
- Vérifiez que OME est démarré : `docker compose ps`
- Testez RTMP : `ffmpeg -re -i test.mp4 -c copy -f flv rtmp://localhost:1935/app/stream`

---

📚 Documentation complète : `README-WEBTV-PRO.md`

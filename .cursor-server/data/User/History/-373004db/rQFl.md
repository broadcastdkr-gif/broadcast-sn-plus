# 🚀 Démarrage Rapide - GaLSEN24 TV

## Démarrage en une commande

```bash
cd /home/ubuntu/webtv-pro
./start-webtv.sh
```

Ce script va :
1. ✅ Générer la programmation automatique
2. ✅ Démarrer tous les services Docker
3. ✅ Afficher les URLs d'accès

## Services disponibles

### 🌐 Accès Web

- **Lecteur Vidéo** : https://iptv.broadcastsnplus.com/player/
- **ErsatzTV** : http://VOTRE_IP:8409
- **API OME** : https://iptv.broadcastsnplus.com/v1/stats/current

### 📺 Streaming

- **Flux HLS** : https://iptv.broadcastsnplus.com/app/stream/playlist.m3u8
- **SRT (OBS)** : `srt://iptv.broadcastsnplus.com:9999`
- **Clé de diffusion** : `app/stream`

## Commandes utiles

### Gestion des services

```bash
cd /home/ubuntu/webtv-pro

# Démarrer
sudo docker compose up -d

# Arrêter
sudo docker compose down

# Redémarrer
sudo docker compose restart

# Voir les logs
sudo docker compose logs -f

# Statut
sudo docker compose ps
```

### Génération de programmation

```bash
# Régénérer la programmation
npm run build-schedule

# Ou directement
/snap/bin/node scheduler/build.js
```

### Vérification

```bash
# Vérifier les services
sudo docker compose ps

# Tester ErsatzTV
curl http://localhost:8409/api/status

# Tester le lecteur
curl -k https://iptv.broadcastsnplus.com/player/
```

## Configuration ErsatzTV

1. **Accéder à l'interface** : http://VOTRE_IP:8409
2. **Créer un compte admin** (première connexion)
3. **Créer les Collections** :
   - Importez les fichiers depuis `scheduler/output/blocks/*.json`
   - Ou créez manuellement depuis `/ersatztv/media/`
4. **Configurer la grille** :
   - Créez un Schedule
   - Ajoutez les blocs selon les horaires
5. **Configurer la sortie** :
   - RTMP vers : `rtmp://localhost:1935/app/stream`
6. **Activer le playout** !

## Configuration OBS Studio

Pour envoyer un flux en direct :

1. **Paramètres** → **Stream**
2. **Service** : Personnalisé
3. **Serveur** : `srt://iptv.broadcastsnplus.com:9999`
4. **Clé de diffusion** : `app/stream`
5. **Protocole** : SRT

## Fichiers générés

```
scheduler/output/
├── final_playlist.json    # Playlist complète 24h
├── summary.json           # Statistiques
└── blocks/
    ├── morning.json       # Réveil GaLSEN
    ├── news_loop.json     # Info Continu
    ├── talk_societe.json  # Parlons-en !
    ├── journal_midi.json  # Journal de Midi
    ├── docs.json          # GaLSEN Doc
    ├── urban24.json       # Urban24
    ├── diaspora.json      # Diaspora Connect
    ├── sport.json         # Mag Sport
    ├── flash.json         # Le Flash
    ├── grand_journal.json # Grand Journal
    ├── magazine.json      # Magazine du Soir
    ├── galsen_show.json   # GaLSEN Show
    └── night_replay.json  # Rediffusions
```

## Automatisation quotidienne

Pour générer automatiquement la programmation chaque jour :

```bash
# Ajouter au crontab
crontab -e

# Générer à 2h du matin chaque jour
0 2 * * * cd /home/ubuntu/webtv-pro && /snap/bin/node scheduler/build.js >> /var/log/galsen24-scheduler.log 2>&1
```

## Dépannage

### Services ne démarrent pas

```bash
# Vérifier les logs
sudo docker compose logs

# Redémarrer
sudo docker compose restart
```

### ErsatzTV inaccessible

```bash
# Vérifier le port
sudo netstat -tuln | grep 8409

# Vérifier les logs
sudo docker compose logs ersatztv
```

### Programmation vide

- Vérifiez que des vidéos sont dans `/ersatztv/media/`
- Vérifiez les noms de fichiers (tags)
- Régénérez : `npm run build-schedule`

---

**GaLSEN24 TV** - Prêt à diffuser ! 📺

# Solution IPTV Complète - Documentation

Solution IPTV gratuite et complète basée sur Xtream UI, avec support du timeshift/replay, EPG, et gestion des flux M3U.

## 📋 Vue d'ensemble

Ce projet fournit une solution IPTV complète incluant :
- **Xtream UI** : Panel d'administration et serveur de streaming
- **Timeshift/Replay** : Enregistrement automatique des chaînes
- **EPG** : Guide des programmes télévisés
- **Gestion des flux M3U** : Import et gestion des playlists
- **Monitoring** : Surveillance des services en temps réel
- **Backup/Restauration** : Sauvegarde automatique de la configuration

## 🚀 Installation

### Installation Xtream UI 2025 (Recommandée)

**Nouvelle version avec installation automatique des chaînes françaises :**

```bash
sudo ./install-xtreamui-2025.sh
```

Ce script installe :
- Xtream UI 2025 (dernière version)
- Nginx configuré sur le port 80 (accès direct sans :8000)
- **5000+ chaînes françaises** importées automatiquement
- **EPG français** configuré automatiquement
- Mise à jour quotidienne de l'EPG
- Toutes les dépendances nécessaires

### Installation classique (ancienne méthode)

```bash
sudo ./install-iptv-complete.sh
```

Ce script installe :
- Toutes les dépendances nécessaires
- Xtream UI (version gratuite)
- Nginx pour l'accès web
- MariaDB pour la base de données
- Configuration du timeshift/replay
- Configuration de l'EPG
- Scripts de gestion

### Accès après installation

**Avec Xtream UI 2025 (nouvelle installation) :**
- **Panel Admin** : http://51.75.204.180
  - Utilisateur par défaut : `admin`
  - Mot de passe par défaut : `admin` (⚠️ changez-le immédiatement!)
- **Player Web** : http://51.75.204.180/player
- **API/Streaming** : http://51.75.204.180/get.php (pour applications IPTV)

**Avec installation classique :**
- **Panel Admin** : http://51.75.204.180:8000
  - Utilisateur par défaut : `admin`
  - Mot de passe par défaut : `admin` (⚠️ changez-le immédiatement!)
- **Player Web** : http://51.75.204.180:8000/player

## 📚 Scripts disponibles

### 1. `iptv-manager.sh` - Gestion principale

Script unifié pour gérer tous les aspects du système IPTV.

```bash
# Afficher le statut des services
./iptv-manager.sh status

# Redémarrer tous les services
sudo ./iptv-manager.sh restart

# Mettre à jour l'EPG
sudo ./iptv-manager.sh epg-update

# Ajouter un flux M3U
./iptv-manager.sh add-stream 'https://example.com/playlist.m3u' 'France'

# Configurer le timeshift
sudo ./iptv-manager.sh setup-timeshift

# Afficher les logs
./iptv-manager.sh logs

# Monitoring en temps réel
./iptv-manager.sh monitor

# Aide
./iptv-manager.sh help
```

### 2. `add-m3u-streams.sh` - Ajout de flux M3U

Ajoute des playlists M3U au système.

```bash
# Ajouter une playlist avec catégorie
./add-m3u-streams.sh 'https://example.com/playlist.m3u' 'France'

# Ajouter une playlist (catégorie par défaut: General)
./add-m3u-streams.sh 'https://example.com/playlist.m3u'
```

### 3. `setup-timeshift.sh` - Configuration Timeshift

Configure l'enregistrement automatique des chaînes.

```bash
sudo ./setup-timeshift.sh
```

Après l'installation :
1. Copiez le fichier de configuration exemple :
   ```bash
   cp /opt/iptv/timeshift/config/streams.conf.example /opt/iptv/timeshift/config/streams.conf
   ```

2. Éditez le fichier et ajoutez vos streams :
   ```bash
   nano /opt/iptv/timeshift/config/streams.conf
   ```

3. Activez le service :
   ```bash
   sudo systemctl enable iptv-timeshift
   sudo systemctl start iptv-timeshift
   ```

### 4. `backup-iptv.sh` - Sauvegarde/Restauration

Gère les sauvegardes de la configuration.

```bash
# Créer une sauvegarde
sudo ./backup-iptv.sh

# Lister les sauvegardes
sudo ./backup-iptv.sh list

# Restaurer une sauvegarde
sudo ./backup-iptv.sh restore /home/ubuntu/iptv-backups/iptv_backup_YYYYMMDD_HHMMSS.tar.gz
```

Les sauvegardes incluent :
- Configuration Xtream UI
- Configuration Nginx
- Scripts IPTV
- Configuration Timeshift
- Playlists
- Base de données MariaDB

### 5. `monitor-iptv.sh` - Monitoring temps réel

Affiche le monitoring en temps réel des services.

```bash
./monitor-iptv.sh
```

Affiche :
- Statut des services
- Utilisation des ressources (CPU, RAM, Disque)
- Nombre de fichiers replay
- Statut de l'EPG
- Accès aux services

### 6. `configure-epg-xtream.sh` - Configuration EPG

Configure l'EPG pour Xtream UI.

```bash
sudo ./configure-epg-xtream.sh
```

## 📺 Configuration des chaînes

### Ajouter des chaînes dans Xtream UI

1. Connectez-vous au panel admin : http://51.75.204.180:8000
2. Allez dans **Streams** → **Live Streams**
3. Cliquez sur **Import M3U** ou **Add Stream**
4. Entrez l'URL de votre playlist M3U ou uploadez un fichier
5. Configurez les catégories (France, Belgique, Suisse, etc.)

### Sources de flux M3U gratuits

- **France** : Recherchez "m3u france gratuit"
- **Belgique** : Recherchez "m3u belgique gratuit"
- **Suisse** : Recherchez "m3u suisse gratuit"
- **Monde** : https://github.com/iptv-org/iptv

## ⏯️ Replay / Timeshift

Les enregistrements sont stockés dans :
- `/opt/iptv/replay/24h/` - Enregistrements 24 heures
- `/opt/iptv/replay/48h/` - Enregistrements 48 heures
- `/opt/iptv/replay/7j/` - Enregistrements 7 jours

### Enregistrer un flux manuellement

```bash
/opt/iptv/scripts/record_stream.sh <URL_STREAM> <DURÉE_HEURES> <NOM_FICHIER>
```

Exemple :
```bash
/opt/iptv/scripts/record_stream.sh 'http://example.com/stream.m3u8' 24 'TF1'
```

### Accès aux replays

Les replays sont accessibles via :
- **Web** : http://51.75.204.180/replay/
- **Fichiers** : `/opt/iptv/replay/`

## 📅 EPG (Guide TV)

L'EPG est téléchargé automatiquement chaque jour à 3h du matin.

### Fichiers EPG

- **Fichier principal** : `/opt/iptv/epg/epg_fr.xml`
- **Accès web** : http://51.75.204.180/epg/epg_fr.xml

### Mise à jour manuelle

```bash
sudo /opt/iptv/scripts/download_epg.sh
```

Ou via le manager :
```bash
sudo ./iptv-manager.sh epg-update
```

### Configuration dans Xtream UI

1. Connectez-vous au panel admin
2. Allez dans **Settings** → **EPG**
3. Entrez l'URL : `http://51.75.204.180/epg/epg_fr.xml`
4. Cliquez sur **Update EPG**

Ou utilisez le script automatique :
```bash
sudo ./configure-epg-xtream.sh
```

## 🎬 VOD / Films / Séries

Pour la VOD (Videos On Demand), utilisez **Stremio** avec l'addon **Torrentio** :

1. Installez Stremio sur votre appareil :
   - Windows/Mac/Linux : https://www.stremio.com/downloads
   - Android : Play Store
   - iOS : App Store

2. Ajoutez l'addon Torrentio :
   - Visitez : https://torrentio.strem.fun
   - Configurez et installez l'addon

3. Profitez de la bibliothèque illimitée de films et séries !

## 🔒 Sécurité

### Changer le mot de passe admin

1. Connectez-vous au panel : http://51.75.204.180:8000
2. Allez dans **Settings** → **Users**
3. Modifiez le mot de passe de l'utilisateur `admin`

### Activer HTTPS/SSL

Pour activer HTTPS avec Let's Encrypt :

```bash
sudo certbot --nginx -d votre-domaine.com
```

Note : Let's Encrypt nécessite un nom de domaine valide.

## 🔧 Dépannage

### Vérifier le statut des services

```bash
./iptv-manager.sh status
```

### Consulter les logs

```bash
./iptv-manager.sh logs
```

### Logs spécifiques

- **Xtream UI** : `/home/xtreamcodes/iptv_xtream_codes/logs/`
- **Nginx** : `/var/log/nginx/error.log`
- **EPG** : `/var/log/epg_update.log`
- **Timeshift** : `/var/log/timeshift_monitor.log`

### Redémarrer les services

```bash
sudo ./iptv-manager.sh restart
```

### Problèmes courants

1. **Xtream UI ne démarre pas**
   - Vérifiez les logs : `/home/xtreamcodes/iptv_xtream_codes/logs/`
   - Vérifiez que MariaDB est démarré : `sudo systemctl status mariadb`

2. **Les flux ne fonctionnent pas**
   - Vérifiez que les URLs sont valides
   - Testez les URLs dans VLC ou un autre lecteur
   - Vérifiez les logs dans Xtream UI

3. **L'EPG ne se met pas à jour**
   - Vérifiez la connexion internet
   - Vérifiez les logs : `/var/log/epg_update.log`
   - Téléchargez manuellement : `sudo /opt/iptv/scripts/download_epg.sh`

## 📁 Structure des répertoires

```
/home/ubuntu/
├── install-iptv-complete.sh      # Script d'installation principal
├── add-m3u-streams.sh             # Ajout de flux M3U
├── setup-timeshift.sh             # Configuration timeshift
├── iptv-manager.sh                # Gestion principale
├── backup-iptv.sh                 # Sauvegarde/restauration
├── monitor-iptv.sh                # Monitoring temps réel
├── configure-epg-xtream.sh        # Configuration EPG
└── README.md                      # Cette documentation

/opt/iptv/
├── scripts/                       # Scripts utilitaires
│   ├── record_stream.sh          # Enregistrement de flux
│   ├── download_epg.sh          # Téléchargement EPG
│   └── iptv-manager.sh           # Gestion (copie)
├── replay/                       # Enregistrements
│   ├── 24h/                     # 24 heures
│   ├── 48h/                     # 48 heures
│   └── 7j/                      # 7 jours
├── epg/                          # Fichiers EPG
│   └── epg_fr.xml               # EPG français
├── playlists/                    # Playlists M3U sauvegardées
└── timeshift/                    # Configuration timeshift
    └── config/
        └── streams.conf         # Configuration des streams
```

## 🔄 Maintenance

### Mise à jour quotidienne automatique

L'EPG est mis à jour automatiquement chaque jour à 3h du matin via cron.

### Nettoyage des anciens replays

Les fichiers replay sont automatiquement supprimés après 7 jours (configuré dans `record_stream.sh`).

### Sauvegarde automatique

Les sauvegardes sont conservées pendant 7 jours (les 7 plus récentes sont gardées).

## 📞 Support

En cas de problème :

1. Vérifiez les logs : `./iptv-manager.sh logs`
2. Vérifiez le statut : `./iptv-manager.sh status`
3. Consultez la documentation Xtream UI : https://github.com/prom1/xtream-ui-free

## 📝 Notes importantes

- ⚠️ **Changez le mot de passe admin par défaut** immédiatement après l'installation
- ⚠️ Les flux IPTV gratuits peuvent être instables ou disparaître
- ⚠️ Respectez les droits d'auteur et les conditions d'utilisation des flux
- 💡 Utilisez un VPS avec suffisamment de bande passante pour le streaming
- 💡 Configurez un firewall pour sécuriser votre serveur

## 🎯 Prochaines étapes

1. ✅ Installer le système : `sudo ./install-iptv-complete.sh`
2. ✅ Changer le mot de passe admin
3. ✅ Ajouter vos flux M3U : `./iptv-manager.sh add-stream <url>`
4. ✅ Configurer l'EPG : `sudo ./configure-epg-xtream.sh`
5. ✅ Configurer le timeshift (optionnel) : `sudo ./setup-timeshift.sh`
6. ✅ Créer une sauvegarde : `sudo ./backup-iptv.sh`

---

**Bonne utilisation ! 📺**


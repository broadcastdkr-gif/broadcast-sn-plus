# 🚀 COMMENCEZ ICI - Guide de Démarrage Rapide

Bienvenue dans votre infrastructure IPTV professionnelle ! Suivez ces étapes pour démarrer.

## ⚡ Démarrage en 3 Étapes

### Étape 1 : Vérifier l'Installation (2 minutes)

```bash
cd /home/ubuntu/ovenmedia

# Vérifier que tout est installé
./scripts/status.sh

# Tester la configuration complète
./scripts/auto-setup.sh
```

### Étape 2 : Configurer Nginx Proxy Manager (10 minutes)

**URGENT** : Vous voyez actuellement la page par défaut sur `http://51.75.204.180/`

1. **Accédez à l'interface admin** :
   ```
   http://51.75.204.180:81
   ```
   - Email : `admin@example.com`
   - Password : `changeme`
   - **⚠️ Changez le mot de passe immédiatement !**

2. **Suivez le guide interactif** :
   ```bash
   ./scripts/setup-npm.sh
   ```

3. **Configurez les Proxy Hosts** :
   - **Streams** : `iptv.broadcastsnplus.com` → Port `3333`
   - **Interfaces** : `iptv.broadcastsnplus.com` → Port `8080`
   - Activez SSL avec Let's Encrypt pour les deux

### Étape 3 : Configuration DNS (5 minutes)

Dans votre gestionnaire DNS, ajoutez :
```
Type    Name                        Value
A       iptv.broadcastsnplus.com   51.75.204.180
```

Attendez 5-10 minutes pour la propagation DNS.

## ✅ Vérification

Une fois configuré, testez :

```bash
# Vérifier le statut
./scripts/status.sh

# Tester un stream
# Dans OBS :
# - Serveur : rtmp://iptv.broadcastsnplus.com:1935
# - Clé : stream1/stream

# Vérifier l'interface admin
# https://iptv.broadcastsnplus.com/admin
```

## 🔧 Scripts Disponibles

| Script | Description | Usage |
|--------|-------------|-------|
| `status.sh` | Statut complet du système | `./scripts/status.sh` |
| `auto-setup.sh` | Configuration automatique | `./scripts/auto-setup.sh` |
| `backup.sh` | Backup manuel | `./scripts/backup.sh` |
| `monitor.sh` | Monitoring des streams | `./scripts/monitor.sh` |
| `health-check.sh` | Vérification de santé | `./scripts/health-check.sh` |
| `secure-setup.sh` | Sécurisation serveur | `sudo ./scripts/secure-setup.sh` |
| `setup-npm.sh` | Guide NPM | `./scripts/setup-npm.sh` |
| `update.sh` | Mise à jour système | `./scripts/update.sh --backup` |
| `record-stream.sh` | Enregistrer un stream | `./scripts/record-stream.sh stream1` |
| `rotate-logs.sh` | Rotation des logs | `./scripts/rotate-logs.sh` |
| `notify-telegram.sh` | Notification Telegram | `./scripts/notify-telegram.sh "Message"` |

## 📚 Documentation

- **README.md** : Documentation complète
- **QUICK-START.md** : Guide détaillé de démarrage
- **IMPROVEMENTS.md** : Toutes les améliorations disponibles
- **DEPLOYMENT-CHECKLIST.md** : Checklist de déploiement
- **API-ENDPOINTS.md** : Documentation API

## 🎯 Prochaines Étapes

1. ✅ Configurez Nginx Proxy Manager (URGENT)
2. ✅ Configurez DNS
3. ✅ Testez un stream
4. ⬜ Configurez les backups automatiques (cron)
5. ⬜ Sécurisez le serveur (`sudo ./scripts/secure-setup.sh`)
6. ⬜ Configurez les notifications Telegram (optionnel)

## 🆘 Besoin d'Aide ?

1. Consultez `QUICK-START.md` pour les instructions détaillées
2. Consultez `DEPLOYMENT-CHECKLIST.md` pour la checklist complète
3. Vérifiez les logs : `docker compose logs -f`

---

**Votre infrastructure est prête ! Commencez par configurer Nginx Proxy Manager.** 🚀

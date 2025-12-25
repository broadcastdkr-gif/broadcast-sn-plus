# 🚀 Guide de Démarrage Rapide - Configuration Complète

## Étape 1 : Configuration Nginx Proxy Manager

Vous voyez actuellement la page par défaut de Nginx Proxy Manager sur `http://51.75.204.180/`.

### 1.1 Accès à l'Interface d'Administration

1. Ouvrez : **http://51.75.204.180:81**
2. Connectez-vous avec :
   - **Email** : `admin@example.com`
   - **Password** : `changeme`
3. **⚠️ IMPORTANT** : Changez immédiatement le mot de passe !

### 1.2 Configuration Automatique

Exécutez le script d'aide :
```bash
cd /home/ubuntu/ovenmedia
./scripts/setup-npm.sh
```

Ce script vous donnera toutes les instructions détaillées.

### 1.3 Configuration Manuelle (Recommandée)

#### Proxy Host 1 : Streams HLS/LL-HLS

1. Cliquez sur **"Proxy Hosts"** → **"Add Proxy Host"**
2. **Details** :
   - Domain Names : `iptv.broadcastsnplus.com`
   - Scheme : `http`
   - Forward Hostname/IP : `127.0.0.1`
   - Forward Port : `3333`
   - ✅ Websockets Support
   - ✅ Block Common Exploits
3. **SSL** :
   - ✅ SSL Certificate
   - Request a new SSL Certificate
   - ✅ Force SSL
   - ✅ HTTP/2 Support
   - ✅ I Agree to the Let's Encrypt Terms of Service
4. Cliquez **"Save"**

#### Proxy Host 2 : Interfaces Web

1. **Add Proxy Host**
2. **Details** :
   - Domain Names : `iptv.broadcastsnplus.com` (ou `www.iptv.broadcastsnplus.com`)
   - Forward Hostname/IP : `127.0.0.1`
   - Forward Port : `8080`
   - ✅ Block Common Exploits
3. **SSL** : Même configuration que Proxy Host 1
4. **Advanced** : Ajoutez cette configuration pour gérer les routes :
   ```nginx
   location /api/ {
       proxy_pass http://127.0.0.1:8081;
       proxy_set_header Host $host;
   }
   ```
5. Cliquez **"Save"**

### 1.4 Configuration DNS

Dans votre gestionnaire DNS, ajoutez :

```
Type    Name                        Value
A       iptv.broadcastsnplus.com   51.75.204.180
A       www.iptv.broadcastsnplus.com 51.75.204.180 (optionnel)
```

**⏳ Attendez 5-10 minutes** pour la propagation DNS.

## Étape 2 : Vérification

### 2.1 Vérifier les Services

```bash
cd /home/ubuntu/ovenmedia
docker compose ps
```

Tous les services doivent être "Up" et "healthy".

### 2.2 Tester l'API

```bash
curl -u "admin:ome-iptv-2025" http://localhost:8081/v1/stats/current
```

### 2.3 Tester les Interfaces

- Interface admin : http://51.75.204.180:8080/admin
- Interface publique : http://51.75.204.180:8080/stream1

## Étape 3 : Configuration des Backups

### 3.1 Backup Manuel

```bash
./scripts/backup.sh
```

### 3.2 Backup Automatique (Cron)

```bash
crontab -e
```

Ajoutez :
```bash
# Backup quotidien à 2h du matin
0 2 * * * cd /home/ubuntu/ovenmedia && ./scripts/backup.sh >> ./logs/backup.log 2>&1
```

## Étape 4 : Monitoring

### 4.1 Monitoring des Streams

```bash
./scripts/monitor.sh
```

### 4.2 Health Check Automatique

```bash
# Toutes les 5 minutes
*/5 * * * * cd /home/ubuntu/ovenmedia && ./scripts/health-check.sh
```

## Étape 5 : Sécurité (Recommandé)

### 5.1 Changer le Mot de Passe API

Éditez `conf/Server.xml` :
```xml
<AccessToken>admin:VOTRE_NOUVEAU_MOT_DE_PASSE</AccessToken>
```

Puis redémarrez :
```bash
docker compose restart ovenmediaengine
```

### 5.2 Configurer le Firewall

```bash
sudo ufw allow 80/tcp
sudo ufw allow 443/tcp
sudo ufw allow 1935/tcp
sudo ufw allow 9000/udp
sudo ufw allow 3333/tcp
sudo ufw allow 10000:10010/udp
sudo ufw allow 22/tcp
sudo ufw enable
```

### 5.3 Restreindre l'Accès au Port 81

Le port 81 (Nginx Proxy Manager) ne doit être accessible que depuis votre IP :
```bash
sudo ufw allow from VOTRE_IP to any port 81
```

## Étape 6 : Test d'un Stream

### 6.1 Configuration OBS Studio

1. Ouvrez OBS Studio
2. Paramètres → Stream
3. Service : **Personnalisé**
4. **Option A (simple)** :
   - Serveur : `rtmp://iptv.broadcastsnplus.com:1935`
   - Clé de stream : `stream1/stream`
5. **Option B (recommandée)** :
   - Serveur : `rtmp://iptv.broadcastsnplus.com:1935/stream1`
   - Clé de stream : `stream`
6. Cliquez **"OK"** et **"Démarrer l'envoi"**

### 6.2 Vérification

- Interface admin : https://iptv.broadcastsnplus.com/admin
- Interface publique : https://iptv.broadcastsnplus.com/stream1

Le stream devrait apparaître comme "EN DIRECT" dans l'interface admin.

## ✅ Checklist de Déploiement

- [ ] Nginx Proxy Manager configuré avec HTTPS
- [ ] DNS configuré et propagé
- [ ] Tous les services Docker sont "Up"
- [ ] API accessible
- [ ] Interfaces web accessibles
- [ ] Backup automatique configuré
- [ ] Monitoring actif
- [ ] Firewall configuré
- [ ] Mot de passe API changé
- [ ] Test de stream réussi

## 🆘 Dépannage

### Le domaine ne fonctionne pas

1. Vérifiez la propagation DNS : `dig iptv.broadcastsnplus.com`
2. Vérifiez que le port 80 est ouvert
3. Attendez 10-15 minutes après la configuration DNS

### Les certificats SSL ne se génèrent pas

1. Vérifiez que le port 80 est accessible depuis l'extérieur
2. Vérifiez que le domaine pointe bien vers l'IP
3. Vérifiez les logs : `docker compose logs nginx-proxy-manager`

### L'interface admin ne charge pas les données

1. Vérifiez que OvenMediaEngine est démarré : `docker compose ps`
2. Testez l'API : `curl -u "admin:ome-iptv-2025" http://localhost:8081/v1/stats/current`
3. Vérifiez les logs : `docker compose logs nginx-web`

## 📚 Documentation Complète

- **README.md** : Documentation principale
- **IMPROVEMENTS.md** : Guide des améliorations professionnelles
- **API-ENDPOINTS.md** : Documentation de l'API

---

**Votre infrastructure IPTV est maintenant prête ! 🎉**

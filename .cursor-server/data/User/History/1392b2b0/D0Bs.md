# 🚀 Guide Opérationnel - Mise en Production de votre Plateforme IPTV

Ce guide vous accompagne étape par étape pour rendre votre plateforme IPTV **100% opérationnelle** et prête pour la production.

## 📋 Table des Matières

1. [Vérification Préalable](#1-vérification-préalable)
2. [Configuration DNS](#2-configuration-dns)
3. [Configuration Nginx Proxy Manager](#3-configuration-nginx-proxy-manager)
4. [Configuration SSL/HTTPS](#4-configuration-sslhttps)
5. [Test des Streams](#5-test-des-streams)
6. [Configuration des Interfaces Web](#6-configuration-des-interfaces-web)
7. [Sécurisation](#7-sécurisation)
8. [Monitoring et Alertes](#8-monitoring-et-alertes)
9. [Vérification Finale](#9-vérification-finale)
10. [Maintenance et Support](#10-maintenance-et-support)

---

## 1. Vérification Préalable

### 1.1 Vérifier que tous les services sont démarrés

```bash
cd /home/ubuntu/ovenmedia
docker compose ps
```

**Résultat attendu :** Tous les services doivent être "Up" et "healthy" pour OvenMediaEngine.

**Si un service est arrêté :**
```bash
docker compose up -d
docker compose logs -f [nom-du-service]
```

### 1.2 Vérifier l'accessibilité de l'API

```bash
curl -u "admin:ome-iptv-2025" http://localhost:8081/v1/stats/current
```

**Résultat attendu :** JSON avec `"message":"OK"`

### 1.3 Vérifier les interfaces web locales

```bash
# Interface admin
curl -s http://localhost:8080/admin | grep -q "OvenMediaEngine" && echo "✅ Admin OK" || echo "❌ Admin KO"

# Interface publique
curl -s http://localhost:8080/stream1 | grep -q "OvenPlayer" && echo "✅ Public OK" || echo "❌ Public KO"
```

### 1.4 Vérifier les ports ouverts

```bash
sudo ss -tuln | grep -E ":(80|443|1935|9000|3333|8080|8081|81)"
```

**Ports requis (mode prod recommandé) :**
- ✅ 80/443 (HTTP/HTTPS - Nginx Proxy Manager)
- ✅ 1935/tcp (RTMP ingest)
- ✅ 9000/udp (SRT ingest)
- ✅ 9998/udp (SRT sortie/lecture)
- ✅ 10000-10010/udp (WebRTC ICE si utilisé)

**Ports internes / restreints (normal) :**
- 🔒 81/tcp (Interface NPM) : restreint à votre IP (ou VPN)
- 🔒 8080/tcp (nginx-web) : upstream interne (NPM → nginx-web)
- 🔒 8081/tcp (API OME) : interne
- (optionnel) 3000/9090/3100/9100/7979 : monitoring/logging (restreints à votre IP)

> ⚠️ Important (UFW + Docker) : si vous activez UFW, NPM (bridge Docker) doit pouvoir joindre `nginx-web:8080`.  
> Autorisez **uniquement** les bridges Docker :
> `sudo ufw allow from 172.16.0.0/12 to any port 8080 proto tcp`

### 1.5 Obtenir l'IP publique de votre serveur

```bash
curl -s ifconfig.me
# ou
hostname -I | awk '{print $1}'
```

**Notez cette IP** : `VOTRE_IP_PUBLIQUE` (exemple : `51.75.204.180`)

---

## 2. Configuration DNS

### 2.1 Accéder à votre gestionnaire DNS

Connectez-vous à votre fournisseur DNS (Cloudflare, OVH, GoDaddy, etc.)

### 2.2 Créer les enregistrements DNS

Ajoutez les enregistrements suivants :

```
Type    Nom                              Valeur              TTL
A       iptv.broadcastsnplus.com         VOTRE_IP_PUBLIQUE   3600
```

**Exemple :**
```
A       iptv.broadcastsnplus.com         51.75.204.180       3600
```

### 2.3 Vérifier la propagation DNS

Attendez 5-10 minutes, puis vérifiez :

```bash
# Vérifier la résolution DNS
nslookup iptv.broadcastsnplus.com

# ou
dig iptv.broadcastsnplus.com +short
```

**Résultat attendu :** Votre IP publique doit être retournée.

**Test en ligne :** https://www.whatsmydns.net/#A/iptv.broadcastsnplus.com

> ⏰ **Important :** Attendez que le DNS soit propagé avant de continuer (peut prendre jusqu'à 24h, généralement 5-30 minutes).

---

## 3. Configuration Nginx Proxy Manager

### 3.1 Accéder à Nginx Proxy Manager

1. Ouvrez votre navigateur
2. Allez sur : `http://VOTRE_IP_PUBLIQUE:81`
3. Connectez-vous avec vos identifiants NPM
   - **Première connexion (installation neuve)** : `admin@example.com` / `changeme`
   - **Sinon** : utilisez l’email/mot de passe que vous avez déjà défini

### 3.2 Changer le mot de passe (OBLIGATOIRE)

1. Cliquez sur votre profil (en haut à droite)
2. Allez dans **"Change Password"**
3. Entrez un mot de passe fort
4. Sauvegardez

> 🔒 **Sécurité :** Utilisez un mot de passe fort (minimum 16 caractères, majuscules, minuscules, chiffres, symboles).

### 3.3 Créer le Proxy Host principal (recommandé)

1. Cliquez sur **"Proxy Hosts"** dans le menu de gauche
2. Cliquez sur **"Add Proxy Host"**

**Onglet "Details" :**
- **Domain Names :** `iptv.broadcastsnplus.com`
- **Scheme :** `http`
- **Forward Hostname/IP :** `172.17.0.1` *(gateway Docker → votre VPS)*  
  *(important : `127.0.0.1` ne fonctionne pas depuis le conteneur NPM)*
- **Forward Port :** `8080` *(nginx-web : player + proxy LL‑HLS + API via `/api/`)*
- ✅ Cochez **"Block Common Exploits"**
- ✅ Cochez **"Websockets Support"**
- ✅ Cochez **"Access List"** → Créez une liste "Public" (vide, pas d'auth)

**Onglet "SSL" :**
- ✅ Cochez **"SSL Certificate"**
- Sélectionnez **"Request a new SSL Certificate"**
- ✅ Cochez **"Force SSL"**
- ✅ Cochez **"HTTP/2 Support"**
- ✅ Cochez **"I Agree to the Let's Encrypt Terms of Service"**
- Cliquez sur **"Save"**

**Attendez 2-3 minutes** pour que Let's Encrypt génère le certificat.

> ✅ Avec ce Proxy Host unique, le domaine sert :
> - le **player** (`/stream1`, `/stream2`…)
> - les playlists/segments LL‑HLS (`/stream1/stream/...`)
> - l’API via `/api/` (proxy géré par `nginx-web`)

### 3.5 Vérifier les Proxy Hosts

Dans la liste des Proxy Hosts, vous devriez voir :
- ✅ `iptv.broadcastsnplus.com` → `172.17.0.1:8080`

Les deux doivent avoir un certificat SSL valide (icône verte).

---

## 4. Configuration SSL/HTTPS

### 4.1 Vérifier les certificats SSL

Dans Nginx Proxy Manager, vérifiez que :
- ✅ Les certificats sont **"Valid"** (icône verte)
- ✅ **"Force SSL"** est activé
- ✅ **"HTTP/2 Support"** est activé

### 4.2 Tester HTTPS

```bash
# Tester le certificat SSL
curl -I https://iptv.broadcastsnplus.com

# Vérifier la redirection HTTP → HTTPS
curl -I http://iptv.broadcastsnplus.com
```

**Résultat attendu :** Redirection `301` ou `302` vers HTTPS.

### 4.3 Vérifier en ligne

Visitez : https://www.ssllabs.com/ssltest/analyze.html?d=iptv.broadcastsnplus.com

**Objectif :** Note minimale **B** (idéalement **A** ou **A+**).

---

## 5. Test des Streams

### 5.1 Configuration OBS Studio

1. Ouvrez **OBS Studio**
2. Allez dans **"Paramètres"** → **"Diffusion"**
3. Configurez :
   - **Service :** Personnalisé
   - **Option A (simple)** :
     - **Serveur :** `rtmp://iptv.broadcastsnplus.com:1935`
     - **Clé de stream :** `stream1/stream`
   - **Option B (recommandée)** :
     - **Serveur :** `rtmp://iptv.broadcastsnplus.com:1935/stream1`
     - **Clé de stream :** `stream`

4. Cliquez sur **"OK"**

### 5.2 Démarrer un stream de test

1. Dans OBS, cliquez sur **"Commencer la diffusion"**
2. Attendez 10-15 secondes
3. Vérifiez les logs OBS (pas d'erreur)

### 5.3 Vérifier que le stream est actif

```bash
# Vérifier via l'API
curl -u "admin:ome-iptv-2025" \
  http://localhost:8081/v1/stats/current/vhosts/app/apps/stream1

# Vérifier les connexions
curl -u "admin:ome-iptv-2025" \
  http://localhost:8081/v1/stats/current | grep -o '"totalConnections":[0-9]*'
```

**Résultat attendu :** `"totalConnections":1` ou plus.

### 5.4 Tester la lecture du stream

1. Ouvrez votre navigateur
2. Allez sur : `https://iptv.broadcastsnplus.com/stream1`
3. Le stream doit démarrer automatiquement

**Si le stream ne démarre pas :**
- Vérifiez la console du navigateur (F12) pour les erreurs
- Vérifiez les logs : `docker compose logs -f ovenmediaengine`
- Vérifiez que le stream est bien actif dans OBS
- Essayez un **hard refresh** (Ctrl+F5) ou une fenêtre privée (cache)
- Le player démarre en **mute** (autoplay) : activez le son manuellement
- Si `llhls.m3u8` répond **404**, le stream est généralement **OFF** (OBS non démarré) ou vient juste d’être coupé.

### 5.4bis Tester la lecture SRT (sortie)

OME expose aussi une **sortie SRT** (port `9998/udp`) pour lire le flux en SRT :

```bash
# Exemple (lecture SRT)
# streamid = app/STREAM_NAME/stream/master
srt://iptv.broadcastsnplus.com:9998?streamid=app/stream1/stream/master
```

### 5.5 Tester avec différents streams

Testez avec `stream2`, `stream3`, etc. pour vérifier que tous fonctionnent :

```bash
# Tester stream2
# Dans OBS : Clé de stream = stream2/stream
# URL : https://iptv.broadcastsnplus.com/stream2
```

---

## 6. Configuration des Interfaces Web

### 6.1 Tester l'interface publique

1. Visitez : `https://iptv.broadcastsnplus.com/stream1`
2. Vérifiez que :
   - ✅ Le lecteur vidéo s'affiche
   - ✅ Le stream démarre automatiquement
   - ✅ Les boutons de sélection de stream fonctionnent
   - ✅ Le design est correct (fond noir, logo visible)

**Validation technique (utile) :**

```bash
# Playlist LL-HLS (doit répondre 200 + application/vnd.apple.mpegurl)
curl -I https://iptv.broadcastsnplus.com/stream1/stream/llhls.m3u8
```

**Erreurs navigateur fréquentes (et solutions) :**

- **“ressource ovenplayer.css bloquée (MIME text/plain / nosniff)”**
  - Faites un **hard refresh** (Ctrl+F5) / videz le cache (ancienne version).
- **“Error initializing HLS / ReferenceError”**
  - Vérifiez que `hls.js` est bien chargé (le projet le sert en local via `/vendor/hls/hls.min.js`).

---

## 12. Relais SRT → SRT (Push)

Si tu veux renvoyer `stream1` (ou `stream2…stream10`) vers un autre serveur SRT (re-streaming SRT→SRT), utilise l’API OME :

```bash
cd /home/ubuntu/ovenmedia
./scripts/srt-to-srt.sh start stream1 "srt://DESTINATION:9000?mode=caller&transtype=live&latency=200000&rcvbuf=67108864&sndbuf=67108864&tlpktdrop=1&nakreport=1&streamid=app/stream1/stream"
```

Pour arrêter :

```bash
./scripts/srt-to-srt.sh stop stream1 "push-stream1-srt"
```

**Exemple pour stream5 :**

```bash
./scripts/srt-to-srt.sh start stream5 "srt://DESTINATION:9000?mode=caller&transtype=live&latency=200000&rcvbuf=67108864&sndbuf=67108864&tlpktdrop=1&nakreport=1&streamid=app/stream5/stream"
./scripts/srt-to-srt.sh stop  stream5 "push-stream5-srt"
```

### 12.1 Redondance (serveur miroir SRT)

Si vous avez un 2ᵉ VPS “backup”, vous pouvez mirrorer des streams en 1 commande :

```bash
./scripts/mirror-srt.sh start backup.example.com 9000 stream1,stream2
./scripts/mirror-srt.sh stop  stream1,stream2
```

### 6.2 Tester l'interface admin

1. Visitez : `https://iptv.broadcastsnplus.com/admin`
2. Vérifiez que :
   - ✅ Les statistiques globales s'affichent
   - ✅ La liste des streams (stream1 à stream10) est visible
   - ✅ Les données se mettent à jour automatiquement (toutes les 5 secondes)
   - ✅ Les boutons "Voir" et "Stats" fonctionnent

### 6.3 Tester l'interface admin avancée (optionnel)

> ℹ️ Cette page peut être absente / obsolète selon la version du projet.  
> Utilisez en priorité :
> - `https://iptv.broadcastsnplus.com/admin`
> - `https://iptv.broadcastsnplus.com/panel`

### 6.4 Personnaliser le logo (optionnel)

```bash
# Remplacer le logo dans l'interface
cd /home/ubuntu/ovenmedia/web
# Remplacez logo.png par votre logo
# Format recommandé : PNG transparent, 200x50px
```

---

## 7. Sécurisation

### 7.1 Configurer le Firewall

```bash
cd /home/ubuntu/ovenmedia
sudo ./scripts/secure-setup.sh
```

**Ce script configure :**
- ✅ UFW (firewall) avec les ports nécessaires
- ✅ Fail2Ban pour protéger contre les attaques
- ✅ Désactivation du login root SSH (optionnel)
- ✅ Mises à jour automatiques de sécurité
- ✅ Création d'un fichier swap si nécessaire

**Recommandation prod (très importante)**  
Ne pas exposer `8080`/`8081`/`3333` publiquement : tout doit passer par `https://iptv.broadcastsnplus.com` (NPM → nginx-web).

**Important (UFW + Docker)**  
Après activation d’UFW, assurez-vous que les conteneurs Docker (bridge) peuvent joindre `nginx-web:8080`, sinon vous aurez des **504** sur `/admin` :

```bash
sudo ufw allow from 172.16.0.0/12 to any port 8080 proto tcp
sudo ufw status verbose
```

### 7.2 Changer le mot de passe API OvenMediaEngine

1. Éditez `conf/Server.xml`
2. Trouvez la ligne : `<AccessToken>admin:ome-iptv-2025</AccessToken>`
3. Remplacez par : `<AccessToken>admin:VOTRE_NOUVEAU_MOT_DE_PASSE_FORT</AccessToken>`
4. Redémarrez :

```bash
docker compose restart ovenmediaengine
```

### 7.3 Changer le mot de passe Grafana (si monitoring activé)

1. Accédez à : `http://VOTRE_IP:3000`
2. Login : `admin` / `admin`
3. Changez le mot de passe immédiatement

### 7.4 Restreindre l'accès au port 81 (NPM)

```bash
# Autoriser uniquement votre IP
sudo ufw allow from VOTRE_IP to any port 81

# Ou utiliser un VPN
# Configurez votre VPN et autorisez uniquement le réseau VPN
```

> ✅ Exemple (IP publique de votre box) : `154.124.158.142`  
> `sudo ufw allow from 154.124.158.142 to any port 81`

### 7.5 Restreindre l'accès au monitoring (recommandé)

```bash
# Exemple : n’autoriser Grafana/Prometheus/Loki/Exporters que depuis votre IP
sudo ufw allow from 154.124.158.142 to any port 3000   # Grafana
sudo ufw allow from 154.124.158.142 to any port 9090   # Prometheus
sudo ufw allow from 154.124.158.142 to any port 3100   # Loki
sudo ufw allow from 154.124.158.142 to any port 9100   # Node Exporter
sudo ufw allow from 154.124.158.142 to any port 7979   # JSON Exporter
```

### 7.6 Tuning kernel (UDP/SRT) — recommandé 24/7

```bash
cd /home/ubuntu/ovenmedia
sudo ./scripts/tune-kernel.sh
```

### 7.7 Activer l'authentification sur l'interface admin (optionnel)

Vous pouvez ajouter une authentification HTTP Basic via Nginx Proxy Manager :

1. Dans NPM, éditez le Proxy Host pour le port 8080
2. Onglet **"Access List"**
3. Créez une nouvelle liste avec authentification
4. Ajoutez un utilisateur et mot de passe
5. Appliquez la liste au proxy host

---

## 8. Monitoring et Alertes

### 8.1 Activer le monitoring (optionnel mais recommandé)

```bash
cd /home/ubuntu/ovenmedia
docker compose -f docker-compose.yml -f docker-compose.monitoring.yml up -d
```

### 8.2 Accéder à Grafana

1. Visitez : `http://VOTRE_IP:3000`
2. Login : `admin` / `admin` (changez-le !)
3. Configurez les dashboards

### 8.3 Configurer les alertes Telegram (optionnel)

1. Créez un bot Telegram via @BotFather
2. Obtenez votre `TELEGRAM_BOT_TOKEN`
3. Obtenez votre `TELEGRAM_CHAT_ID` (via @userinfobot)
4. Créez `.env` :

```bash
cd /home/ubuntu/ovenmedia
cat > .env <<EOF
TELEGRAM_BOT_TOKEN=votre_token_ici
TELEGRAM_CHAT_ID=votre_chat_id_ici
EOF
```

5. Testez :

```bash
./scripts/notify-telegram.sh "Test de notification"
```

**Astuce (récupérer le chat_id automatiquement)**  
1. Envoyez un message à votre bot (ex: `ping`) depuis Telegram  
2. Lancez :

```bash
cd /home/ubuntu/ovenmedia
source .env
./scripts/telegram-get-chat-id.sh
```

### 8.4 Configurer les tâches cron

```bash
cd /home/ubuntu/ovenmedia
./scripts/setup-cron.sh
```

**Tâches configurées :**
- Backup quotidien (2h00)
- Health check (toutes les 5 min)
- Monitoring (toutes les 10 min)
- Watchdog auto-heal (toutes les 1 min)
- Rotation logs (3h00)
- Mise à jour (dimanche 4h00)

> Astuce : si vous avez déjà un crontab existant et voulez remplacer sans question : `./scripts/setup-cron.sh --force`

---

## 9. Vérification Finale

### 9.1 Checklist Complète

Exécutez cette checklist pour vérifier que tout fonctionne :

```bash
cd /home/ubuntu/ovenmedia
./scripts/status.sh
```

**Vérifications manuelles :**

- [ ] ✅ DNS propagé (`nslookup iptv.broadcastsnplus.com`)
- [ ] ✅ HTTPS fonctionne (`https://iptv.broadcastsnplus.com`)
- [ ] ✅ Certificat SSL valide (icône verte dans NPM)
- [ ] ✅ Interface publique accessible (`https://iptv.broadcastsnplus.com/stream1`)
- [ ] ✅ Interface admin accessible (`https://iptv.broadcastsnplus.com/admin`)
- [ ] ✅ Stream OBS fonctionne (connexion réussie)
- [ ] ✅ Lecture du stream fonctionne (vidéo visible)
- [ ] ✅ API accessible (`curl -u "admin:..." http://localhost:8081/v1/stats/current`)
- [ ] ✅ Firewall configuré (`sudo ufw status`)
- [ ] ✅ Mot de passe API changé
- [ ] ✅ Mot de passe NPM changé
- [ ] ✅ Backup automatique configuré (`crontab -l`)
- [ ] ✅ Monitoring configuré (si activé)

### 9.2 Test de Charge (optionnel)

Testez avec plusieurs streams simultanés :

1. Démarrez `stream1` avec OBS
2. Démarrez `stream2` avec un autre client OBS (ou un autre ordinateur)
3. Vérifiez que les deux streams fonctionnent simultanément

### 9.3 Test depuis un appareil mobile

1. Ouvrez `https://iptv.broadcastsnplus.com/stream1` sur votre téléphone
2. Vérifiez que :
   - ✅ Le stream démarre
   - ✅ La qualité s'adapte (ABR)
   - ✅ L'interface est responsive

### 9.4 Test depuis un réseau externe

Testez depuis un autre réseau (4G, autre connexion) pour vérifier l'accessibilité publique.

---

## 10. Maintenance et Support

### 10.1 Commandes de Maintenance Quotidienne

```bash
# Vérifier le statut
./scripts/status.sh

# Voir les logs récents
docker compose logs --tail 50

# Vérifier l'espace disque
df -h

# Vérifier les backups
ls -lh backups/
```

### 10.2 Commandes de Maintenance Hebdomadaire

```bash
# Mise à jour du système
./scripts/update.sh --backup

# Vérifier les logs d'erreurs
docker compose logs | grep -i error | tail -20

# Nettoyer les anciens logs
./scripts/rotate-logs.sh
```

### 10.3 En Cas de Problème

**Le stream ne démarre pas :**
```bash
# Vérifier les logs OvenMediaEngine
docker compose logs -f ovenmediaengine

# Vérifier la configuration
cat conf/Server.xml | grep -A 5 "stream1"

# Redémarrer OvenMediaEngine
docker compose restart ovenmediaengine
```

**L'interface web ne charge pas :**
```bash
# Vérifier nginx-web
docker compose logs nginx-web

# Vérifier Nginx Proxy Manager
docker compose logs nginx-proxy-manager

# Redémarrer les services web
docker compose restart nginx-web nginx-proxy-manager
```

**/admin affiche un warning “quirks mode” ou renvoie 504 (Gateway Time-out) :**
- Cause fréquente : UFW bloque le trafic **interne Docker → nginx-web:8080**.

```bash
sudo ufw status verbose
sudo ufw allow from 172.16.0.0/12 to any port 8080 proto tcp
docker compose restart nginx-web nginx-proxy-manager
```

**Problème SSL :**
```bash
# Vérifier les certificats dans NPM
# Interface NPM → SSL Certificates

# Régénérer un certificat
# Dans NPM, supprimez et recréez le certificat
```

**Problème DNS :**
```bash
# Vérifier la résolution
nslookup iptv.broadcastsnplus.com

# Vérifier depuis plusieurs serveurs DNS
dig @8.8.8.8 iptv.broadcastsnplus.com
dig @1.1.1.1 iptv.broadcastsnplus.com
```

### 10.4 Logs Importants

```bash
# Logs OvenMediaEngine
docker compose logs ovenmediaengine > logs/ome-$(date +%Y%m%d).log

# Logs Nginx
docker compose logs nginx-web > logs/nginx-web-$(date +%Y%m%d).log
docker compose logs nginx-proxy-manager > logs/npm-$(date +%Y%m%d).log

# Health checks
cat logs/health-check.log | tail -50
```

### 10.5 Ressources et Documentation

- **README.md** - Documentation principale
- **QUICK-START.md** - Guide de démarrage rapide
- **DEPLOYMENT-COMPLETE.md** - Résumé du déploiement
- **API-ENDPOINTS.md** - Documentation API
- **IMPROVEMENTS.md** - Améliorations futures

### 10.6 Support et Contact

Pour toute question ou problème :
1. Consultez la section **"Dépannage"** du README.md
2. Vérifiez les logs : `docker compose logs -f`
3. Exécutez les scripts de diagnostic : `./scripts/status.sh`, `./scripts/health-check.sh`

---

## ✅ Checklist Finale de Production

Avant de considérer la plateforme comme **100% opérationnelle** :

- [ ] ✅ Tous les services Docker sont "Up" et "healthy"
- [ ] ✅ DNS configuré et propagé
- [ ] ✅ HTTPS/SSL fonctionnel avec certificat valide
- [ ] ✅ Nginx Proxy Manager configuré et sécurisé
- [ ] ✅ Stream OBS testé et fonctionnel
- [ ] ✅ Lecture du stream testée et fonctionnelle
- [ ] ✅ Interface publique accessible et fonctionnelle
- [ ] ✅ Interface admin accessible et fonctionnelle
- [ ] ✅ API accessible et fonctionnelle
- [ ] ✅ Firewall configuré
- [ ] ✅ Tous les mots de passe changés
- [ ] ✅ Backup automatique configuré
- [ ] ✅ Monitoring configuré (si activé)
- [ ] ✅ Tâches cron configurées
- [ ] ✅ Test depuis mobile réussi
- [ ] ✅ Test depuis réseau externe réussi
- [ ] ✅ Documentation consultée et comprise

---

## 🎉 Félicitations !

Votre plateforme IPTV est maintenant **100% opérationnelle** et prête pour la production !

**Prochaines étapes recommandées :**
1. Configurez vos pushs vers YouTube/Facebook/Twitch si nécessaire
2. Personnalisez les interfaces web (logo, couleurs)
3. Configurez des alertes avancées (Telegram, email)
4. Planifiez des tests de charge réguliers
5. Documentez vos configurations spécifiques

**Bonne diffusion ! 🎥📺**

---

**Date de création :** Décembre 2025  
**Version :** 1.0  
**Dernière mise à jour :** Décembre 2025

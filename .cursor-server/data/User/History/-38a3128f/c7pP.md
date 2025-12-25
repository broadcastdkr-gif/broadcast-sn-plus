# ✅ Checklist de Déploiement Professionnel

Utilisez cette checklist pour vous assurer que votre infrastructure IPTV est 100% prête pour la production.

## 🔧 Configuration Initiale

### Services Docker
- [ ] Tous les services sont démarrés : `docker compose ps`
- [ ] OvenMediaEngine est "healthy"
- [ ] nginx-web fonctionne
- [ ] nginx-proxy-manager fonctionne

### API OvenMediaEngine
- [ ] API accessible : `curl -u "admin:ome-iptv-2025" http://localhost:8081/v1/stats/current`
- [ ] Retourne du JSON valide
- [ ] Les 10 applications (stream1-10) sont listées

### Interfaces Web
- [ ] Interface admin accessible : http://localhost:8080/admin
- [ ] Interface publique accessible : http://localhost:8080/stream1
- [ ] L'interface admin charge les données (pas d'erreur JSON)

## 🌐 Configuration Nginx Proxy Manager

### Accès Admin
- [ ] Accès à http://51.75.204.180:81
- [ ] Connexion réussie
- [ ] Mot de passe changé

### Proxy Host 1 : Streams
- [ ] Domain : `iptv.broadcastsnplus.com`
- [ ] Forward Port : `3333`
- [ ] SSL activé avec Let's Encrypt
- [ ] Force SSL activé
- [ ] Websockets Support activé

### Proxy Host 2 : Interfaces Web
- [ ] Domain : `iptv.broadcastsnplus.com`
- [ ] Forward Port : `8080`
- [ ] SSL activé
- [ ] Configuration Advanced pour /api/ ajoutée

### Proxy Host 3 : API (Optionnel)
- [ ] Domain : `api.iptv.broadcastsnplus.com`
- [ ] Forward Port : `8081`
- [ ] Access List avec authentification
- [ ] SSL activé

## 🌍 Configuration DNS

- [ ] Enregistrement A créé : `iptv.broadcastsnplus.com → 51.75.204.180`
- [ ] Propagation DNS vérifiée : `dig iptv.broadcastsnplus.com`
- [ ] Enregistrement A pour `api.iptv.broadcastsnplus.com` (si utilisé)

## 🔒 Sécurité

### Firewall
- [ ] UFW installé et configuré
- [ ] Ports nécessaires ouverts (80, 443, 1935, 9000, 3333, 10000-10010)
- [ ] Port 81 restreint à votre IP
- [ ] Port 22 (SSH) sécurisé

### Fail2Ban
- [ ] Fail2Ban installé
- [ ] Configuration pour Nginx active
- [ ] Status vérifié : `sudo fail2ban-client status`

### Rate Limiting
- [ ] Rate limiting activé dans nginx/web.conf
- [ ] Testé (trop de requêtes = 429)

### Authentification
- [ ] Mot de passe API changé dans `conf/Server.xml`
- [ ] Mot de passe NPM changé
- [ ] Authentification admin renforcée (si nécessaire)

## 💾 Backup

### Configuration Backup
- [ ] Script de backup testé : `./scripts/backup.sh`
- [ ] Backup créé avec succès
- [ ] Cron configuré pour backup quotidien
- [ ] Vérification de la restauration testée

### Emplacement Backups
- [ ] Dossier `./backups/` créé
- [ ] Permissions correctes
- [ ] Rotation automatique fonctionnelle

## 📊 Monitoring

### Health Checks
- [ ] Script health-check testé : `./scripts/health-check.sh`
- [ ] Cron configuré (toutes les 5 minutes)
- [ ] Logs générés dans `./logs/health-check.log`

### Monitoring Streams
- [ ] Script monitor testé : `./scripts/monitor.sh`
- [ ] Affichage correct des streams
- [ ] Statistiques affichées

### Monitoring Avancé (Optionnel)
- [ ] Prometheus installé : `docker compose -f docker-compose.monitoring.yml up -d`
- [ ] Grafana accessible : http://localhost:3000
- [ ] Dashboards configurés
- [ ] Alertes configurées

## 🔔 Notifications

### Configuration
- [ ] Telegram Bot créé (si utilisé)
- [ ] TELEGRAM_BOT_TOKEN configuré
- [ ] TELEGRAM_CHAT_ID configuré
- [ ] Test d'envoi réussi : `./scripts/notify-telegram.sh "Test"`

### Intégration
- [ ] Notifications intégrées dans health-check.sh
- [ ] Notifications intégrées dans monitor.sh
- [ ] Alertes critiques configurées

## 🧪 Tests Fonctionnels

### Streaming RTMP
- [ ] OBS Studio configuré
- [ ] Stream vers `rtmp://iptv.broadcastsnplus.com:1935/app/stream1/stream`
- [ ] Stream visible dans l'interface admin
- [ ] Stream lisible sur https://iptv.broadcastsnplus.com/stream1

### Streaming SRT
- [ ] Configuration SRT testée
- [ ] StreamID correct : `app/stream1/stream`
- [ ] Stream fonctionnel

### Lecture HLS
- [ ] URL HLS accessible : `https://iptv.broadcastsnplus.com/app/stream1/stream/llhls.m3u8`
- [ ] Lecture dans navigateur fonctionnelle
- [ ] Lecture dans lecteur externe fonctionnelle

### Interface Admin
- [ ] Tous les streams affichés
- [ ] Statistiques en temps réel
- [ ] Auto-refresh fonctionnel
- [ ] Boutons de contrôle fonctionnels

## 📈 Performance

### Optimisations
- [ ] Cache Nginx configuré
- [ ] Compression gzip activée
- [ ] HTTP/2 activé
- [ ] Assets statiques optimisés

### Ressources
- [ ] CPU usage acceptable (< 80%)
- [ ] RAM usage acceptable (< 85%)
- [ ] Disk space suffisant (> 20% libre)
- [ ] Network bandwidth suffisant

## 📚 Documentation

- [ ] README.md lu et compris
- [ ] QUICK-START.md suivi
- [ ] IMPROVEMENTS.md consulté
- [ ] API-ENDPOINTS.md consulté
- [ ] Scripts documentés

## 🎯 Post-Déploiement

### Maintenance
- [ ] Plan de maintenance établi
- [ ] Procédures de restauration documentées
- [ ] Contacts d'urgence définis
- [ ] Monitoring 24/7 configuré

### Scaling (Futur)
- [ ] Plan de scaling documenté
- [ ] Load balancing préparé (si nécessaire)
- [ ] CDN configuré (si nécessaire)

## ✅ Validation Finale

Une fois toutes les cases cochées :

1. **Test de charge** : Envoyez plusieurs streams simultanés
2. **Test de résilience** : Redémarrez un service et vérifiez la récupération
3. **Test de backup** : Restaurez depuis un backup
4. **Test de monitoring** : Vérifiez que les alertes fonctionnent

## 🎉 Déploiement Réussi !

Votre infrastructure IPTV est maintenant **100% professionnelle et prête pour la production** !

---

**Date de déploiement** : _______________
**Validé par** : _______________
**Version** : 1.0

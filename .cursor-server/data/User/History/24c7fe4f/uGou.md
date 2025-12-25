# 🔧 Guide de Dépannage - GrilleTV Pro V4

## Problème : L'URL HTTPS ne s'ouvre pas

### ✅ Solution Appliquée

Le problème était que HTTPS n'était pas configuré. Certbot a été utilisé pour configurer automatiquement HTTPS avec Let's Encrypt.

### Vérifications Effectuées

1. ✅ **Nginx** : Actif et fonctionnel
2. ✅ **Backend** : Démarré avec PM2 sur le port 4000
3. ✅ **HTTPS** : Certificat SSL configuré avec Certbot
4. ✅ **Frontend** : Build de production accessible
5. ✅ **API** : Health check fonctionnel

### URLs de Test

- **HTTPS** : https://sunu-live.broadcastsnplus.com/grille ✅
- **HTTP** : http://sunu-live.broadcastsnplus.com/grille (redirige vers HTTPS)
- **API Health** : https://sunu-live.broadcastsnplus.com/grille/api/health ✅

### Commandes de Diagnostic

#### Vérifier Nginx
```bash
sudo systemctl status nginx
sudo nginx -t
sudo tail -f /var/log/nginx/error.log
```

#### Vérifier le Backend
```bash
pm2 list
pm2 logs grilletv-backend
curl http://localhost:4000/api/health
```

#### Vérifier HTTPS
```bash
curl -I https://sunu-live.broadcastsnplus.com/grille/
sudo certbot certificates
```

#### Vérifier les fichiers
```bash
ls -la /home/ubuntu/GrilleTV_Pro_V4/frontend/dist/
ls -la /etc/nginx/sites-enabled/
```

### Problèmes Courants

#### 1. Erreur 502 Bad Gateway
**Cause** : Backend non démarré
**Solution** :
```bash
pm2 restart grilletv-backend
pm2 logs grilletv-backend
```

#### 2. Erreur 404 Not Found
**Cause** : Chemin incorrect ou fichiers manquants
**Solution** :
```bash
cd /home/ubuntu/GrilleTV_Pro_V4/frontend
npm run build
sudo systemctl reload nginx
```

#### 3. Erreur SSL/TLS
**Cause** : Certificat expiré ou mal configuré
**Solution** :
```bash
sudo certbot renew
sudo systemctl reload nginx
```

#### 4. Permission Denied
**Cause** : Nginx ne peut pas lire les fichiers
**Solution** :
```bash
sudo chmod -R 755 /home/ubuntu/GrilleTV_Pro_V4/frontend/dist
sudo chmod 755 /home/ubuntu/GrilleTV_Pro_V4/frontend
sudo chmod 755 /home/ubuntu/GrilleTV_Pro_V4
```

### Redémarrage des Services

```bash
# Redémarrer Nginx
sudo systemctl restart nginx

# Redémarrer le Backend
pm2 restart grilletv-backend

# Redémarrer tout
sudo systemctl restart nginx && pm2 restart grilletv-backend
```

### Logs Importants

- **Nginx Error** : `/var/log/nginx/error.log`
- **Nginx Access** : `/var/log/nginx/access.log`
- **Backend PM2** : `pm2 logs grilletv-backend`
- **Backend Logs** : `/tmp/grilletv-backend.log` (si démarré manuellement)

### Contact Support

En cas de problème persistant, vérifier :
1. Les logs d'erreur Nginx
2. Les logs PM2 du backend
3. La connexion à la base de données PostgreSQL
4. Les certificats SSL (expiration)

---

**Dernière mise à jour** : 23 Décembre 2025


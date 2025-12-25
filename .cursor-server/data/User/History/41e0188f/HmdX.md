# 🚀 Déploiement sur iptv.broadcastsnplus.com

Guide de déploiement de la WebTV Pro sur votre domaine avec HTTPS.

## Prérequis

1. **DNS configuré** : Le domaine `iptv.broadcastsnplus.com` doit pointer vers l'IP de votre VPS
   ```bash
   # Vérifier le DNS
   dig +short iptv.broadcastsnplus.com
   # Doit retourner l'IP de votre VPS
   ```

2. **Ports ouverts** :
   - `80` (HTTP - pour Let's Encrypt)
   - `443` (HTTPS)
   - `9998` (SRT - UDP)
   - `1935` (RTMP)
   - `8409` (ErsatzTV - optionnel)

## Installation automatique

```bash
cd /home/ubuntu
./webtv-pro/deploy-domain.sh
```

Le script va :
1. ✅ Vérifier/installer Docker et Docker Compose
2. ✅ Créer tous les répertoires nécessaires
3. ✅ Obtenir le certificat SSL avec Let's Encrypt
4. ✅ Configurer Nginx avec HTTPS
5. ✅ Démarrer tous les services
6. ✅ Configurer le renouvellement automatique SSL

## Installation manuelle

### 1. Démarrer les services (sans SSL)

```bash
cd /home/ubuntu/webtv-pro
docker compose up -d
```

### 2. Obtenir le certificat SSL

```bash
# Installer Certbot
sudo apt update
sudo apt install -y certbot python3-certbot-nginx

# Obtenir le certificat
sudo certbot certonly --standalone \
    -d iptv.broadcastsnplus.com \
    --email votre-email@example.com \
    --agree-tos \
    --non-interactive

# Copier les certificats
sudo cp /etc/letsencrypt/live/iptv.broadcastsnplus.com/fullchain.pem webtv-pro/nginx/ssl/fullchain.pem
sudo cp /etc/letsencrypt/live/iptv.broadcastsnplus.com/privkey.pem webtv-pro/nginx/ssl/privkey.pem
sudo cp /etc/letsencrypt/live/iptv.broadcastsnplus.com/chain.pem webtv-pro/nginx/ssl/chain.pem
sudo chown -R $USER:$USER webtv-pro/nginx/ssl/
```

### 3. Redémarrer Nginx

```bash
cd /home/ubuntu/webtv-pro
docker compose restart nginx
```

## Accès aux services

Une fois déployé :

- **Lecteur Web** : https://iptv.broadcastsnplus.com/player
- **Streaming HLS** : https://iptv.broadcastsnplus.com/app/stream/playlist.m3u8
- **API OME** : https://iptv.broadcastsnplus.com/v1/stats/current
- **ErsatzTV** : http://VOTRE_IP:8409 (ou configurez un sous-domaine)

## Configuration OBS Studio

Pour envoyer votre flux en direct :

1. **Paramètres** → **Stream**
2. **Service** : Personnalisé
3. **Serveur** : `srt://iptv.broadcastsnplus.com:9998`
4. **Clé de diffusion** : `stream`
5. **Protocole** : SRT

## Renouvellement automatique SSL

Le certificat SSL est renouvelé automatiquement via Certbot. Le script de déploiement configure un hook qui copie automatiquement les nouveaux certificats et redémarre Nginx.

Pour vérifier le renouvellement :

```bash
sudo certbot certificates
sudo systemctl status certbot.timer
```

## Vérification

### Tester HTTPS

```bash
curl -I https://iptv.broadcastsnplus.com/player
```

### Vérifier les certificats

```bash
openssl s_client -connect iptv.broadcastsnplus.com:443 -servername iptv.broadcastsnplus.com
```

### Vérifier les services

```bash
cd /home/ubuntu/webtv-pro
docker compose ps
docker compose logs -f
```

## Dépannage

### Le certificat SSL ne s'installe pas

1. Vérifiez que le DNS pointe vers votre VPS :
   ```bash
   dig +short iptv.broadcastsnplus.com
   ```

2. Vérifiez que le port 80 est ouvert :
   ```bash
   sudo netstat -tuln | grep :80
   ```

3. Vérifiez les logs Certbot :
   ```bash
   sudo journalctl -u certbot
   ```

### HTTPS ne fonctionne pas

1. Vérifiez que les certificats sont présents :
   ```bash
   ls -la /home/ubuntu/webtv-pro/nginx/ssl/
   ```

2. Vérifiez les logs Nginx :
   ```bash
   docker compose logs nginx
   ```

3. Testez la configuration Nginx :
   ```bash
   docker compose exec nginx nginx -t
   ```

### Le flux ne démarre pas

1. Vérifiez que OvenMediaEngine est démarré :
   ```bash
   docker compose ps ovenmediaengine
   ```

2. Vérifiez les logs :
   ```bash
   docker compose logs ovenmediaengine
   ```

3. Testez l'API :
   ```bash
   curl https://iptv.broadcastsnplus.com/v1/stats/current
   ```

## Mise à jour

Pour mettre à jour les services :

```bash
cd /home/ubuntu/webtv-pro
docker compose pull
docker compose up -d
```

## Sécurité

- ✅ HTTPS activé avec Let's Encrypt
- ✅ Renouvellement automatique des certificats
- ✅ Configuration SSL moderne (TLS 1.2/1.3)
- ⚠️ Configurez un firewall (UFW) pour limiter l'accès aux ports nécessaires

---

**Déploiement réussi ! 🎉**

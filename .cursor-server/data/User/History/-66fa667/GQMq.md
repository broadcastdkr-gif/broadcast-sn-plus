# 🔧 Dépannage SRT - Connexion OBS vers OvenMediaEngine

## ❌ Problème Identifié

D'après vos logs OBS, vous rencontrez ces erreurs :
- `Connection was broken`
- `Error writing packet: Unknown error occurred`
- `Failed to open the url or invalid stream`
- `Operation not supported: Invalid socket ID`

## 🔍 Diagnostic Étape par Étape

### 1. Vérifier que le port SRT est ouvert

```bash
cd /home/ubuntu/ovenmedia
sudo ss -uln | grep 9000
```

**Résultat attendu :** `UNCONN 0 0 *:9000 *:*`

Si le port n'est pas ouvert, vérifiez la configuration dans `conf/Server.xml`.

### 2. Vérifier les logs OvenMediaEngine

```bash
docker compose logs ovenmediaengine | grep -i srt | tail -30
```

Recherchez des erreurs ou des tentatives de connexion.

### 3. Vérifier le firewall

```bash
sudo ufw status | grep 9000
```

Le port 9000/UDP doit être autorisé.

### 4. Tester la connexion depuis le serveur

```bash
# Installer srt-live-transmit si nécessaire
sudo apt install srt-tools -y

# Tester la connexion SRT (remplacez par votre IP publique)
srt-live-transmit srt://127.0.0.1:9000?streamid=app/stream1/stream file://con | head -5
```

## ✅ Configuration OBS Studio pour SRT

### Méthode 1 : Configuration via "Sortie Avancée" (Recommandé)

1. **OBS Studio** → **Paramètres** → **Sortie**
2. Sélectionnez **"Mode de sortie : Avancé"**
3. Dans l'onglet **"Diffusion"** :
   - **Type de service :** Personnalisé
   - **Serveur :** `srt://iptv.broadcastsnplus.com:9000`
   - **Clé de stream :** `app/stream1/stream`

### Méthode 2 : Configuration SRT via URL complète

Si vous utilisez "Sortie Avancée" avec "Diffuseur personnalisé" :

**Format de l'URL SRT :**
```
srt://iptv.broadcastsnplus.com:9000?streamid=app/stream1/stream
```

**Configuration dans OBS :**
1. **Paramètres** → **Sortie** → **Mode : Avancé**
2. **Diffusion** → **Type :** Personnalisé (FFmpeg)
3. **URL du diffuseur :** `srt://iptv.broadcastsnplus.com:9000?streamid=app/stream1/stream`

### Méthode 3 : Configuration via "Sortie Personnalisée FFmpeg"

1. **Paramètres** → **Sortie** → **Mode : Avancé**
2. **Diffusion** → **Type :** Service personnalisé
3. **Serveur :** `srt://iptv.broadcastsnplus.com:9000`
4. **Clé de stream :** `app/stream1/stream`

## 🔧 Corrections Spécifiques selon l'Erreur

### Erreur : "Connection was broken"

**Causes possibles :**
1. Port 9000/UDP bloqué par le firewall
2. StreamID incorrect
3. Serveur OvenMediaEngine non accessible

**Solutions :**
```bash
# 1. Vérifier le firewall
sudo ufw allow 9000/udp
sudo ufw status

# 2. Vérifier que OvenMediaEngine écoute sur le port 9000
docker compose logs ovenmediaengine | grep -i "SRT\|9000"

# 3. Vérifier la configuration dans Server.xml
grep -A 5 "SRT" conf/Server.xml
```

### Erreur : "Failed to open the url or invalid stream"

**Causes possibles :**
1. URL SRT mal formatée
2. StreamID incorrect
3. Domaine non résolu

**Solutions :**
1. **Vérifier le format de l'URL :**
   - ✅ Correct : `srt://iptv.broadcastsnplus.com:9000?streamid=app/stream1/stream`
   - ❌ Incorrect : `srt://iptv.broadcastsnplus.com:9000`
   - ❌ Incorrect : `srt://iptv.broadcastsnplus.com:9000/app/stream1/stream`

2. **Tester avec l'IP directement :**
   ```
   srt://51.75.204.180:9000?streamid=app/stream1/stream
   ```

3. **Vérifier la résolution DNS :**
   ```bash
   nslookup iptv.broadcastsnplus.com
   ```

### Erreur : "Operation not supported: Invalid socket ID"

**Causes possibles :**
1. Version incompatible de libsrt
2. Configuration SRT incorrecte dans OBS

**Solutions :**
1. **Mettre à jour OBS Studio** à la dernière version
2. **Utiliser RTMP à la place de SRT** (solution temporaire) :
   - Serveur : `rtmp://iptv.broadcastsnplus.com:1935/app`
   - Clé : `stream1/stream`

## 🧪 Tests de Connexion

### Test 1 : Vérifier que le serveur écoute

```bash
cd /home/ubuntu/ovenmedia
docker compose logs ovenmediaengine | grep -i "SRT.*listen\|SRT.*bind\|9000"
```

### Test 2 : Test de connexion depuis le serveur

```bash
# Installer les outils SRT
sudo apt update
sudo apt install srt-tools -y

# Tester la connexion locale
srt-live-transmit "srt://127.0.0.1:9000?streamid=app/stream1/stream" "file://con" &
sleep 2
kill %1
```

### Test 3 : Vérifier depuis un autre terminal

```bash
# Depuis votre Mac, tester la connexion
# (si vous avez srt-tools installé)
srt-live-transmit "srt://iptv.broadcastsnplus.com:9000?streamid=app/stream1/stream" "file://con"
```

## 📋 Configuration Recommandée pour OBS

### Configuration Optimale SRT

**Dans OBS Studio :**

1. **Paramètres** → **Sortie** → **Mode : Avancé**

2. **Onglet "Diffusion" :**
   - **Type de service :** Personnalisé
   - **Serveur :** `srt://iptv.broadcastsnplus.com:9000`
   - **Clé de stream :** `app/stream1/stream`
   - ✅ **Utiliser l'authentification :** Non

3. **Onglet "Enregistrement" :** (optionnel)
   - Configurez selon vos besoins

4. **Paramètres** → **Vidéo :**
   - **Résolution de base :** 1920x1080
   - **Résolution de sortie :** 1920x1080
   - **FPS :** 30 ou 50 (selon votre configuration)

5. **Paramètres** → **Sortie** → **Encodeur :**
   - **Encodeur :** x264 (ou votre encodeur préféré)
   - **Débit binaire :** 6000 Kbps (ou selon votre connexion)

### Alternative : Utiliser RTMP (Plus Stable)

Si SRT continue à poser problème, utilisez RTMP qui est généralement plus stable :

**Configuration RTMP dans OBS :**
1. **Paramètres** → **Diffusion**
2. **Service :** Personnalisé
3. **Serveur :** `rtmp://iptv.broadcastsnplus.com:1935/app`
4. **Clé de stream :** `stream1/stream`

## 🔍 Vérification Complète

### Checklist de Vérification

- [ ] Port 9000/UDP ouvert dans le firewall (`sudo ufw allow 9000/udp`)
- [ ] OvenMediaEngine écoute sur le port 9000 (vérifier les logs)
- [ ] DNS résolu correctement (`nslookup iptv.broadcastsnplus.com`)
- [ ] StreamID correct : `app/stream1/stream` (pas `stream1/stream` seul)
- [ ] URL SRT correcte : `srt://iptv.broadcastsnplus.com:9000?streamid=app/stream1/stream`
- [ ] OBS Studio à jour (version récente)
- [ ] Pas de proxy/VPN qui bloque le port UDP 9000

### Commandes de Vérification Rapide

```bash
# 1. Vérifier le port
sudo ss -uln | grep 9000

# 2. Vérifier le firewall
sudo ufw status | grep 9000

# 3. Vérifier les logs OME
docker compose logs ovenmediaengine | tail -50 | grep -i srt

# 4. Vérifier la configuration
grep -A 10 "SRT" conf/Server.xml

# 5. Tester la connexion
curl -v srt://iptv.broadcastsnplus.com:9000 2>&1 | head -10
```

## 🚨 Solution Rapide : Utiliser RTMP

Si SRT ne fonctionne toujours pas, **utilisez RTMP** qui est plus simple et généralement plus stable :

**Configuration OBS pour RTMP :**
- **Service :** Personnalisé
- **Serveur :** `rtmp://iptv.broadcastsnplus.com:1935/app`
- **Clé de stream :** `stream1/stream`

RTMP fonctionne sur TCP (port 1935) et est généralement plus fiable que SRT pour les connexions Internet.

## 📞 Support Supplémentaire

Si le problème persiste :

1. **Vérifiez les logs complets :**
   ```bash
   docker compose logs ovenmediaengine > logs/ome-full.log
   ```

2. **Testez avec différents streams :**
   - `stream1/stream`
   - `stream2/stream`
   - etc.

3. **Testez depuis un autre réseau** (4G, autre connexion)

4. **Vérifiez votre connexion Internet** (latence, perte de paquets)

---

**Dernière mise à jour :** Décembre 2025

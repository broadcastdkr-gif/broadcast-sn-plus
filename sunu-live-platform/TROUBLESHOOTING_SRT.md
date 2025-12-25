# 🔧 Dépannage SRT - Guide de Diagnostic

## Problème : Le signal SRT ne démarre pas

### Diagnostic Actuel

**Stream** : `galsen24`  
**Statut** : RUNNING (démarré)  
**Input Type** : SRT  
**Problème** : Aucune connexion SRT externe détectée

---

## ✅ Checklist de Vérification

### 1. Configuration vMix

Vérifiez que votre configuration vMix est **exactement** :

```
Type: SRT
Address: sunu-live.broadcastsnplus.com
Port: 6000
Stream ID: publish:galsen24
Latency: 2000 ms (ou 3000-4000 ms si réseau instable)
```

**⚠️ Points critiques** :
- Le **Stream ID** doit être **exactement** : `publish:galsen24`
- Ne pas utiliser seulement `galsen24` sans le préfixe `publish:`
- Le **Port** doit être `6000` (pas 1935)
- Le **Type** doit être **SRT** (pas RTMP)

### 2. Vérification du Firewall

Le port 6000/UDP doit être ouvert :

```bash
# Vérifier si le port est ouvert
sudo ufw status | grep 6000

# Si le port n'est pas ouvert, l'ouvrir :
sudo ufw allow 6000/udp
sudo ufw reload
```

### 3. Vérification du Réseau

Testez la connectivité depuis votre machine vMix :

```bash
# Depuis votre machine vMix (Windows PowerShell ou CMD)
# Test de connectivité UDP (remplacez par votre IP serveur)
Test-NetConnection -ComputerName sunu-live.broadcastsnplus.com -Port 6000 -InformationLevel Detailed
```

### 4. Vérification des Logs en Temps Réel

Surveillez les logs MediaMTX pendant que vous démarrez vMix :

```bash
docker compose logs -f mediamtx
```

**Ce que vous devriez voir si ça fonctionne** :
```
[SRT] [conn VOTRE_IP:PORT] opened
[SRT] [conn VOTRE_IP:PORT] is publishing to path 'galsen24'
```

**Si vous ne voyez rien** : Le signal n'arrive pas au serveur (firewall, réseau, ou configuration vMix incorrecte).

### 5. Test avec un Outil SRT

Testez avec `srt-live-transmit` (si disponible) :

```bash
# Depuis votre machine vMix
srt-live-transmit srt://sunu-live.broadcastsnplus.com:6000?streamid=publish:galsen24 file://con
```

---

## 🔍 Diagnostic Avancé

### Vérifier le Statut du Stream

```bash
cd /home/ubuntu/sunu-live-platform
docker compose exec api node -e "const db = require('better-sqlite3')('/data/db/streams.db'); const stream = db.prepare('SELECT * FROM streams WHERE streamKey = ?').get('galsen24'); console.log(JSON.stringify(stream, null, 2));"
```

### Vérifier les Logs FFmpeg

```bash
docker compose exec api tail -50 /data/logs/ffmpeg_galsen24.log
```

Si vous voyez "Input not available" ou "FALLBACK", c'est que FFmpeg ne reçoit pas le signal SRT.

### Vérifier MediaMTX

```bash
# Vérifier que MediaMTX écoute bien sur le port 6000
docker compose logs mediamtx | grep "SRT.*listener"
```

Vous devriez voir :
```
[SRT] listener opened on :6000 (UDP)
```

---

## 🚨 Problèmes Courants

### Problème 1 : Stream ID Incorrect

**Symptôme** : Aucune connexion dans les logs MediaMTX

**Solution** : Vérifiez que le Stream ID dans vMix est **exactement** `publish:galsen24` (avec le préfixe `publish:`)

### Problème 2 : Firewall Bloque le Port

**Symptôme** : Aucune connexion dans les logs, mais vMix dit "connecting"

**Solution** : Ouvrir le port 6000/UDP sur le firewall :
```bash
sudo ufw allow 6000/udp
sudo ufw reload
```

### Problème 3 : vMix en Mode Caller au lieu de Listener

**Symptôme** : Connexions qui se ferment immédiatement

**Solution** : Dans vMix, assurez-vous que le mode SRT est configuré pour se connecter au serveur (pas en mode listener)

### Problème 4 : Adresse IP ou Domaine Incorrect

**Symptôme** : Timeout dans vMix

**Solution** : Vérifiez que l'adresse est `sunu-live.broadcastsnplus.com` (ou l'IP du serveur) et que le DNS résout correctement.

---

## 📞 Support

Si le problème persiste après avoir vérifié tous ces points :

1. **Capturez les logs** :
   ```bash
   docker compose logs mediamtx --tail 100 > mediamtx_logs.txt
   docker compose logs api --tail 100 > api_logs.txt
   ```

2. **Vérifiez la configuration vMix** : Faites une capture d'écran de vos paramètres SRT dans vMix

3. **Contact** : Broadcast Sénégal - +221 77 724 56 54

---

## ✅ Test de Validation

Une fois que tout fonctionne, vous devriez voir dans les logs :

```
mediamtx  | [SRT] [conn VOTRE_IP:PORT] opened
mediamtx  | [SRT] [conn VOTRE_IP:PORT] is publishing to path 'galsen24', 2 tracks (H264, MPEG-4 Audio)
```

Et dans l'interface admin, le statut du stream devrait passer de **FALLBACK** à **🔴 LIVE**.


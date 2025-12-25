# 🔧 Solution : Erreur SRT "Could not find VirtualHost (h=app)"

## ❌ Problème Identifié

D'après les logs OvenMediaEngine, l'erreur est :
```
Could not find VirtualHost (h=app)
```

Le serveur reçoit bien les connexions SRT mais ne trouve pas le VirtualHost "app".

## ✅ Solution 1 : Vérifier la Configuration du VirtualHost

### Étape 1 : Vérifier que le VirtualHost existe

```bash
cd /home/ubuntu/ovenmedia
curl -s -u "admin:ome-iptv-2025" http://localhost:8081/v1/vhosts | python3 -m json.tool
```

**Résultat attendu :** Le VirtualHost "app" doit être listé.

### Étape 2 : Redémarrer OvenMediaEngine

Parfois, un redémarrage résout le problème :

```bash
docker compose restart ovenmediaengine
sleep 10
docker compose logs ovenmediaengine | tail -20
```

## ✅ Solution 2 : Utiliser le Format de StreamID Correct

Le problème peut venir du format du StreamID dans OBS. Essayez ces formats :

### Format 1 : Sans le préfixe `#!::`

Dans OBS, utilisez simplement :
```
app/stream1/stream
```

**Configuration OBS :**
- **Serveur :** `srt://iptv.broadcastsnplus.com:9000`
- **Clé de stream :** `app/stream1/stream`

### Format 2 : Avec le format complet

Si le format 1 ne fonctionne pas, essayez :
```
#!::h=app/stream1/stream,m=publish
```

**Configuration OBS :**
- **URL complète :** `srt://iptv.broadcastsnplus.com:9000?streamid=#!::h=app/stream1/stream,m=publish`

## ✅ Solution 3 : Utiliser RTMP (Solution Immédiate)

**RTMP est plus stable et fonctionne immédiatement :**

**Configuration OBS pour RTMP :**
1. **Paramètres** → **Diffusion**
2. **Service :** Personnalisé
3. **Serveur :** `rtmp://iptv.broadcastsnplus.com:1935/app`
4. **Clé de stream :** `stream1/stream`

**RTMP fonctionne sur TCP (port 1935) et est généralement plus fiable.**

## 🔍 Diagnostic Complet

### Vérifier les VHosts disponibles

```bash
cd /home/ubuntu/ovenmedia
curl -s -u "admin:ome-iptv-2025" http://localhost:8081/v1/vhosts
```

### Vérifier les applications

```bash
curl -s -u "admin:ome-iptv-2025" http://localhost:8081/v1/vhosts/app/apps
```

### Vérifier la configuration XML

```bash
grep -A 5 "<VirtualHost>" conf/Server.xml | head -10
```

## 🚀 Solution Recommandée : Utiliser RTMP

**Pour une solution immédiate et stable, utilisez RTMP :**

1. **Dans OBS Studio :**
   - **Paramètres** → **Diffusion**
   - **Service :** Personnalisé
   - **Serveur :** `rtmp://iptv.broadcastsnplus.com:1935/app`
   - **Clé de stream :** `stream1/stream`

2. **Testez la connexion :**
   - Cliquez sur "Commencer la diffusion"
   - Vérifiez les logs : `docker compose logs -f ovenmediaengine`

3. **Vérifiez que le stream est actif :**
   ```bash
   curl -s -u "admin:ome-iptv-2025" http://localhost:8081/v1/stats/current/vhosts/app/apps/stream1
   ```

## 📋 Checklist de Vérification

- [ ] VirtualHost "app" existe dans la configuration
- [ ] OvenMediaEngine redémarré après modification
- [ ] Port 9000/UDP ouvert dans le firewall
- [ ] Format StreamID correct dans OBS
- [ ] Test avec RTMP (solution alternative)

## 🔧 Si le Problème Persiste

1. **Vérifiez les logs complets :**
   ```bash
   docker compose logs ovenmediaengine > logs/ome-debug.log
   grep -i "virtualhost\|srt\|error" logs/ome-debug.log
   ```

2. **Testez avec un autre stream :**
   - `stream2/stream`
   - `stream3/stream`

3. **Vérifiez votre connexion réseau :**
   - Latence
   - Perte de paquets
   - Firewall local (Mac)

---

**Recommandation : Utilisez RTMP pour une solution immédiate et stable !**

# 🔍 Diagnostic Complet - Problème SRT

## État Actuel

✅ **Serveur** :
- MediaMTX écoute sur le port 6000 (UDP)
- Firewall ouvert (port 6000/UDP)
- Stream `galsen24` configuré en SRT
- Stream démarré (status: RUNNING)

❌ **Problème** :
- **Aucune connexion SRT externe détectée**
- Toutes les connexions SRT dans les logs proviennent de l'IP interne `172.19.0.7` (container API)
- Le signal depuis OBS/vMix n'arrive **PAS** au serveur

## Diagnostic

### 1. Le Signal N'Arrive Pas au Serveur

**Preuve** : Aucune connexion avec une IP externe dans les logs MediaMTX.

**Causes possibles** :
1. **Firewall côté client** (votre Mac/PC) bloque le port 6000/UDP sortant
2. **Routeur/NAT** bloque les connexions UDP
3. **URL incorrecte** dans OBS/vMix
4. **DNS** ne résout pas correctement `sunu-live.broadcastsnplus.com`

### 2. Vérifications à Faire

#### Test 1 : Vérifier la Connectivité UDP

Depuis votre Mac (Terminal) :
```bash
# Test de connectivité UDP
nc -u -v sunu-live.broadcastsnplus.com 6000
```

Si cela échoue, le problème est réseau/firewall.

#### Test 2 : Vérifier l'URL dans OBS

L'URL doit être **exactement** :
```
srt://sunu-live.broadcastsnplus.com:6000?streamid=publish:galsen24
```

**Points critiques** :
- Commencer par `srt://` (pas `http://` ou `https://`)
- Port `6000` (pas 1935)
- Stream ID : `publish:galsen24` (avec le préfixe `publish:`)
- Pas d'espace dans l'URL

#### Test 3 : Vérifier le Firewall Local

Sur macOS :
```bash
# Vérifier les règles de firewall
sudo /usr/libexec/ApplicationFirewall/socketfilterfw --listapps
```

#### Test 4 : Utiliser l'IP Directement

Si le DNS pose problème, essayez avec l'IP du serveur :
```
srt://VOTRE_IP_SERVEUR:6000?streamid=publish:galsen24
```

### 3. Solution Alternative : Utiliser RTMP

Si SRT ne fonctionne toujours pas, **utilisez RTMP** qui est plus simple et fiable :

**Configuration OBS en RTMP** :
1. **Service** : Personnalisé
2. **Serveur** : `rtmp://sunu-live.broadcastsnplus.com:1935/live`
3. **Clé de diffusion** : `galsen24`

**Avantages RTMP** :
- ✅ Plus simple à configurer
- ✅ Fonctionne mieux avec OBS
- ✅ Moins de problèmes réseau/firewall
- ✅ Port TCP (plus fiable que UDP)

**Note** : Vous devrez modifier le stream pour utiliser RTMP comme input type dans l'interface admin.

### 4. Vérification du Stream

Le stream `galsen24` doit avoir :
- ✅ **Input Type** : SRT (ou RTMP si vous changez)
- ✅ **Output Types** : HLS (obligatoire pour la diffusion web)
- ✅ **Status** : RUNNING

### 5. Prochaines Étapes

1. **Testez la connectivité UDP** depuis votre Mac
2. **Vérifiez l'URL exacte** dans OBS
3. **Essayez avec RTMP** pour confirmer que le problème est spécifique à SRT
4. **Vérifiez les logs OBS** pour voir les erreurs exactes

### 6. Support

Si le problème persiste :
1. Capturez les logs OBS complets
2. Testez avec RTMP pour isoler le problème
3. Vérifiez votre configuration réseau/firewall

---

## Résumé

Le serveur est **correctement configuré** et **prêt à recevoir** des connexions SRT. Le problème vient du fait que **le signal n'arrive pas au serveur** depuis votre client (OBS/vMix).

**Solution immédiate** : Utilisez **RTMP** qui est plus fiable et plus simple à configurer.


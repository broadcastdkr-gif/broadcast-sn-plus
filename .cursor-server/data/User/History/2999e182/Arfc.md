# 📱 Configuration Larix Broadcaster - SRT

Guide détaillé pour configurer Larix Broadcaster avec SRT sur Sunu Live Platform.

---

## ✅ Configuration Correcte

### Paramètres Larix

1. **Type de connexion** : **SRT**
2. **Adresse** : `sunu-live.broadcastsnplus.com`
   - ⚠️ **PAS d'IP directe** (utiliser le domaine)
3. **Port** : `6000`
4. **Stream ID** : `publish:galsen24`
   - ⚠️ **CRITIQUE** : Doit commencer par `publish:`
   - ⚠️ **PAS d'espace** avant ou après
5. **Passphrase** : (Laisser vide si non configuré dans le stream)
6. **Latency** : `2000` ms (ou `3000-4000` ms si réseau instable)
7. **Bitrate** : `1800` kbps
8. **Résolution** : `1280x720`
9. **FPS** : `25` ou `30`

### Exemple pour Stream Key `galsen24`

```
Type: SRT
Adresse: sunu-live.broadcastsnplus.com
Port: 6000
Stream ID: publish:galsen24
Passphrase: (vide)
Latency: 2000 ms
Bitrate: 1800 kbps
Résolution: 1280x720
FPS: 25
```

---

## 🔍 Vérifications

### 1. Vérifier que le Stream est Démarré

- Aller sur l'interface admin : `https://sunu-live.broadcastsnplus.com`
- Vérifier que le stream `galsen24` est en statut **🔴 LIVE**
- Si pas démarré, cliquer sur **"Démarrer"**

### 2. Vérifier le Stream ID dans Larix

**❌ INCORRECT** :
- `galsen24` (manque le préfixe `publish:`)
- `publish: galsen24` (espace après les deux-points)
- `publish:galsen24 ` (espace à la fin)

**✅ CORRECT** :
- `publish:galsen24` (exactement comme ça)

### 3. Vérifier la Connexion Réseau

**Sur votre appareil (iPhone/Android)** :

1. Vérifier que vous êtes connecté à Internet (WiFi ou 4G/5G)
2. Tester la connexion au serveur :
   - Ouvrir un navigateur
   - Aller sur : `https://sunu-live.broadcastsnplus.com`
   - Si la page charge → Connexion OK
   - Si erreur → Problème réseau/firewall

### 4. Vérifier les Logs Serveur

**Sur le serveur** :
```bash
cd /home/ubuntu/sunu-live-platform
docker compose logs mediamtx --tail 50 | grep -E "SRT|galsen24|publish"
```

**Ce que vous devriez voir** :
- `[SRT] [conn IP_EXTERNE:PORT] opened` (connexion externe)
- `[SRT] publishing path 'galsen24'` (stream publié)

**Si vous voyez seulement** :
- `[SRT] [conn 172.19.0.7:PORT]` → Connexion interne uniquement, pas de signal externe

---

## 🚨 Problèmes Courants

### Problème 1 : "Connection Failed" dans Larix

**Causes possibles** :
1. Stream ID incorrect
2. Port bloqué par firewall
3. Serveur non accessible

**Solutions** :
1. Vérifier le Stream ID : `publish:galsen24` (exactement)
2. Vérifier que le stream est démarré dans l'interface
3. Tester avec un autre réseau (4G au lieu de WiFi)

### Problème 2 : Larix dit "Connected" mais pas de signal sur le serveur

**Causes possibles** :
1. Stream ID mal formaté (espace, caractère invisible)
2. Firewall bloque UDP sortant sur votre appareil
3. NAT/router bloque la connexion UDP

**Solutions** :
1. Recopier exactement le Stream ID : `publish:galsen24`
2. Désactiver temporairement le firewall sur votre appareil
3. Essayer depuis un autre réseau

### Problème 3 : Connexion instable (déconnexions fréquentes)

**Solutions** :
1. Augmenter la Latency dans Larix : `3000` ou `4000` ms
2. Réduire le Bitrate : `1500` kbps au lieu de `1800`
3. Vérifier la qualité de la connexion réseau

---

## 📋 Checklist de Dépannage

- [ ] Stream démarré dans l'interface admin
- [ ] Stream ID correct : `publish:galsen24` (sans espace)
- [ ] Adresse correcte : `sunu-live.broadcastsnplus.com` (pas d'IP)
- [ ] Port correct : `6000`
- [ ] Connexion Internet active (WiFi ou 4G/5G)
- [ ] Serveur accessible depuis navigateur
- [ ] Latency configurée : `2000-4000` ms
- [ ] Bitrate adapté : `1800` kbps max
- [ ] Résolution : `1280x720` (pas 1920x1080)
- [ ] FPS : `25` ou `30` (pas 50 ou 60)

---

## 🔧 Test de Connexion

**Sur le serveur** (pour vérifier si le signal arrive) :
```bash
cd /home/ubuntu/sunu-live-platform
docker compose logs mediamtx -f | grep -E "SRT.*\[conn.*[0-9]+\.[0-9]+\.[0-9]+\.[0-9]+|publish.*galsen24"
```

**Ce que vous devriez voir quand Larix se connecte** :
```
[SRT] [conn VOTRE_IP_EXTERNE:PORT] opened
[SRT] publishing path 'galsen24'
```

**Si vous ne voyez rien** :
- Le signal n'arrive pas au serveur
- Vérifier le Stream ID dans Larix
- Vérifier la connexion réseau

---

## 📞 Support

**Contact** : Broadcast Sénégal  
**Téléphone** : +221 77 724 56 54

---

**✅ Si tout est correctement configuré, le stream devrait apparaître en 🔴 LIVE dans l'interface admin !**


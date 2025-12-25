# 🔍 Vérification Larix - Problème Fallback

Vous voyez l'image de fallback au lieu de votre caméra. Cela signifie que le signal SRT depuis Larix n'arrive pas correctement au serveur.

---

## ✅ Checklist de Vérification

### 1. Vérifier le Stream ID dans Larix

**Le Stream ID doit être EXACTEMENT** :
```
publish:galsen24
```

**Points critiques** :
- ✅ Commence par `publish:` (avec les deux-points)
- ✅ Pas d'espace avant ou après
- ✅ Tout en minuscules
- ❌ **PAS** : `galsen24` (manque `publish:`)
- ❌ **PAS** : `publish: galsen24` (espace après les deux-points)
- ❌ **PAS** : `Publish:galsen24` (majuscule)

### 2. Vérifier les Paramètres Larix

**Configuration correcte** :
- **Type** : SRT
- **Adresse** : `sunu-live.broadcastsnplus.com`
- **Port** : `6000`
- **Stream ID** : `publish:galsen24`
- **Passphrase** : (vide, sauf si configuré)
- **Latency** : `2000` ms (ou `3000-4000` ms si réseau instable)
- **Bitrate** : `1800` kbps
- **Résolution** : `1280x720`
- **FPS** : `25` ou `30`

### 3. Vérifier le Statut dans Larix

Dans Larix, vérifiez que :
- ✅ Le statut affiche **"Connected"** ou **"Streaming"**
- ✅ Pas d'erreur de connexion
- ✅ Le bitrate est actif (chiffres qui changent)

### 4. Vérifier que le Stream est Démarré

1. Aller sur : `https://sunu-live.broadcastsnplus.com`
2. Vérifier que le stream `galsen24` est en statut **🔴 LIVE**
3. Si pas démarré, cliquer sur **"Démarrer"**

---

## 🔧 Actions à Faire

### Étape 1 : Vérifier le Stream ID

1. Ouvrir Larix
2. Aller dans les paramètres de la connexion
3. Vérifier le **Stream ID**
4. Il doit être **exactement** : `publish:galsen24`
5. Si différent, corriger et sauvegarder

### Étape 2 : Redémarrer le Stream

1. Dans Larix : **Arrêter** le stream
2. Attendre 2 secondes
3. **Redémarrer** le stream
4. Vérifier que le statut affiche "Connected"

### Étape 3 : Vérifier les Logs Serveur

Sur le serveur, surveiller les logs :
```bash
cd /home/ubuntu/sunu-live-platform
docker compose logs mediamtx -f | grep -E "SRT|publish|galsen24"
```

**Ce que vous devriez voir** :
```
[SRT] [conn VOTRE_IP:PORT] opened
[SRT] publishing path 'galsen24'
```

**Si vous ne voyez rien** :
- Le signal n'arrive pas au serveur
- Vérifier le Stream ID dans Larix
- Vérifier la connexion réseau

### Étape 4 : Redémarrer le Stream depuis l'Interface

1. Aller sur l'interface admin
2. Trouver le stream `galsen24`
3. Cliquer sur **"Arrêter"**
4. Attendre 2 secondes
5. Cliquer sur **"Démarrer"**
6. Vérifier que le statut passe à **🔴 LIVE**

---

## 🚨 Problèmes Courants

### Problème 1 : Stream ID Incorrect

**Symptôme** : Fallback permanent, pas de signal

**Solution** :
- Vérifier que le Stream ID est **exactement** `publish:galsen24`
- Pas d'espace, pas de majuscule
- Recopier depuis le guide si nécessaire

### Problème 2 : Connexion Instable

**Symptôme** : Connexion qui se fait et se défait

**Solution** :
- Augmenter la Latency dans Larix : `3000` ou `4000` ms
- Réduire le Bitrate : `1500` kbps
- Vérifier la qualité de la connexion réseau (WiFi ou 4G/5G)

### Problème 3 : Erreur de Décodage

**Symptôme** : Connexion mais erreur dans les logs

**Solution** :
- Vérifier la résolution : `1280x720` (pas 1920x1080)
- Vérifier le FPS : `25` ou `30` (pas 50 ou 60)
- Vérifier le codec : H.264 pour vidéo, AAC pour audio

---

## 📋 Configuration Larix Complète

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
Codec Vidéo: H.264
Codec Audio: AAC
```

---

## 🔄 Test de Connexion

**Sur le serveur** (pour voir si le signal arrive) :
```bash
cd /home/ubuntu/sunu-live-platform
docker compose logs mediamtx -f | grep -E "SRT.*\[conn.*[0-9]+\.[0-9]+\.[0-9]+\.[0-9]+|publish.*galsen24"
```

**Quand Larix se connecte, vous devriez voir** :
```
[SRT] [conn VOTRE_IP:PORT] opened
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

**✅ Une fois le Stream ID correct et la connexion établie, vous devriez voir votre caméra au lieu du fallback !**


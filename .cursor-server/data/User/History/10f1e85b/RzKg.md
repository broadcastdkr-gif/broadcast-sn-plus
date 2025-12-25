# 🔧 Configuration Firebase - Domaine Autorisé

## ❌ Erreur Actuelle

```
Firebase: Error (auth/unauthorized-domain)
The current domain is not authorized for OAuth operations.
Domain: sunu-live.broadcastsnplus.com
```

## ✅ Solution

Il faut ajouter le domaine `sunu-live.broadcastsnplus.com` dans la liste des domaines autorisés de Firebase.

---

## 📋 Étapes à Suivre

### 1. Accéder à Firebase Console

🌐 **Lien direct** : 
https://console.firebase.google.com/project/grilletv-broadcastsnplus/authentication/settings

### 2. Ajouter le Domaine Autorisé

1. Dans Firebase Console, allez dans **Authentication**
2. Cliquez sur l'onglet **Settings** (Paramètres)
3. Faites défiler jusqu'à **Authorized domains** (Domaines autorisés)
4. Cliquez sur **Add domain** (Ajouter un domaine)
5. Entrez : `sunu-live.broadcastsnplus.com`
6. Cliquez sur **Add** (Ajouter)

### 3. Domaines à Ajouter

Assurez-vous que ces domaines sont dans la liste :

✅ `localhost` (déjà présent par défaut)
✅ `grilletv-broadcastsnplus.firebaseapp.com` (déjà présent par défaut)
✅ `sunu-live.broadcastsnplus.com` (à ajouter)

### 4. Vérification

Après avoir ajouté le domaine :
- Attendez quelques secondes pour que la configuration se propage
- Rechargez la page de l'application
- Testez la connexion Google

---

## 🔍 Vérification Actuelle

Pour vérifier les domaines actuellement autorisés :

1. Allez sur : https://console.firebase.google.com/project/grilletv-broadcastsnplus/authentication/settings
2. Section **Authorized domains**
3. Vérifiez que `sunu-live.broadcastsnplus.com` est présent

---

## ⚠️ Notes Importantes

- Les changements peuvent prendre quelques minutes à se propager
- Si vous avez plusieurs sous-domaines, ajoutez-les tous
- Le domaine doit correspondre exactement (sans http:// ou https://)

---

## 🚀 Après Configuration

Une fois le domaine ajouté :
1. Rechargez la page de l'application
2. Testez la connexion Google
3. L'erreur `auth/unauthorized-domain` devrait disparaître

---

**Date** : $(date)
**Domaine à ajouter** : `sunu-live.broadcastsnplus.com`


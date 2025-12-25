# 🔗 Instructions pour Connecter à GitHub

## ✅ Vous êtes déjà connecté à GitHub Actions dans Cursor

Parfait ! Maintenant, connectons votre projet local à votre repository GitHub.

## 📋 Étapes Rapides

### 1. Trouver l'URL de votre Repository GitHub

**Si vous avez déjà un repository:**
1. Allez sur [GitHub.com](https://github.com)
2. Ouvrez votre repository
3. Cliquez sur le bouton vert **"Code"**
4. Copiez l'URL (HTTPS ou SSH)

**Si vous devez créer un repository:**
1. Allez sur [GitHub.com](https://github.com) → **"New repository"**
2. Nommez-le (ex: `broadcast-sn-plus`)
3. ⚠️ **NE cochez PAS** "Initialize with README" (déjà fait localement)
4. ⚠️ **NE cochez PAS** "Add .gitignore" (déjà configuré)
5. Cliquez sur **"Create repository"**
6. Copiez l'URL affichée

### 2. Connecter le Projet

**Méthode Simple (Script automatique):**

```bash
# Utilisez le script que j'ai créé
./connect_github.sh <votre-url-github>
```

Exemple:
```bash
./connect_github.sh https://github.com/votre-username/broadcast-sn-plus.git
```

**Méthode Manuelle:**

```bash
# 1. Ajouter le remote GitHub
git remote add origin <votre-url-github>

# 2. Vérifier que c'est bien configuré
git remote -v

# 3. Pousser le code vers GitHub
git push -u origin main
```

### 3. Vérifier sur GitHub

Une fois le code poussé:
1. Rafraîchissez votre repository sur GitHub
2. Vous devriez voir tous vos fichiers
3. Allez dans l'onglet **"Actions"** pour voir les workflows s'exécuter

## 🎯 Exemples d'URLs

**HTTPS (plus simple, nécessite authentification):**
```
https://github.com/votre-username/broadcast-sn-plus.git
```

**SSH (plus sécurisé, nécessite clé SSH configurée):**
```
git@github.com:votre-username/broadcast-sn-plus.git
```

## ⚠️ Si vous avez déjà un remote

Si vous avez déjà configuré un remote `origin`, vous verrez:
```
fatal: remote origin already exists
```

**Solution:**
```bash
# Voir le remote actuel
git remote -v

# Supprimer l'ancien
git remote remove origin

# Ajouter le nouveau
git remote add origin <nouvelle-url>
```

## ✅ Après la Connexion

Une fois connecté, les fonctionnalités suivantes seront automatiquement actives:

- ✅ **GitHub Actions** - Tests et builds automatiques
- ✅ **Dependabot** - Mises à jour automatiques
- ✅ **CodeQL** - Analyse de sécurité
- ✅ **Templates** - Issues et PRs structurés

## 🆘 Besoin d'Aide?

Si vous me donnez l'URL de votre repository GitHub, je peux configurer tout ça pour vous automatiquement!

---

**Astuce:** Si vous utilisez Cursor avec GitHub connecté, vous pouvez aussi utiliser l'interface graphique pour pousser votre code.


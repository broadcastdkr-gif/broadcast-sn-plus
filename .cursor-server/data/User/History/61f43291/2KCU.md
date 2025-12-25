# 🔗 Guide de Connexion à GitHub

Ce guide vous explique comment connecter votre repository local à GitHub pour bénéficier de toutes les fonctionnalités configurées.

## 📋 Prérequis

- ✅ Compte GitHub (créer sur [github.com](https://github.com) si nécessaire)
- ✅ Repository Git local configuré (déjà fait ✅)
- ✅ Clé SSH configurée (recommandé) ou accès HTTPS

## 🚀 Étapes de Connexion

### Option 1: Créer un Nouveau Repository sur GitHub

#### 1. Créer le Repository

1. Aller sur [GitHub.com](https://github.com)
2. Cliquer sur le bouton **"+"** en haut à droite → **"New repository"**
3. Remplir les informations:
   - **Repository name**: `broadcast-sn-plus` (ou votre nom préféré)
   - **Description**: "Projets Broadcast SN+ - GrilleTV Pro V4 et Sunu Live Platform"
   - **Visibility**: 
     - 🔒 **Private** (recommandé pour projets privés)
     - 🌐 **Public** (si vous voulez partager)
   - ⚠️ **NE PAS** cocher "Initialize with README" (déjà fait localement)
   - ⚠️ **NE PAS** ajouter .gitignore ou license (déjà configurés)
4. Cliquer sur **"Create repository"**

#### 2. Connecter le Repository Local

**Avec HTTPS (plus simple):**

```bash
# Ajouter le remote GitHub
git remote add origin https://github.com/VOTRE-USERNAME/broadcast-sn-plus.git

# Vérifier
git remote -v
```

**Avec SSH (plus sécurisé, recommandé):**

```bash
# Ajouter le remote GitHub
git remote add origin git@github.com:VOTRE-USERNAME/broadcast-sn-plus.git

# Vérifier
git remote -v
```

#### 3. Pousser le Code

```bash
# Pousser la branche main
git push -u origin main

# Si vous avez d'autres branches
git push -u origin --all

# Pousser les tags (si vous en avez)
git push -u origin --tags
```

### Option 2: Connecter à un Repository Existant

Si vous avez déjà un repository GitHub:

```bash
# Ajouter le remote
git remote add origin https://github.com/VOTRE-USERNAME/nom-repo.git

# Ou avec SSH
git remote add origin git@github.com:VOTRE-USERNAME/nom-repo.git

# Pousser
git push -u origin main
```

## 🔐 Configuration SSH (Recommandé)

### 1. Vérifier si vous avez déjà une clé SSH

```bash
ls -al ~/.ssh
```

### 2. Générer une Nouvelle Clé SSH

```bash
# Générer une clé SSH
ssh-keygen -t ed25519 -C "votre.email@example.com"

# Appuyer sur Entrée pour accepter l'emplacement par défaut
# Entrer un mot de passe (optionnel mais recommandé)
```

### 3. Ajouter la Clé à l'Agent SSH

```bash
# Démarrer l'agent SSH
eval "$(ssh-agent -s)"

# Ajouter la clé
ssh-add ~/.ssh/id_ed25519
```

### 4. Ajouter la Clé à GitHub

```bash
# Afficher la clé publique
cat ~/.ssh/id_ed25519.pub
```

Puis:
1. Copier tout le contenu affiché
2. Aller sur GitHub → Settings → SSH and GPG keys
3. Cliquer sur **"New SSH key"**
4. Coller la clé et sauvegarder

### 5. Tester la Connexion

```bash
ssh -T git@github.com
```

Vous devriez voir: `Hi VOTRE-USERNAME! You've successfully authenticated...`

## 🔄 Workflow Après Connexion

### Travailler Localement

```bash
# 1. Créer une branche
git checkout -b feature/ma-fonctionnalite

# 2. Travailler et committer
git add .
git commit -m "feat: ma fonctionnalité"

# 3. Pousser vers GitHub
git push origin feature/ma-fonctionnalite

# 4. Créer une Pull Request sur GitHub
# Aller sur GitHub → New Pull Request
```

### Synchroniser avec GitHub

```bash
# Récupérer les changements
git fetch origin

# Merger dans votre branche
git merge origin/main

# Ou utiliser rebase
git rebase origin/main
```

## ✅ Vérification

Après la connexion, vérifiez que tout fonctionne:

```bash
# Voir les remotes
git remote -v

# Voir les branches distantes
git branch -r

# Voir l'état
git status
```

## 🎯 Activer les Fonctionnalités GitHub

Une fois connecté, les fonctionnalités suivantes seront automatiquement actives:

### 1. GitHub Actions

Les workflows CI/CD s'exécuteront automatiquement sur chaque:
- Push vers `main` ou `develop`
- Pull Request

Vérifiez dans l'onglet **"Actions"** sur GitHub.

### 2. Dependabot

Dependabot créera automatiquement des PRs pour les mises à jour de dépendances.

Vérifiez dans l'onglet **"Security"** → **"Dependabot alerts"**.

### 3. CodeQL

L'analyse de sécurité s'exécutera automatiquement.

Vérifiez dans l'onglet **"Security"** → **"Code scanning"**.

### 4. Branch Protection

Configurez la protection des branches sur GitHub:

1. Aller dans **Settings** → **Branches**
2. Ajouter une règle pour `main`:
   - ✅ Require pull request reviews
   - ✅ Require status checks to pass
   - ✅ Require branches to be up to date
   - ✅ Include administrators

## 🆘 Problèmes Courants

### Erreur: "remote origin already exists"

```bash
# Voir les remotes existants
git remote -v

# Supprimer l'ancien remote
git remote remove origin

# Ajouter le nouveau
git remote add origin <url>
```

### Erreur: "Permission denied (publickey)"

```bash
# Vérifier la clé SSH
ssh -T git@github.com

# Si ça ne fonctionne pas, utiliser HTTPS à la place
git remote set-url origin https://github.com/VOTRE-USERNAME/repo.git
```

### Erreur: "failed to push some refs"

```bash
# Récupérer d'abord les changements distants
git pull origin main --rebase

# Puis pousser
git push origin main
```

### Erreur: "authentication failed"

Pour HTTPS:
1. Utiliser un Personal Access Token au lieu du mot de passe
2. Créer un token: GitHub → Settings → Developer settings → Personal access tokens
3. Utiliser le token comme mot de passe

## 📚 Ressources

- [GitHub Documentation](https://docs.github.com/)
- [GitHub Guides](https://guides.github.com/)
- [SSH Keys Guide](https://docs.github.com/en/authentication/connecting-to-github-with-ssh)

## ✅ Checklist de Connexion

- [ ] Compte GitHub créé
- [ ] Repository GitHub créé
- [ ] Remote `origin` ajouté
- [ ] Clé SSH configurée (ou HTTPS configuré)
- [ ] Code poussé vers GitHub
- [ ] Branch protection configurée
- [ ] GitHub Actions fonctionnent
- [ ] Dependabot actif

---

**Une fois connecté, toutes les fonctionnalités configurées seront automatiquement actives!** 🎉


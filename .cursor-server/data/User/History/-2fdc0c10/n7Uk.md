# 🚀 Guide de Configuration Git & GitHub

Ce guide vous explique comment configurer et utiliser Git et GitHub pour améliorer votre projet.

## 📋 Prérequis

- Git installé sur votre système
- Compte GitHub (optionnel, pour la collaboration)
- Accès SSH configuré (recommandé)

## 🔧 Configuration Initiale

### 1. Vérifier l'Installation de Git

```bash
git --version
```

Si Git n'est pas installé:

```bash
# Ubuntu/Debian
sudo apt update
sudo apt install git

# CentOS/RHEL
sudo yum install git
```

### 2. Configuration Git Globale

```bash
# Configurer votre nom
git config --global user.name "Votre Nom"

# Configurer votre email
git config --global user.email "votre.email@example.com"

# Configurer l'éditeur par défaut
git config --global core.editor "nano"  # ou "vim", "code" pour VS Code

# Configurer la branche par défaut
git config --global init.defaultBranch main

# Vérifier la configuration
git config --list
```

### 3. Configuration SSH (Recommandé)

```bash
# Générer une clé SSH
ssh-keygen -t ed25519 -C "votre.email@example.com"

# Afficher la clé publique
cat ~/.ssh/id_ed25519.pub

# Copier la clé et l'ajouter sur GitHub:
# Settings > SSH and GPG keys > New SSH key
```

## 📦 Utilisation Locale (Sans GitHub)

### 1. Initialiser un Repository

```bash
cd /home/ubuntu
git init
git branch -m main
```

### 2. Premier Commit

```bash
# Ajouter tous les fichiers
git add .

# Créer le premier commit
git commit -m "feat: initial commit"

# Voir l'historique
git log
```

### 3. Travailler avec Git

```bash
# Voir l'état
git status

# Voir les différences
git diff

# Ajouter des fichiers
git add fichier1.ts fichier2.ts

# Committer
git commit -m "feat: ajout nouvelle fonctionnalité"

# Voir l'historique
git log --oneline --graph
```

## 🌐 Utilisation avec GitHub

### 1. Créer un Repository sur GitHub

1. Aller sur [GitHub.com](https://github.com)
2. Cliquer sur "New repository"
3. Choisir un nom et une description
4. **Ne pas** initialiser avec README (déjà fait localement)
5. Cliquer sur "Create repository"

### 2. Connecter le Repository Local

```bash
# Ajouter le remote GitHub
git remote add origin https://github.com/votre-username/votre-repo.git

# Ou avec SSH (recommandé)
git remote add origin git@github.com:votre-username/votre-repo.git

# Vérifier
git remote -v
```

### 3. Pousser vers GitHub

```bash
# Pousser la branche main
git push -u origin main

# Pour les branches suivantes
git push origin nom-de-branche
```

### 4. Cloner un Repository

```bash
# Cloner avec HTTPS
git clone https://github.com/votre-username/votre-repo.git

# Cloner avec SSH
git clone git@github.com:votre-username/votre-repo.git

# Cloner dans un dossier spécifique
git clone https://github.com/votre-username/votre-repo.git mon-projet
```

## 🔄 Workflow Quotidien

### Créer une Nouvelle Fonctionnalité

```bash
# 1. Mettre à jour main
git checkout main
git pull origin main

# 2. Créer une branche
git checkout -b feature/ma-fonctionnalite

# 3. Travailler
# ... éditez les fichiers ...

# 4. Ajouter et committer
git add .
git commit -m "feat: ajout de ma fonctionnalité"

# 5. Pousser
git push origin feature/ma-fonctionnalite

# 6. Créer une Pull Request sur GitHub
```

### Synchroniser avec les Changements Distants

```bash
# Récupérer les changements
git fetch origin

# Voir les différences
git log HEAD..origin/main

# Merger les changements
git merge origin/main

# Ou utiliser rebase (préféré)
git rebase origin/main
```

### Corriger un Bug

```bash
# Créer une branche bugfix
git checkout -b bugfix/nom-du-bug main

# Corriger
# ... modifications ...

# Committer
git add .
git commit -m "fix: correction du bug X"

# Pousser
git push origin bugfix/nom-du-bug
```

## 🎯 Commandes Utiles

### Voir l'État

```bash
# État général
git status

# Différences non commitées
git diff

# Différences commitées
git diff HEAD~1

# Historique
git log --oneline --graph --all
```

### Gérer les Branches

```bash
# Lister les branches
git branch

# Lister toutes les branches (y compris distantes)
git branch -a

# Créer une branche
git branch nom-branche

# Changer de branche
git checkout nom-branche

# Créer et changer de branche
git checkout -b nom-branche

# Supprimer une branche locale
git branch -d nom-branche

# Supprimer une branche distante
git push origin --delete nom-branche
```

### Annuler des Changements

```bash
# Annuler les modifications non commitées
git checkout -- fichier.ts

# Annuler tous les changements non commités
git reset --hard HEAD

# Annuler le dernier commit (garder les fichiers)
git reset --soft HEAD~1

# Annuler le dernier commit (supprimer les fichiers)
git reset --hard HEAD~1
```

### Stash (Mettre de Côté)

```bash
# Sauvegarder temporairement les changements
git stash

# Voir les stashes
git stash list

# Récupérer le dernier stash
git stash pop

# Appliquer un stash sans le supprimer
git stash apply

# Supprimer un stash
git stash drop
```

## 🔍 Recherche et Navigation

```bash
# Chercher dans l'historique
git log --grep="mot-clé"

# Chercher dans le code
git grep "texte"

# Voir qui a modifié un fichier
git blame fichier.ts

# Voir l'historique d'un fichier
git log --follow fichier.ts
```

## 🏷️ Tags et Releases

```bash
# Créer un tag
git tag -a v1.0.0 -m "Release version 1.0.0"

# Lister les tags
git tag

# Pousser un tag
git push origin v1.0.0

# Pousser tous les tags
git push origin --tags
```

## 🔐 Sécurité

### Ne Jamais Commiter

- Fichiers `.env` avec secrets
- Mots de passe
- Clés API
- Certificats privés
- Données sensibles

### Utiliser .gitignore

Tous les fichiers sensibles doivent être dans `.gitignore`:

```bash
# Vérifier ce qui sera ignoré
git check-ignore -v fichier.env
```

## 🆘 Problèmes Courants

### Conflits de Merge

```bash
# Voir les conflits
git status

# Résoudre manuellement dans les fichiers
# Puis:
git add fichier-resolu.ts
git commit
```

### Commit Accidentel sur Main

```bash
# Créer une branche depuis le commit actuel
git branch feature/ma-fonctionnalite

# Réinitialiser main
git reset --hard origin/main

# Continuer sur la branche
git checkout feature/ma-fonctionnalite
```

### Perdre un Commit

```bash
# Voir l'historique complet
git reflog

# Récupérer un commit perdu
git checkout <hash-du-commit>
```

## 📚 Ressources

- [Documentation Git Officielle](https://git-scm.com/doc)
- [GitHub Guides](https://guides.github.com/)
- [Atlassian Git Tutorials](https://www.atlassian.com/git/tutorials)
- [Conventional Commits](https://www.conventionalcommits.org/)

## ✅ Checklist de Démarrage

- [ ] Git installé et configuré
- [ ] Repository Git initialisé
- [ ] `.gitignore` configuré
- [ ] Premier commit créé
- [ ] Repository GitHub créé (optionnel)
- [ ] Remote configuré (si GitHub)
- [ ] Branche `main` créée
- [ ] Documentation lue

---

**Besoin d'aide?** Consultez [CONTRIBUTING.md](./CONTRIBUTING.md) ou ouvrez une issue sur GitHub.


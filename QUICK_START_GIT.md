# ⚡ Démarrage Rapide Git & GitHub

Guide ultra-rapide pour commencer à utiliser Git et GitHub sur votre projet.

## 🚀 En 5 Minutes

### 1. Vérifier que Git est configuré

```bash
git config --list
```

Si besoin, configurez:
```bash
git config --global user.name "Votre Nom"
git config --global user.email "votre@email.com"
```

### 2. Voir l'état actuel

```bash
git status
```

### 3. Ajouter vos projets au repository

```bash
# Ajouter tous les fichiers (sauf ceux dans .gitignore)
git add .

# Voir ce qui sera commité
git status
```

### 4. Créer le premier commit

```bash
git commit -m "feat: initial commit avec configuration Git/GitHub"
```

### 5. (Optionnel) Connecter à GitHub

```bash
# Créer un repository sur GitHub.com, puis:
git remote add origin https://github.com/votre-username/votre-repo.git
git push -u origin main
```

## 📝 Commandes Essentielles

```bash
# Voir l'état
git status

# Ajouter des fichiers
git add fichier.ts
git add .                    # Tous les fichiers

# Committer
git commit -m "feat: description"

# Voir l'historique
git log --oneline

# Créer une branche
git checkout -b feature/nom

# Changer de branche
git checkout main

# Pousser vers GitHub
git push origin nom-branche
```

## 🎯 Workflow Simple

```bash
# 1. Travailler
# ... éditez vos fichiers ...

# 2. Ajouter
git add .

# 3. Committer
git commit -m "feat: ma fonctionnalité"

# 4. Pousser
git push origin main
```

## 📚 Documentation Complète

- **[SETUP_GIT.md](./SETUP_GIT.md)** - Configuration détaillée
- **[GIT_WORKFLOW.md](./GIT_WORKFLOW.md)** - Workflow avancé
- **[CONTRIBUTING.md](./CONTRIBUTING.md)** - Guide de contribution

## ✅ Checklist

- [ ] Git configuré (`user.name` et `user.email`)
- [ ] Repository initialisé (`git init`)
- [ ] Fichiers ajoutés (`git add .`)
- [ ] Premier commit créé
- [ ] (Optionnel) Repository GitHub créé
- [ ] (Optionnel) Remote configuré

---

**C'est tout!** Vous êtes prêt à utiliser Git et GitHub. 🎉


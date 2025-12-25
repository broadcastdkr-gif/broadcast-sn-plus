# 🔄 Guide de Workflow Git

Ce document décrit les bonnes pratiques et workflows Git pour nos projets.

## 🌿 Structure des Branches

### Branches Principales

- **`main`** - Branche de production, toujours stable
  - Protection: Ne peut pas être pushée directement
  - Merge uniquement via Pull Request
  - Requiert des reviews et des tests qui passent

- **`develop`** - Branche de développement
  - Intégration des nouvelles fonctionnalités
  - Tests continus
  - Base pour les releases

### Branches de Fonctionnalités

- **`feature/nom-fonctionnalite`** - Nouvelles fonctionnalités
  - Créée depuis `develop`
  - Merge dans `develop` une fois terminée
  - Exemple: `feature/export-pdf`, `feature/user-authentication`

### Branches de Correction

- **`bugfix/nom-bug`** - Corrections de bugs
  - Créée depuis `develop` ou `main` selon l'urgence
  - Merge dans `develop` et `main` si critique
  - Exemple: `bugfix/login-error`, `bugfix/memory-leak`

### Branches de Hotfix

- **`hotfix/nom-hotfix`** - Corrections urgentes pour production
  - Créée depuis `main`
  - Merge dans `main` ET `develop`
  - Exemple: `hotfix/security-patch`, `hotfix/critical-bug`

### Branches de Release

- **`release/version`** - Préparation des releases
  - Créée depuis `develop`
  - Merge dans `main` et `develop` après release
  - Exemple: `release/v4.2.0`

## 📝 Convention de Nommage des Commits

Nous suivons les [Conventional Commits](https://www.conventionalcommits.org/).

### Format

```
<type>(<scope>): <description>

[corps optionnel]

[footer optionnel]
```

### Types de Commits

| Type | Description | Exemple |
|------|-------------|---------|
| `feat` | Nouvelle fonctionnalité | `feat(api): ajout endpoint création grille` |
| `fix` | Correction de bug | `fix(ui): correction chargement programmes` |
| `docs` | Documentation | `docs(readme): mise à jour installation` |
| `style` | Formatage | `style: formatage avec prettier` |
| `refactor` | Refactorisation | `refactor(auth): simplification logique` |
| `test` | Tests | `test(api): ajout tests création grille` |
| `chore` | Maintenance | `chore: mise à jour dépendances` |
| `perf` | Performance | `perf(db): optimisation requêtes` |
| `ci` | CI/CD | `ci: ajout workflow GitHub Actions` |

### Scopes

- `api` - Backend API
- `ui` - Frontend/Interface
- `auth` - Authentification
- `db` - Base de données
- `config` - Configuration
- `docs` - Documentation

### Exemples

```bash
# Bon
feat(api): ajout endpoint création grille
fix(ui): correction bug chargement programmes
docs(readme): mise à jour section installation

# Mauvais
update
fix bug
ajout fonctionnalité
```

## 🔀 Workflow de Développement

### 1. Créer une Nouvelle Fonctionnalité

```bash
# 1. Mettre à jour develop
git checkout develop
git pull origin develop

# 2. Créer une branche feature
git checkout -b feature/ma-fonctionnalite

# 3. Développer et committer
git add .
git commit -m "feat(api): ajout de la fonctionnalité X"

# 4. Pousser vers GitHub
git push origin feature/ma-fonctionnalite

# 5. Créer une Pull Request sur GitHub
# Merge dans develop après review
```

### 2. Corriger un Bug

```bash
# 1. Créer une branche bugfix
git checkout -b bugfix/nom-du-bug develop

# 2. Corriger et committer
git add .
git commit -m "fix(ui): correction du bug X"

# 3. Pousser et créer PR
git push origin bugfix/nom-du-bug
```

### 3. Hotfix Urgent

```bash
# 1. Créer depuis main
git checkout main
git pull origin main
git checkout -b hotfix/correction-urgente

# 2. Corriger
git add .
git commit -m "fix(api): correction critique sécurité"

# 3. Merge dans main ET develop
git checkout main
git merge hotfix/correction-urgente
git push origin main

git checkout develop
git merge hotfix/correction-urgente
git push origin develop
```

### 4. Préparer une Release

```bash
# 1. Créer branche release
git checkout -b release/v4.2.0 develop

# 2. Finaliser (version, changelog, etc.)
# ... modifications ...

# 3. Merge dans main et develop
git checkout main
git merge release/v4.2.0
git tag -a v4.2.0 -m "Release version 4.2.0"
git push origin main --tags

git checkout develop
git merge release/v4.2.0
git push origin develop
```

## 🔍 Bonnes Pratiques

### Avant de Committer

1. **Vérifier les changements**
   ```bash
   git status
   git diff
   ```

2. **Ajouter uniquement les fichiers pertinents**
   ```bash
   git add fichier1.ts fichier2.ts
   # Éviter: git add .
   ```

3. **Tester localement**
   ```bash
   npm test
   npm run lint
   ```

4. **Commit atomique**
   - Un commit = une modification logique
   - Éviter les commits "WIP" ou "fix"

### Messages de Commit

- ✅ **Descriptif**: Expliquez QUOI et POURQUOI
- ✅ **Concis**: Maximum 72 caractères pour le titre
- ✅ **Formaté**: Suivez les conventions
- ❌ **Éviter**: Messages vagues comme "update" ou "fix"

### Pull Requests

1. **Titre clair**: Résumez les changements
2. **Description détaillée**: Expliquez le contexte
3. **Référencez les issues**: `Fixes #123`
4. **Ajoutez des screenshots**: Si changement UI
5. **Vérifiez les checks**: Tous les tests doivent passer

### Synchronisation

```bash
# Mettre à jour votre branche locale
git fetch origin
git rebase origin/develop

# Ou merge (selon préférence)
git merge origin/develop
```

## 🚫 À Éviter

1. **Commits directement sur main/develop**
   - Toujours utiliser des branches

2. **Force push sur branches partagées**
   - Utilisez `--force-with-lease` si nécessaire

3. **Commits trop gros**
   - Divisez en plusieurs commits logiques

4. **Messages de commit vagues**
   - Soyez spécifique

5. **Ignorer les conflits**
   - Résolvez-les proprement

## 📚 Ressources

- [Git Flow](https://nvie.com/posts/a-successful-git-branching-model/)
- [Conventional Commits](https://www.conventionalcommits.org/)
- [GitHub Flow](https://guides.github.com/introduction/flow/)
- [Atlassian Git Tutorials](https://www.atlassian.com/git/tutorials)

## 🆘 Aide

En cas de problème:

1. Consultez `git status` pour voir l'état
2. Utilisez `git log` pour voir l'historique
3. `git reflog` pour récupérer des commits perdus
4. Demandez de l'aide dans les issues GitHub

---

**Note**: Ce workflow est flexible. Adaptez-le selon les besoins de votre équipe.


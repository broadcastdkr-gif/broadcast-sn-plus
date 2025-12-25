# 🚀 Guide: GitHub Actions dans Cursor

## 📦 Extension GitHub Actions

Vous avez l'extension **GitHub Actions** installée dans Cursor, ce qui vous permet de gérer vos workflows directement depuis l'éditeur.

**Extension:** [GitHub Actions](https://marketplace.cursorapi.com/items/?itemName=GitHub.vscode-github-actions)
- **Nom:** GitHub Actions
- **ID:** GitHub.vscode-github-actions
- **Version:** 0.28.2
- **Éditeur:** GitHub

## ✨ Fonctionnalités de l'Extension

### 1. Visualisation des Workflows

L'extension vous permet de:
- ✅ Voir tous vos workflows GitHub Actions
- ✅ Voir l'état des runs (succès, échec, en cours)
- ✅ Voir les logs directement dans Cursor
- ✅ Relancer des workflows
- ✅ Créer de nouveaux workflows

### 2. Interface dans Cursor

**Où trouver les Actions:**
1. Ouvrez le panneau **Source Control** (Ctrl+Shift+G)
2. Cherchez l'icône **GitHub Actions** dans la barre latérale
3. Ou utilisez la commande: `Ctrl+Shift+P` → "GitHub Actions: Focus on GitHub Actions View"

### 3. Utilisation

**Voir les Workflows:**
- L'extension liste automatiquement tous les workflows dans `.github/workflows/`
- Vous pouvez voir l'historique des exécutions
- Cliquez sur un workflow pour voir les détails

**Voir les Logs:**
- Cliquez sur une exécution pour voir les logs
- Les logs s'affichent directement dans Cursor
- Vous pouvez rechercher dans les logs

**Relancer un Workflow:**
- Clic droit sur une exécution → "Re-run workflow"
- Utile pour tester après des corrections

## 🎯 Workflows Configurés dans Votre Projet

Votre projet a **9 workflows GitHub Actions** configurés:

### 1. **CI/CD Pipeline** (`.github/workflows/ci.yml`)
- Tests et builds automatiques
- S'exécute sur chaque push et PR
- Teste GrilleTV Backend & Frontend
- Teste Sunu Live API & Admin UI

### 2. **Déploiement** (`.github/workflows/deploy.yml`)
- Déploiement automatique en production
- S'exécute sur push vers `main` ou tags `v*`

### 3. **Analyse de Sécurité** (`.github/workflows/codeql.yml`)
- Analyse automatique du code pour vulnérabilités
- S'exécute sur push et PR
- Analyse JavaScript et TypeScript

### 4. **Release** (`.github/workflows/release.yml`)
- Création automatique de releases
- S'exécute sur création de tags `v*.*.*`

### 5. **Protection des Branches** (`.github/workflows/branch-protection.yml`)
- Vérifications pré-merge
- Détection de conflits
- Validation des messages de commit

### 6. **Linting** (`.github/workflows/lint.yml`)
- Linting automatique de tous les projets
- S'exécute sur push et PR

### 7. **Taille des PRs** (`.github/workflows/pr-size.yml`)
- Vérifie la taille des Pull Requests
- Affiche un commentaire avec les statistiques

### 8. **Auto-labeling** (`.github/workflows/labeler.yml`)
- Labels automatiques selon les fichiers modifiés
- S'exécute sur ouverture/synchronisation de PR

### 9. **Stale Issues/PRs** (`.github/workflows/stale.yml`)
- Marque les issues/PRs inactives
- S'exécute tous les dimanches

## 🔍 Comment Utiliser l'Extension

### Étape 1: Ouvrir la Vue GitHub Actions

1. **Méthode 1:** Cliquez sur l'icône GitHub Actions dans la barre latérale
2. **Méthode 2:** `Ctrl+Shift+P` → Tapez "GitHub Actions: Focus on GitHub Actions View"
3. **Méthode 3:** Ouvrez un fichier `.github/workflows/*.yml` et l'extension s'active automatiquement

### Étape 2: Voir les Workflows

Une fois la vue ouverte, vous verrez:
- Liste de tous vos workflows
- État de la dernière exécution
- Nombre de runs réussis/échoués

### Étape 3: Voir les Détails d'une Exécution

1. Cliquez sur un workflow
2. Vous verrez l'historique des exécutions
3. Cliquez sur une exécution pour voir:
   - Les jobs exécutés
   - Les logs de chaque étape
   - Le temps d'exécution
   - Les artefacts générés

### Étape 4: Relancer un Workflow

1. Clic droit sur une exécution
2. Sélectionnez "Re-run workflow"
3. Le workflow sera relancé avec les mêmes paramètres

## 📊 Après le Push vers GitHub

Une fois que vous aurez poussé votre code vers GitHub:

1. **Les workflows s'exécuteront automatiquement**
   - Vous verrez les runs dans l'extension
   - Les workflows CI/CD testeront votre code
   - CodeQL analysera la sécurité

2. **Surveillez les Résultats**
   - Ouvrez la vue GitHub Actions dans Cursor
   - Vérifiez que tous les workflows passent
   - Consultez les logs en cas d'erreur

3. **Corrigez les Problèmes**
   - Si un workflow échoue, consultez les logs
   - Corrigez les erreurs localement
   - Poussez à nouveau (les workflows se relanceront)

## 🎨 Fonctionnalités Avancées

### Syntax Highlighting

L'extension améliore l'édition des fichiers `.yml` de workflows:
- Autocomplétion pour les actions GitHub
- Validation de la syntaxe YAML
- Coloration syntaxique améliorée

### Intégration avec les PRs

- Voir l'état des checks directement dans les PRs
- Voir quels workflows bloquent une PR
- Comprendre pourquoi une PR ne peut pas être mergée

### Notifications

- Recevez des notifications quand un workflow échoue
- Voir les résultats directement dans Cursor
- Pas besoin d'aller sur GitHub.com

## 🆘 Dépannage

### L'extension ne montre pas les workflows

1. Vérifiez que vous êtes connecté à GitHub dans Cursor
2. Vérifiez que le repository est bien connecté
3. Rafraîchissez la vue: `Ctrl+Shift+P` → "GitHub Actions: Refresh"

### Les workflows ne s'exécutent pas

1. Vérifiez que vous avez poussé vers GitHub
2. Vérifiez que les fichiers `.github/workflows/*.yml` sont présents
3. Vérifiez les permissions GitHub Actions sur le repository

### Erreurs dans les workflows

1. Ouvrez les logs dans l'extension
2. Identifiez l'étape qui échoue
3. Corrigez le problème localement
4. Poussez à nouveau

## 📚 Ressources

- [Documentation GitHub Actions](https://docs.github.com/en/actions)
- [Extension GitHub Actions](https://marketplace.cursorapi.com/items/?itemName=GitHub.vscode-github-actions)
- [Workflows de votre projet](.github/workflows/)

## ✅ Checklist

- [x] Extension GitHub Actions installée
- [x] 9 workflows configurés
- [ ] Code poussé vers GitHub
- [ ] Workflows exécutés avec succès
- [ ] Extension fonctionnelle dans Cursor

---

**Astuce:** Une fois votre code poussé vers GitHub, l'extension vous permettra de surveiller et gérer tous vos workflows directement depuis Cursor, sans avoir à aller sur GitHub.com! 🎉


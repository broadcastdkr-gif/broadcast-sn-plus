# ✅ Guide de Vérification des Workflows GitHub Actions

## 🔍 Comment Vérifier que les Workflows Fonctionnent

### 1. Sur GitHub.com

#### Étape 1: Aller sur votre Repository
Allez sur: **https://github.com/broadcastdkr-gif/broadcast-sn-plus**

#### Étape 2: Vérifier l'Onglet Actions
1. Cliquez sur l'onglet **"Actions"** en haut de la page
2. Vous devriez voir:
   - Liste de tous vos workflows
   - État de chaque exécution (✅ succès, ❌ échec, ⏳ en cours)
   - Historique des runs

#### Étape 3: Vérifier un Workflow Spécifique
1. Cliquez sur un workflow (ex: "CI/CD Pipeline")
2. Vous verrez:
   - Les jobs exécutés
   - Le statut de chaque job
   - Les logs détaillés
   - Le temps d'exécution

### 2. Dans Cursor avec l'Extension GitHub Actions

#### Étape 1: Ouvrir la Vue GitHub Actions
1. Cliquez sur l'icône **GitHub Actions** dans la barre latérale
2. Ou: `Ctrl+Shift+P` → "GitHub Actions: Focus on GitHub Actions View"

#### Étape 2: Voir les Workflows
- Vous verrez tous vos workflows listés
- L'état de la dernière exécution
- Le nombre de runs réussis/échoués

#### Étape 3: Voir les Détails
- Cliquez sur un workflow pour voir l'historique
- Cliquez sur une exécution pour voir les logs
- Les logs s'affichent directement dans Cursor

### 3. Vérification des Workflows Configurés

Votre projet a **9 workflows** configurés:

#### ✅ Workflows qui Devraient S'Exécuter Automatiquement

1. **CI/CD Pipeline** (`.github/workflows/ci.yml`)
   - **Déclencheur:** Push vers `main` ou `develop`, Pull Requests
   - **Actions:** Tests et builds pour tous les projets
   - **Vérification:** Devrait s'exécuter après chaque push

2. **CodeQL Security** (`.github/workflows/codeql.yml`)
   - **Déclencheur:** Push vers `main` ou `develop`, Pull Requests
   - **Actions:** Analyse de sécurité du code
   - **Vérification:** Devrait s'exécuter après chaque push

3. **Lint** (`.github/workflows/lint.yml`)
   - **Déclencheur:** Push vers `main` ou `develop`, Pull Requests
   - **Actions:** Linting automatique
   - **Vérification:** Devrait s'exécuter après chaque push

4. **Branch Protection** (`.github/workflows/branch-protection.yml`)
   - **Déclencheur:** Pull Requests
   - **Actions:** Vérifications pré-merge
   - **Vérification:** S'exécute sur les PRs

5. **PR Size Check** (`.github/workflows/pr-size.yml`)
   - **Déclencheur:** Pull Requests
   - **Actions:** Vérifie la taille des PRs
   - **Vérification:** S'exécute sur les PRs

6. **Auto Labeler** (`.github/workflows/labeler.yml`)
   - **Déclencheur:** Pull Requests
   - **Actions:** Labels automatiques
   - **Vérification:** S'exécute sur les PRs

#### ⏰ Workflows Programmés

7. **Stale Issues/PRs** (`.github/workflows/stale.yml`)
   - **Déclencheur:** Tous les dimanches à minuit
   - **Actions:** Marque les issues/PRs inactives
   - **Vérification:** S'exécute automatiquement chaque dimanche

#### 🚀 Workflows de Déploiement

8. **Deploy** (`.github/workflows/deploy.yml`)
   - **Déclencheur:** Push vers `main` ou tags `v*`
   - **Actions:** Déploiement automatique
   - **Vérification:** S'exécute sur push vers main

9. **Release** (`.github/workflows/release.yml`)
   - **Déclencheur:** Création de tags `v*.*.*`
   - **Actions:** Création de releases GitHub
   - **Vérification:** S'exécute lors de la création de tags

## 🔧 Dépannage

### Aucun Workflow Ne S'Exécute

**Problème:** Les workflows ne se déclenchent pas

**Solutions:**
1. Vérifiez que GitHub Actions est activé sur le repository
   - Settings → Actions → General
   - Vérifiez que "Allow all actions" est sélectionné

2. Vérifiez que les fichiers sont bien poussés
   ```bash
   git ls-remote origin main
   ```

3. Vérifiez la syntaxe des workflows
   - Les fichiers doivent être dans `.github/workflows/`
   - Extension `.yml` ou `.yaml`
   - Syntaxe YAML valide

### Workflow Échoue

**Problème:** Un workflow s'exécute mais échoue

**Solutions:**
1. **Voir les Logs**
   - Cliquez sur le workflow qui a échoué
   - Lisez les logs pour identifier l'erreur
   - Cherchez les lignes avec "Error" ou "Failed"

2. **Erreurs Communes:**
   - **"npm install" échoue:** Vérifiez les `package.json`
   - **Tests échouent:** Vérifiez que les tests passent localement
   - **Build échoue:** Vérifiez les erreurs de compilation
   - **Permissions:** Vérifiez les permissions GitHub Actions

3. **Corriger et Re-pousser**
   - Corrigez le problème localement
   - Committez et poussez
   - Les workflows se relanceront automatiquement

### Workflow Ne Se Déclenche Pas

**Problème:** Un workflow spécifique ne s'exécute pas

**Solutions:**
1. Vérifiez les déclencheurs dans le fichier workflow
   - `on: push:` pour les pushes
   - `on: pull_request:` pour les PRs
   - `on: schedule:` pour les workflows programmés

2. Vérifiez les branches
   - Certains workflows ne s'exécutent que sur `main`
   - Vérifiez la configuration `branches:`

## 📊 Vérification Rapide

### Checklist

- [ ] Repository accessible sur GitHub
- [ ] Onglet "Actions" visible
- [ ] Workflows listés dans l'onglet Actions
- [ ] Au moins un workflow s'est exécuté
- [ ] Extension GitHub Actions fonctionne dans Cursor
- [ ] Logs accessibles et lisibles

### Commandes de Vérification

```bash
# Vérifier que le remote est configuré
git remote -v

# Vérifier les branches distantes
git branch -r

# Vérifier l'état
git status

# Voir l'historique
git log --oneline -5
```

## 🎯 Prochaines Actions

### Si Tout Fonctionne ✅

1. **Surveillez les Workflows**
   - Vérifiez régulièrement l'onglet Actions
   - Surveillez les échecs et corrigez-les rapidement

2. **Améliorez Progressivement**
   - Ajoutez plus de tests
   - Améliorez la couverture de code
   - Optimisez les workflows

3. **Utilisez les Fonctionnalités**
   - Créez des Pull Requests
   - Utilisez les templates d'issues
   - Surveillez Dependabot

### Si Quelque Chose Ne Fonctionne Pas ❌

1. **Identifiez le Problème**
   - Lisez les logs
   - Identifiez l'erreur spécifique

2. **Corrigez**
   - Corrigez le problème localement
   - Testez avant de pousser

3. **Re-poussez**
   - Committez la correction
   - Poussez vers GitHub
   - Vérifiez que ça fonctionne

## 📚 Ressources

- **Repository GitHub:** https://github.com/broadcastdkr-gif/broadcast-sn-plus
- **Actions GitHub:** https://github.com/broadcastdkr-gif/broadcast-sn-plus/actions
- **Documentation GitHub Actions:** https://docs.github.com/en/actions
- **Extension Cursor:** Guide dans `GUIDE_GITHUB_ACTIONS_CURSOR.md`

---

**💡 Astuce:** Les workflows peuvent prendre quelques minutes pour s'exécuter. Soyez patient et vérifiez régulièrement l'onglet Actions!



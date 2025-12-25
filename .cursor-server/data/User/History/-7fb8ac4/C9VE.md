# 🚀 Projets Broadcast SN+

Ce repository contient les projets principaux de Broadcast SN+ pour la gestion de grilles de programmes TV et la plateforme de streaming.

## 📦 Projets Inclus

### 📺 GrilleTV Pro V4
Application complète de gestion de grille de programmes télévisuels avec interface moderne et synchronisation cloud.

**Documentation**: [GrilleTV_Pro_V4/README.md](./GrilleTV_Pro_V4/README.md)

### 🎥 Sunu Live Platform
Plateforme de streaming professionnelle basée sur MediaMTX, optimisée pour la diffusion TV 24/7.

**Documentation**: [sunu-live-platform/README.md](./sunu-live-platform/README.md)

## 🛠️ Configuration Git & GitHub

Ce repository est configuré avec des outils Git et GitHub pour améliorer la collaboration et la qualité du code.

### ✨ Fonctionnalités Configurées

- ✅ **Git Initialisé** - Repository Git configuré
- ✅ **CI/CD Automatique** - GitHub Actions pour tests et déploiement
- ✅ **Templates GitHub** - Issues et Pull Requests structurés
- ✅ **Dependabot** - Mises à jour automatiques des dépendances
- ✅ **CodeQL** - Analyse de sécurité automatique
- ✅ **Branch Protection** - Protection des branches principales
- ✅ **Conventional Commits** - Standards de commit messages

## 🚀 Démarrage Rapide

### 1. Configuration Initiale

```bash
# Cloner le repository (si sur GitHub)
git clone https://github.com/votre-org/votre-repo.git
cd votre-repo

# Ou si vous travaillez localement
cd /home/ubuntu
git status
```

### 2. Première Contribution

```bash
# 1. Créer une branche pour votre travail
git checkout -b feature/ma-fonctionnalite

# 2. Faire vos modifications
# ... éditez les fichiers ...

# 3. Ajouter les fichiers modifiés
git add .

# 4. Committer avec un message descriptif
git commit -m "feat: ajout de ma fonctionnalité"

# 5. Pousser vers GitHub
git push origin feature/ma-fonctionnalite

# 6. Créer une Pull Request sur GitHub
```

### 3. Workflow Quotidien

```bash
# Mettre à jour votre branche locale
git checkout main
git pull origin main

# Créer une nouvelle branche
git checkout -b feature/nouvelle-fonctionnalite

# Travailler, committer, pousser
git add .
git commit -m "feat: description"
git push origin feature/nouvelle-fonctionnalite
```

## 📚 Documentation

- **[CONTRIBUTING.md](./CONTRIBUTING.md)** - Guide complet de contribution
- **[GIT_WORKFLOW.md](./GIT_WORKFLOW.md)** - Workflow Git détaillé
- **[GrilleTV_Pro_V4/README.md](./GrilleTV_Pro_V4/README.md)** - Documentation GrilleTV
- **[sunu-live-platform/README.md](./sunu-live-platform/README.md)** - Documentation Sunu Live

## 🔧 Outils GitHub Configurés

### GitHub Actions

Les workflows CI/CD sont configurés dans `.github/workflows/`:

- **`ci.yml`** - Tests et builds automatiques
- **`deploy.yml`** - Déploiement automatique
- **`codeql.yml`** - Analyse de sécurité
- **`release.yml`** - Création de releases
- **`branch-protection.yml`** - Vérifications pré-merge

### Templates

- **Issues**: Bug reports, Feature requests, Questions
- **Pull Requests**: Template structuré avec checklist

### Dependabot

Mises à jour automatiques des dépendances pour:
- GrilleTV Backend & Frontend
- Sunu Live API & Admin UI
- Docker images
- GitHub Actions

## 🎯 Bonnes Pratiques

### Commits

Suivez les [Conventional Commits](https://www.conventionalcommits.org/):

```bash
feat(api): ajout endpoint création grille
fix(ui): correction bug chargement
docs(readme): mise à jour installation
```

### Branches

- `main` - Production (protégée)
- `develop` - Développement
- `feature/*` - Nouvelles fonctionnalités
- `bugfix/*` - Corrections de bugs
- `hotfix/*` - Corrections urgentes

### Pull Requests

1. Titre clair et descriptif
2. Description détaillée des changements
3. Référencez les issues liées
4. Ajoutez des screenshots si changement UI
5. Vérifiez que tous les tests passent

## 🔐 Sécurité

- **CodeQL** analyse automatiquement le code pour les vulnérabilités
- **Dependabot** alerte sur les dépendances vulnérables
- **Secrets** ne doivent jamais être commités (utilisez `.env`)

## 📊 Statistiques

- **2 projets principaux**
- **4 applications** (2 backends, 2 frontends)
- **CI/CD automatisé** pour tous les projets
- **Tests automatisés** sur chaque PR

## 🤝 Contribution

Voir [CONTRIBUTING.md](./CONTRIBUTING.md) pour les détails complets.

## 📝 Licence

Propriétaire - Broadcast SN+

## 🆘 Support

- **Issues GitHub**: Pour signaler des bugs ou demander des fonctionnalités
- **Documentation**: Consultez les README de chaque projet
- **Questions**: Utilisez le template "Question" dans les Issues

---

**Dernière mise à jour**: Décembre 2024


# 🤝 Guide de Contribution

Merci de votre intérêt pour contribuer à nos projets ! Ce document fournit des directives pour contribuer efficacement.

## 📋 Table des Matières

- [Code de Conduite](#code-de-conduite)
- [Comment Contribuer](#comment-contribuer)
- [Processus de Développement](#processus-de-développement)
- [Standards de Code](#standards-de-code)
- [Tests](#tests)
- [Commit Messages](#commit-messages)
- [Pull Requests](#pull-requests)

## 📜 Code de Conduite

- Soyez respectueux et inclusif
- Acceptez les critiques constructives avec grâce
- Concentrez-vous sur ce qui est le mieux pour la communauté
- Montrez de l'empathie envers les autres membres de la communauté

## 🚀 Comment Contribuer

### Signaler un Bug

1. Vérifiez que le bug n'a pas déjà été signalé dans les [Issues](https://github.com/votre-org/votre-repo/issues)
2. Si ce n'est pas le cas, créez une nouvelle issue en utilisant le template "Bug Report"
3. Fournissez autant de détails que possible pour reproduire le bug

### Proposer une Fonctionnalité

1. Vérifiez que la fonctionnalité n'a pas déjà été proposée
2. Créez une nouvelle issue en utilisant le template "Feature Request"
3. Décrivez clairement le problème que cela résout et la solution proposée

### Contribuer du Code

1. Fork le repository
2. Créez une branche pour votre fonctionnalité (`git checkout -b feature/ma-fonctionnalite`)
3. Committez vos changements (`git commit -m 'Ajout de ma fonctionnalité'`)
4. Push vers la branche (`git push origin feature/ma-fonctionnalite`)
5. Ouvrez une Pull Request

## 🔄 Processus de Développement

### Structure des Branches

- `main` - Branche principale, toujours stable et prête pour la production
- `develop` - Branche de développement, intégration des nouvelles fonctionnalités
- `feature/*` - Nouvelles fonctionnalités
- `bugfix/*` - Corrections de bugs
- `hotfix/*` - Corrections urgentes pour la production
- `release/*` - Préparation des releases

### Workflow Git

```bash
# 1. Mettre à jour votre branche locale
git checkout main
git pull origin main

# 2. Créer une nouvelle branche
git checkout -b feature/ma-fonctionnalite

# 3. Faire vos modifications
# ... éditez les fichiers ...

# 4. Ajouter les fichiers modifiés
git add .

# 5. Committer avec un message descriptif
git commit -m "feat: ajout de la fonctionnalité X"

# 6. Pousser vers GitHub
git push origin feature/ma-fonctionnalite

# 7. Créer une Pull Request sur GitHub
```

## 📝 Standards de Code

### TypeScript/JavaScript

- Utilisez TypeScript pour tous les nouveaux fichiers
- Suivez les conventions ESLint configurées
- Utilisez des noms de variables et fonctions descriptifs
- Commentez le code complexe
- Évitez les fonctions trop longues (> 50 lignes)

### Formatage

- Utilisez Prettier pour le formatage automatique
- Indentation: 2 espaces
- Utilisez des guillemets simples pour les strings
- Ajoutez un point-virgule à la fin des instructions

### Structure des Fichiers

```
src/
├── components/     # Composants réutilisables
├── hooks/         # Hooks React personnalisés
├── lib/           # Utilitaires et helpers
├── services/      # Services API
├── types/         # Définitions TypeScript
└── utils/         # Fonctions utilitaires
```

## 🧪 Tests

### Écrire des Tests

- Écrivez des tests pour toutes les nouvelles fonctionnalités
- Les tests doivent être indépendants et reproductibles
- Utilisez des noms de tests descriptifs
- Couvrez les cas limites et les erreurs

### Exécuter les Tests

```bash
# Backend
cd GrilleTV_Pro_V4/backend
npm test

# Frontend
cd GrilleTV_Pro_V4/frontend
npm test
```

### Coverage

- Viser au moins 70% de couverture de code
- Les nouvelles fonctionnalités doivent avoir une couverture de 80%+

## 💬 Commit Messages

Nous suivons les [Conventional Commits](https://www.conventionalcommits.org/).

### Format

```
<type>(<scope>): <description>

[corps optionnel]

[footer optionnel]
```

### Types

- `feat`: Nouvelle fonctionnalité
- `fix`: Correction de bug
- `docs`: Changements de documentation
- `style`: Formatage, point-virgule manquant, etc.
- `refactor`: Refactorisation du code
- `test`: Ajout ou modification de tests
- `chore`: Tâches de maintenance

### Exemples

```
feat(api): ajout de l'endpoint de création de grille

fix(ui): correction du bug de chargement des programmes

docs(readme): mise à jour de la section installation

refactor(auth): simplification de la logique d'authentification
```

## 🔍 Pull Requests

### Avant de Soumettre

- [ ] Votre code suit les standards du projet
- [ ] Vous avez ajouté des tests pour les nouvelles fonctionnalités
- [ ] Tous les tests passent
- [ ] Vous avez mis à jour la documentation si nécessaire
- [ ] Votre commit message suit les conventions

### Processus de Review

1. Un mainteneur examinera votre PR
2. Des commentaires peuvent être ajoutés pour demander des changements
3. Une fois approuvée, votre PR sera fusionnée

### Titre de PR

Utilisez un titre descriptif qui résume les changements:
- ✅ `feat: ajout de l'export PDF des grilles`
- ❌ `fix bug`
- ❌ `update`

## 📚 Ressources

- [Documentation Git](https://git-scm.com/doc)
- [Conventional Commits](https://www.conventionalcommits.org/)
- [GitHub Flow](https://guides.github.com/introduction/flow/)

## ❓ Questions?

Si vous avez des questions, n'hésitez pas à:
- Ouvrir une issue avec le label `question`
- Contacter les mainteneurs

Merci de contribuer ! 🎉


#!/bin/bash

# Script pour connecter le projet à GitHub
# Usage: ./connect_github.sh <url-du-repository-github>

set -e

echo "🔗 Connexion du projet à GitHub..."
echo ""

# Vérifier si une URL est fournie
if [ -z "$1" ]; then
    echo "❌ Erreur: URL du repository GitHub requise"
    echo ""
    echo "Usage: ./connect_github.sh <url-du-repository>"
    echo ""
    echo "Exemples:"
    echo "  ./connect_github.sh https://github.com/votre-username/votre-repo.git"
    echo "  ./connect_github.sh git@github.com:votre-username/votre-repo.git"
    echo ""
    exit 1
fi

REPO_URL="$1"

# Vérifier si un remote existe déjà
if git remote get-url origin &>/dev/null; then
    CURRENT_URL=$(git remote get-url origin)
    echo "⚠️  Un remote 'origin' existe déjà: $CURRENT_URL"
    read -p "Voulez-vous le remplacer? (o/N): " -n 1 -r
    echo
    if [[ $REPLY =~ ^[Oo]$ ]]; then
        git remote remove origin
        echo "✅ Remote 'origin' supprimé"
    else
        echo "❌ Opération annulée"
        exit 1
    fi
fi

# Ajouter le remote
echo "📡 Ajout du remote GitHub..."
git remote add origin "$REPO_URL"
echo "✅ Remote 'origin' ajouté: $REPO_URL"

# Vérifier la connexion
echo ""
echo "🔍 Vérification de la connexion..."
if git ls-remote --heads origin &>/dev/null; then
    echo "✅ Connexion réussie!"
else
    echo "⚠️  Impossible de se connecter. Vérifiez l'URL et vos permissions."
    exit 1
fi

# Afficher les branches distantes
echo ""
echo "📊 Branches distantes disponibles:"
git ls-remote --heads origin | sed 's/.*refs\/heads\///'

# Demander si on veut pousser
echo ""
read -p "Voulez-vous pousser la branche 'main' vers GitHub? (O/n): " -n 1 -r
echo
if [[ ! $REPLY =~ ^[Nn]$ ]]; then
    echo ""
    echo "🚀 Push de la branche main..."
    git push -u origin main
    echo ""
    echo "✅ Code poussé vers GitHub avec succès!"
    echo ""
    echo "📝 Prochaines étapes:"
    echo "  - Vérifiez votre repository sur GitHub"
    echo "  - Les GitHub Actions devraient s'exécuter automatiquement"
    echo "  - Consultez l'onglet 'Actions' sur GitHub"
else
    echo "ℹ️  Vous pouvez pousser manuellement avec: git push -u origin main"
fi

echo ""
echo "🎉 Configuration terminée!"


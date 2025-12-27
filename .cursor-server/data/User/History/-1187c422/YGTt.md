# 📦 Backup GrilleTV Pro V4

## Informations du Backup

**Date de création** : 27 Décembre 2024, 03:37:12  
**Fichier** : `GrilleTV_Pro_V4_backup_20251227_033712.tar.gz`  
**Taille** : 532 KB (compressé)

## Contenu du Backup

Le backup contient **TOUT** le projet **SAUF** :
- ❌ `node_modules/` (dépendances, réinstallables avec `npm install`)
- ❌ `dist/` (builds de production, régénérables)
- ❌ `.git/` (historique Git, si présent)
- ❌ `*.log` (fichiers de logs)
- ❌ `.env` (fichiers de configuration sensibles)
- ❌ `.DS_Store`, `*.swp`, `*.swo` (fichiers système)
- ❌ `.vscode/`, `.idea/` (configurations IDE)

## Ce qui EST inclus

✅ **Code source complet** :
- Frontend React/TypeScript (`frontend/src/`)
- Backend Express/TypeScript (`backend/src/`)
- Composants mobile/tablette
- Composants régie
- Hooks et utilitaires

✅ **Configuration** :
- `package.json` (frontend + backend)
- `tsconfig.json`
- `vite.config.ts`
- `tailwind.config.js`
- `prisma/schema.prisma`

✅ **Migrations Prisma** :
- Toutes les migrations de base de données

✅ **Scripts** :
- Scripts de démarrage (`start-v3.sh`, `build.sh`)
- Scripts PM2
- Scripts de reset base de données

✅ **Documentation** :
- `README.md` (documentation complète)

✅ **Templates & Données** :
- Fichiers JSON de grilles
- Templates Ramadan

## Restauration

Pour restaurer le backup :

```bash
# 1. Extraire l'archive
tar -xzf GrilleTV_Pro_V4_backup_20251227_033712.tar.gz

# 2. Installer les dépendances
cd GrilleTV_Pro_V4/backend && npm install
cd ../frontend && npm install

# 3. Configurer l'environnement
# Créer les fichiers .env nécessaires (voir README.md)

# 4. Initialiser la base de données
cd backend && npx prisma migrate deploy
```

## Emplacement

Le fichier de backup se trouve dans : `/home/ubuntu/GrilleTV_Pro_V4_backup_20251227_033712.tar.gz`

---

**Note** : Ce backup ne contient PAS les fichiers sensibles (`.env`). Assurez-vous de sauvegarder séparément vos configurations d'environnement.


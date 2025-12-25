# 🔐 Authentification GitHub pour Push

Le remote GitHub est configuré, mais le push nécessite une authentification.

## ✅ Remote Configuré

Votre repository est connecté à:
```
https://github.com/broadcastdkr-gif/broadcast-sn-plus.git
```

## 🔑 Options d'Authentification

### Option 1: Personal Access Token (Recommandé pour HTTPS)

1. **Créer un Token GitHub:**
   - Allez sur: https://github.com/settings/tokens
   - Cliquez sur **"Generate new token"** → **"Generate new token (classic)"**
   - Nommez-le (ex: "broadcast-sn-plus")
   - Sélectionnez les permissions: `repo` (toutes les permissions repo)
   - Cliquez sur **"Generate token"**
   - ⚠️ **COPIEZ LE TOKEN** (vous ne le reverrez plus!)

2. **Utiliser le Token:**
   ```bash
   # Quand Git demande le username: entrez votre nom d'utilisateur GitHub
   # Quand Git demande le password: collez le token (PAS votre mot de passe)
   
   git push -u origin main
   ```

### Option 2: SSH (Plus Sécurisé, Recommandé)

1. **Vérifier si vous avez une clé SSH:**
   ```bash
   ls -al ~/.ssh
   ```

2. **Générer une clé SSH (si nécessaire):**
   ```bash
   ssh-keygen -t ed25519 -C "votre.email@example.com"
   # Appuyez sur Entrée pour accepter l'emplacement par défaut
   ```

3. **Afficher la clé publique:**
   ```bash
   cat ~/.ssh/id_ed25519.pub
   ```

4. **Ajouter la clé à GitHub:**
   - Copiez tout le contenu affiché
   - Allez sur: https://github.com/settings/ssh/new
   - Collez la clé et sauvegardez

5. **Tester la connexion:**
   ```bash
   ssh -T git@github.com
   ```

6. **Changer le remote en SSH:**
   ```bash
   git remote set-url origin git@github.com:broadcastdkr-gif/broadcast-sn-plus.git
   git push -u origin main
   ```

### Option 3: Utiliser Cursor/GitHub Desktop

Si vous utilisez Cursor avec GitHub connecté:
- Vous pouvez utiliser l'interface graphique pour pousser
- Ou utiliser les commandes Git intégrées dans Cursor

### Option 4: GitHub CLI (gh)

Si vous avez GitHub CLI installé:
```bash
# S'authentifier
gh auth login

# Pousser
git push -u origin main
```

## 🚀 Après l'Authentification

Une fois authentifié, poussez votre code:

```bash
git push -u origin main
```

## ✅ Vérification

Après le push réussi:
1. Allez sur: https://github.com/broadcastdkr-gif/broadcast-sn-plus
2. Vous devriez voir tous vos fichiers
3. Allez dans l'onglet **"Actions"** pour voir les workflows s'exécuter

## 🆘 Problèmes Courants

### "Permission denied"
- Vérifiez que vous avez les droits sur le repository
- Vérifiez que le token/SSH est correctement configuré

### "Repository not found"
- Vérifiez que le repository existe sur GitHub
- Vérifiez que vous avez accès au repository

### "Authentication failed"
- Pour HTTPS: Utilisez un Personal Access Token, pas votre mot de passe
- Pour SSH: Vérifiez que la clé est ajoutée à GitHub

---

**Astuce:** SSH est généralement plus simple une fois configuré car vous n'avez pas besoin de saisir de token à chaque fois.


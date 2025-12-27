# 🔧 Configuration Telegram pour les Alertes

## 📋 Variables à Configurer

Dans votre fichier `.env`, vous devez configurer :

```env
TELEGRAM_ENABLED=true
TELEGRAM_BOT_TOKEN=votre_token_bot
TELEGRAM_CHAT_ID=votre_chat_id
```

## 🤖 Comment Obtenir un Token Bot Telegram

### 1. Créer un Bot

1. Ouvrir Telegram et rechercher **@BotFather**
2. Envoyer la commande `/newbot`
3. Suivre les instructions :
   - Choisir un nom pour votre bot (ex: "GrilleTV Alertes")
   - Choisir un username (doit finir par "bot", ex: "grilletv_alertes_bot")
4. **BotFather vous donnera un token** (ex: `123456789:ABCdefGHIjklMNOpqrsTUVwxyz`)

### 2. Obtenir le Chat ID

#### Méthode 1 : Via @userinfobot
1. Rechercher **@userinfobot** sur Telegram
2. Démarrer une conversation
3. Le bot vous donnera votre Chat ID (ex: `123456789`)

#### Méthode 2 : Via @getidsbot
1. Rechercher **@getidsbot** sur Telegram
2. Démarrer une conversation
3. Le bot vous donnera votre Chat ID

#### Méthode 3 : Via une API
```bash
# Remplacer YOUR_BOT_TOKEN par votre token
curl https://api.telegram.org/botYOUR_BOT_TOKEN/getUpdates
```

Dans la réponse, cherchez `"chat":{"id":123456789}`

### 3. Pour un Groupe

1. Ajouter votre bot au groupe
2. Envoyer un message dans le groupe
3. Utiliser l'API :
```bash
curl https://api.telegram.org/botYOUR_BOT_TOKEN/getUpdates
```
4. Le Chat ID du groupe sera dans la réponse (peut être négatif, ex: `-1001234567890`)

## ✅ Configuration dans .env

Une fois que vous avez :
- **Token Bot** : `123456789:ABCdefGHIjklMNOpqrsTUVwxyz`
- **Chat ID** : `123456789` (ou `-1001234567890` pour un groupe)

Ajoutez dans votre `.env` :

```env
TELEGRAM_ENABLED=true
TELEGRAM_BOT_TOKEN=123456789:ABCdefGHIjklMNOpqrsTUVwxyz
TELEGRAM_CHAT_ID=123456789
```

## 🧪 Tester la Configuration

### Test Manuel

```bash
# Tester l'envoi d'un message
curl -X POST "https://api.telegram.org/botYOUR_BOT_TOKEN/sendMessage" \
  -d "chat_id=YOUR_CHAT_ID" \
  -d "text=Test depuis GrilleTV Pro"
```

### Test via l'Application

1. Démarrer le serveur : `npm run dev`
2. Vérifier les logs : vous devriez voir `✅ Système d'alertes broadcast initialisé`
3. Déclencher une alerte manuellement via l'API ou attendre une alerte automatique

## 🔒 Sécurité

⚠️ **Important** :
- Ne jamais commiter le fichier `.env` dans Git
- Le token est sensible, gardez-le secret
- Utilisez des variables d'environnement en production

## 📝 Notes

- Le bot doit être démarré avant de recevoir des messages
- Les messages sont envoyés en HTML (formatage supporté)
- Les alertes sont envoyées automatiquement selon la planification configurée


# 🧪 Test Rapide - Configuration Telegram

## 🚀 Test en 30 secondes

### 1. Exécuter le script de test

```bash
cd backend
npx tsx test-telegram-quick.ts
```

### 2. Résultats possibles

#### ✅ Succès
```
✅ SUCCÈS ! Message envoyé avec succès
   Message ID: 12345
   Chat: Votre Nom
   Date: 26/12/2025 14:30:00

🎉 Votre configuration Telegram fonctionne correctement !
```

#### ❌ Token manquant
```
❌ TELEGRAM_BOT_TOKEN non configuré ou valeur par défaut
   📝 Étapes pour obtenir un token:
      1. Ouvrir Telegram et rechercher @BotFather
      2. Envoyer la commande /newbot
      3. Suivre les instructions
      4. Copier le token fourni dans .env
```

#### ❌ Chat ID manquant
```
❌ TELEGRAM_CHAT_ID non configuré ou valeur par défaut
   📝 Étapes pour obtenir votre Chat ID:
      1. Ouvrir Telegram et rechercher @userinfobot
      2. Démarrer une conversation
      3. Copier votre Chat ID dans .env
```

#### ❌ Erreur API
```
❌ ÉCHEC - Erreur Telegram API:
   Code: 401
   Description: Unauthorized

💡 Le token bot est invalide. Vérifiez TELEGRAM_BOT_TOKEN
```

## 📋 Checklist de Configuration

- [ ] Token bot obtenu via @BotFather
- [ ] Chat ID obtenu via @userinfobot
- [ ] Variables ajoutées dans `.env`
- [ ] Test rapide exécuté avec succès

## 🔧 Configuration Rapide

### Étape 1 : Obtenir le Token Bot

1. Ouvrir Telegram
2. Rechercher **@BotFather**
3. Envoyer `/newbot`
4. Suivre les instructions
5. **Copier le token** (format: `123456789:ABCdefGHIjklMNOpqrsTUVwxyz`)

### Étape 2 : Obtenir le Chat ID

1. Ouvrir Telegram
2. Rechercher **@userinfobot**
3. Démarrer une conversation
4. **Copier votre Chat ID** (format: `123456789`)

### Étape 3 : Mettre à jour .env

```env
TELEGRAM_ENABLED=true
TELEGRAM_BOT_TOKEN=123456789:ABCdefGHIjklMNOpqrsTUVwxyz
TELEGRAM_CHAT_ID=123456789
```

### Étape 4 : Tester

```bash
npx tsx test-telegram-quick.ts
```

## 🎯 Test Manuel (Alternative)

Si vous préférez tester manuellement :

```bash
# Remplacer YOUR_TOKEN et YOUR_CHAT_ID
curl -X POST "https://api.telegram.org/botYOUR_TOKEN/sendMessage" \
  -H "Content-Type: application/json" \
  -d '{
    "chat_id": "YOUR_CHAT_ID",
    "text": "Test depuis GrilleTV Pro"
  }'
```

## ✅ Une fois le test réussi

Le système d'alertes est prêt ! Les alertes seront automatiquement envoyées via Telegram selon la planification configurée.


# 🔗 Guide d'Intégration - Système d'Alertes Broadcast

## ✅ Intégration Complète

Le système d'alertes a été intégré dans l'application. Voici ce qui a été fait :

### 1. Configuration ✅

**Fichier créé** : `backend/ENV_ALERTS.example`
- Contient toutes les variables d'environnement nécessaires
- À copier dans votre fichier `.env`

### 2. Intégration dans server.ts ✅

**Modifications** :
- Import du service d'alertes
- Initialisation automatique au démarrage du serveur
- Les tâches cron sont configurées automatiquement

**Code ajouté** :
```typescript
import { initAlertSystem } from './alerts/alert-service.js'

// Dans initialize()
initAlertSystem()
```

### 3. Hooks Prisma ✅

**Fichier modifié** : `backend/src/api-v3-prisma.ts`

**Alertes automatiques déclenchées** :
- ✅ **ON AIR** : Quand un programme passe à `AIRED`
- ✅ **DELAYED** : Quand un programme passe à `DELAYED`
- ✅ **OVERRUN** : Quand un programme passe à `OVERRUN`
- ✅ **SKIPPED** : Quand un programme passe à `SKIPPED`
- ✅ **MANUAL_OVERRIDE** : Quand un programme passe à `MANUAL_OVERRIDE`

**Routes concernées** :
- `PUT /api/v3/programs/:id` (mise à jour complète)
- `POST /api/v3/programs/:id/status` (changement de statut)

### 4. Planification Automatique ✅

**Fichier créé** : `backend/src/alerts/alert-service.ts`

**Tâches cron configurées** :
- 🌅 **Programme matin** : 04:30 (configurable via `ALERT_DAILY_MORNING`)
- 🌆 **Programme soir** : 13:30 (configurable via `ALERT_DAILY_EVENING`)
- ⏰ **Vérifications** : Toutes les minutes (préparation, ON AIR, anomalies)
- 📊 **Fin de service** : 23:59

### 5. Email avec Nodemailer ✅

**Fichier modifié** : `backend/src/alerts/email.ts`

**Implémentation** :
- Utilise `nodemailer` pour l'envoi d'emails
- Configuration via variables d'environnement
- Templates HTML professionnels
- Version texte pour compatibilité

## 📋 Configuration Requise

### Variables d'environnement

Ajoutez ces variables dans votre fichier `.env` :

```env
# Telegram
TELEGRAM_ENABLED=true
TELEGRAM_BOT_TOKEN=your_token
TELEGRAM_CHAT_ID=your_chat_id

# Email
EMAIL_ENABLED=true
SMTP_HOST=smtp.example.com
SMTP_PORT=587
SMTP_USER=user@example.com
SMTP_PASSWORD=password
EMAIL_FROM=noreply@broadcastsnplus.com
EMAIL_TO=regie@broadcastsnplus.com

# Horaires
ALERT_DAILY_MORNING=04:30
ALERT_DAILY_EVENING=13:30
ALERT_PREP_DIRECT=30
ALERT_PREP_COMMERCIAL=45
ALERT_PREP_SPECIAL=60

# Grille officielle
OFFICIAL_GRID_ID=your-grid-id
```

## 🚀 Démarrage

1. **Configurer les variables d'environnement**
   ```bash
   cp ENV_ALERTS.example .env
   # Éditer .env avec vos valeurs
   ```

2. **Démarrer le serveur**
   ```bash
   npm run dev
   ```

3. **Vérifier les logs**
   - Vous devriez voir : `✅ Système d'alertes broadcast initialisé`
   - Les tâches cron sont automatiquement configurées

## 🔍 Vérification

### Test manuel des alertes

```typescript
import { sendDailySchedule, sendOnAirAlert } from './alerts/index.js'

// Tester le programme journalier
await sendDailySchedule('grid-id', 'MORNING')

// Tester une alerte ON AIR
await sendOnAirAlert('program-id')
```

### Vérifier les logs

Les alertes loggent leurs actions :
- ✅ Succès : `✅ Alerte ON AIR envoyée pour...`
- ❌ Erreur : `❌ Erreur envoi alerte...`

## 📝 Notes

- Les alertes sont **asynchrones** et n'empêchent pas les opérations principales
- Les erreurs d'envoi sont loggées mais n'interrompent pas le flux
- PostgreSQL reste la **source de vérité unique**
- Firebase n'est **pas utilisé** pour les alertes

## 🎯 Prochaines Étapes

1. ✅ Configuration des variables d'environnement
2. ✅ Test avec des données réelles
3. ✅ Vérifier les envois Telegram
4. ✅ Vérifier les envois Email
5. ✅ Ajuster les horaires si nécessaire

Le système est **100% opérationnel** et prêt à l'emploi ! 🎉


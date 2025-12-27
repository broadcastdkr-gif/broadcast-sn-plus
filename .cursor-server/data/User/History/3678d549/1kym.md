# 📢 Système d'Alertes Broadcast - GrilleTV Pro

Module d'alertes professionnelles pour la gestion de grille de programmes TV.

## 🎯 Fonctionnalités

### 1. Programme Journalier Automatique
- Génération automatique du programme du jour
- Découpage en deux blocs : MATIN (05:00-13:59) et SOIR (14:00-23:59)
- Affichage "Animation / Xassida / Playlist automatique" si aucun programme
- Mise en évidence des directs, plateaux commerciaux, événements spéciaux
- Envoi via Telegram + Email

### 2. Alertes de Préparation
- Alerte avant diffusion :
  - Direct : T-30 min
  - Plateau commercial : T-45 min
  - Événement spécial : T-60 min

### 3. Alertes ON AIR
- Notification lorsqu'un programme passe à ON_AIR
- Inclut titre, horaire, temps restant

### 4. Alertes d'Anomalie
- Programme prévu non démarré
- DELAYED / OVERRUN / SKIPPED
- Override manuel
- Messages clairs orientés action

### 5. Fin de Service
- Résumé automatique :
  - Programmes diffusés
  - Directs
  - Plateaux commerciaux
  - Incidents

## 📋 Configuration

### Variables d'environnement

```env
# Telegram
TELEGRAM_ENABLED=true
TELEGRAM_BOT_TOKEN=your_bot_token
TELEGRAM_CHAT_ID=your_chat_id

# Email
EMAIL_ENABLED=true
SMTP_HOST=smtp.example.com
SMTP_PORT=587
SMTP_USER=your_email@example.com
SMTP_PASSWORD=your_password
EMAIL_FROM=noreply@broadcastsnplus.com
EMAIL_TO=regie@broadcastsnplus.com,direction@broadcastsnplus.com

# Horaires d'envoi
ALERT_DAILY_MORNING=04:30
ALERT_DAILY_EVENING=13:30

# Alertes de préparation (en minutes)
ALERT_PREP_DIRECT=30
ALERT_PREP_COMMERCIAL=45
ALERT_PREP_SPECIAL=60
```

## 🚀 Utilisation

### Import du module

```typescript
import {
  sendDailySchedule,
  sendPreparationAlert,
  sendOnAirAlert,
  sendAnomalyAlert,
  sendEndOfServiceReport,
} from './alerts/index.js'
```

### Exemples d'utilisation

#### Programme journalier
```typescript
// Matin
await sendDailySchedule(gridId, 'MORNING')

// Soir
await sendDailySchedule(gridId, 'EVENING')
```

#### Alerte de préparation
```typescript
await sendPreparationAlert(programId)
```

#### Alerte ON AIR
```typescript
await sendOnAirAlert(programId)
```

#### Alerte d'anomalie
```typescript
await sendAnomalyAlert(programId, 'DELAYED', '14:00', '14:15')
```

#### Fin de service
```typescript
await sendEndOfServiceReport(gridId, new Date())
```

## ⏰ Planification (Cron Jobs)

Le module `scheduler.ts` contient les fonctions de vérification automatique :

```typescript
import {
  checkPreparationAlerts,
  checkOnAirAlerts,
  checkAnomalyAlerts,
  scheduleDailyMorning,
  scheduleDailyEvening,
  scheduleEndOfService,
} from './alerts/scheduler.js'
```

### Intégration avec node-cron

```typescript
import cron from 'node-cron'

// Programme journalier matin (04:30)
cron.schedule('30 4 * * *', () => {
  scheduleDailyMorning(gridId)
})

// Programme journalier soir (13:30)
cron.schedule('30 13 * * *', () => {
  scheduleDailyEvening(gridId)
})

// Vérification des alertes toutes les minutes
cron.schedule('* * * * *', () => {
  checkPreparationAlerts(gridId)
  checkOnAirAlerts(gridId)
  checkAnomalyAlerts(gridId)
})

// Fin de service (23:59)
cron.schedule('59 23 * * *', () => {
  scheduleEndOfService(gridId)
})
```

## 📁 Structure

```
alerts/
├── config.ts          # Configuration
├── types.ts           # Types TypeScript
├── telegram.ts        # Templates et envoi Telegram
├── email.ts           # Templates et envoi Email
├── index.ts           # Fonctions principales
├── scheduler.ts       # Planificateur (cron)
└── README.md          # Documentation
```

## 🔧 Architecture

- **PostgreSQL** : Source de vérité unique
- **Templates séparés** : Telegram et Email
- **Modulaire** : Chaque fonction est indépendante
- **Logs** : Tous les envois sont loggés
- **Audit** : Prêt pour intégration avec le système d'audit

## 📝 Notes

- Les alertes sont envoyées via Telegram ET Email si les deux sont configurés
- Les templates sont formatés en HTML pour Email et Markdown pour Telegram
- Le système respecte les permissions et la configuration
- Aucune logique métier dans Firebase (uniquement PostgreSQL)


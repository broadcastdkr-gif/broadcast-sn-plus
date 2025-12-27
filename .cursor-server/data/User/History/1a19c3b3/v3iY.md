# 🎯 GrilleTV Pro V5 - Vision Architecturale

**Architecte Logiciel Senior - Systèmes Broadcast TV**  
**Date : Décembre 2024**  
**Version : 5.0 (Vision)**

---

## 📋 Table des Matières

1. [Vue d'Ensemble](#vue-densemble)
2. [Architecture V5](#architecture-v5)
3. [Features Prioritaires](#features-prioritaires)
4. [Système d'Alertes Intelligentes](#système-dalertes-intelligentes)
5. [Gestion Ramadan Avancée](#gestion-ramadan-avancée)
6. [Workflow Éditorial](#workflow-éditorial)
7. [Vue Opérateur Playlist](#vue-opérateur-playlist)
8. [API Backend V5](#api-backend-v5)
9. [Composants Frontend V5](#composants-frontend-v5)
10. [Migration V4 → V5](#migration-v4--v5)

---

## 🎯 Vue d'Ensemble

### Objectifs V5

**GrilleTV Pro V5** vise à transformer l'application en une **plateforme professionnelle de gestion de grilles TV** adaptée aux besoins spécifiques d'une chaîne religieuse musulmane, avec :

- ✅ **Alertes intelligentes** contextuelles et non-bloquantes
- ✅ **Gestion Ramadan avancée** avec spécificités religieuses (Sufi, Mouride, Touba, Massalikul Jinaan)
- ✅ **Workflow éditorial** de validation multi-niveaux
- ✅ **Vue opérateur playlist** simplifiée pour régie
- ✅ **Lisibilité broadcast** optimale (2-3 mètres, stress, direct)
- ✅ **Compatibilité totale** avec V4 (pas de breaking changes)

### Principes Architecturaux

1. **PostgreSQL = Source de Vérité Absolue**
   - Toutes les décisions métier dans PostgreSQL
   - Firebase = miroir temps réel uniquement
   - Aucune logique métier dans Firebase

2. **Non-Bloquant**
   - Alertes asynchrones (queue)
   - Firebase optionnel (graceful degradation)
   - Timeouts sur toutes les opérations externes

3. **Évolutivité**
   - Architecture modulaire
   - Plugins pour alertes
   - Extensible sans casser l'existant

4. **Lisibilité Broadcast**
   - Police ≥ 16px en mode Régie
   - Contraste WCAG AAA
   - Animations minimales
   - Feedback visuel immédiat

---

## 🏗️ Architecture V5

### Schéma Logique

```
┌─────────────────────────────────────────────────────────────┐
│                    FRONTEND (React + TS)                     │
├─────────────────────────────────────────────────────────────┤
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐     │
│  │ Vue EPG      │  │ Mode Régie   │  │ Vue Opérateur│     │
│  │ Semaine/Jour │  │ ON AIR       │  │ Playlist     │     │
│  └──────────────┘  └──────────────┘  └──────────────┘     │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐     │
│  │ Workflow     │  │ Templates    │  │ Alertes UI   │     │
│  │ Éditorial    │  │ Ramadan      │  │ (Toast)      │     │
│  └──────────────┘  └──────────────┘  └──────────────┘     │
└─────────────────────────────────────────────────────────────┘
                            ↕ HTTP/REST
┌─────────────────────────────────────────────────────────────┐
│              BACKEND (Express + Prisma + TS)                 │
├─────────────────────────────────────────────────────────────┤
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐     │
│  │ API V5       │  │ Alertes      │  │ Workflow     │     │
│  │ REST         │  │ Engine       │  │ Engine       │     │
│  └──────────────┘  └──────────────┘  └──────────────┘     │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐     │
│  │ Ramadan      │  │ Validation   │  │ Audit        │     │
│  │ Manager      │  │ Rules        │  │ Trail        │     │
│  └──────────────┘  └──────────────┘  └──────────────┘     │
└─────────────────────────────────────────────────────────────┘
                            ↕ Prisma ORM
┌─────────────────────────────────────────────────────────────┐
│              POSTGRESQL (Source de Vérité)                   │
├─────────────────────────────────────────────────────────────┤
│  • Grids, Programs, Users                                   │
│  • Workflow States, Approvals                               │
│  • Alert Rules, Alert History                               │
│  • Ramadan Templates, Religious Flags                      │
│  • Audit Logs (immutable)                                  │
└─────────────────────────────────────────────────────────────┘
                            ↕ Sync (optionnel)
┌─────────────────────────────────────────────────────────────┐
│              FIREBASE (Miroir Temps Réel)                    │
├─────────────────────────────────────────────────────────────┤
│  • Firestore (sync read-only)                              │
│  • Auth (optionnel)                                        │
│  • Presence (qui est connecté)                             │
│  ❌ AUCUNE logique métier                                   │
└─────────────────────────────────────────────────────────────┘
                            ↕ Async Queue
┌─────────────────────────────────────────────────────────────┐
│              SERVICES EXTERNES                                │
├─────────────────────────────────────────────────────────────┤
│  • Telegram Bot API                                        │
│  • SMTP (Email)                                            │
│  • (Future: SMS, Push Notifications)                       │
└─────────────────────────────────────────────────────────────┘
```

### Modules Backend V5

```
backend/src/
├── api-v5-prisma.ts          # Routes API V5
├── alerts/
│   ├── engine.ts              # Moteur d'alertes intelligent
│   ├── rules.ts               # Règles d'alertes contextuelles
│   ├── queue.ts               # Queue asynchrone (Bull/BullMQ)
│   ├── telegram.ts            # Adapter Telegram
│   └── email.ts                # Adapter Email
├── workflow/
│   ├── engine.ts              # Moteur de workflow
│   ├── states.ts               # États de validation
│   ├── approvals.ts            # Système d'approbation
│   └── notifications.ts        # Notifications workflow
├── ramadan/
│   ├── manager.ts              # Gestionnaire Ramadan
│   ├── templates.ts            # Templates par communauté
│   ├── flags.ts                # Flags religieux avancés
│   └── calendar.ts             # Calendrier lunaire
├── validation/
│   ├── rules.ts                # Règles de validation
│   ├── conflicts.ts            # Détection de conflits
│   └── compliance.ts           # Conformité religieuse
└── operators/
    ├── playlist.ts             # API playlist simplifiée
    └── shortcuts.ts            # Raccourcis opérateur
```

### Modules Frontend V5

```
frontend/src/
├── components/
│   ├── epg/                    # Composants EPG
│   │   ├── WeekViewV5.tsx
│   │   ├── DayViewV5.tsx
│   │   └── ProgramCardV5.tsx
│   ├── regie/                  # Mode Régie
│   │   ├── RegieViewV5.tsx
│   │   ├── OnAirDisplay.tsx
│   │   └── TimelineV5.tsx
│   ├── operator/               # Vue Opérateur
│   │   ├── PlaylistView.tsx
│   │   ├── QuickActions.tsx
│   │   └── StatusPanel.tsx
│   ├── workflow/                # Workflow Éditorial
│   │   ├── ApprovalFlow.tsx
│   │   ├── ValidationPanel.tsx
│   │   └── HistoryView.tsx
│   └── ramadan/                # Gestion Ramadan
│       ├── TemplateSelectorV5.tsx
│       ├── CommunitySelector.tsx
│       └── FlagsEditor.tsx
├── hooks/
│   ├── useAlerts.ts            # Hook alertes
│   ├── useWorkflow.ts          # Hook workflow
│   └── usePlaylist.ts          # Hook playlist
└── stores/
    ├── alertStore.ts            # Store alertes
    ├── workflowStore.ts         # Store workflow
    └── operatorStore.ts         # Store opérateur
```

---

## 🚀 Features Prioritaires

### 🔴 PRIORITÉ HAUTE

#### 1. Système d'Alertes Intelligentes
- **Règles contextuelles** : Alertes basées sur le contexte (heure, type programme, statut)
- **Queue asynchrone** : Bull/BullMQ pour éviter les blocages
- **Retry automatique** : En cas d'échec d'envoi
- **Throttling intelligent** : Éviter le spam
- **Templates personnalisables** : Par type d'alerte et canal

#### 2. Workflow Éditorial de Validation
- **États de validation** : DRAFT → PENDING → APPROVED → PUBLISHED
- **Approbations multi-niveaux** : PROGRAMMER → PRODUCTION → DIRECTION
- **Commentaires** : Feedback sur chaque étape
- **Historique** : Traçabilité complète
- **Notifications** : Alertes lors des changements d'état

#### 3. Gestion Ramadan Avancée
- **Communautés religieuses** : Sufi, Mouride, Touba, Massalikul Jinaan
- **Templates par communauté** : Programmes spécifiques à chaque communauté
- **Calendrier lunaire** : Calcul automatique des dates Ramadan
- **Flags religieux** : `isSufi`, `isMouride`, `isTouba`, `isMassalikulJinaan`
- **Programmes spéciaux** : Magal, Gamou, Ziar, etc.

#### 4. Vue Opérateur Playlist
- **Interface simplifiée** : Focus sur l'essentiel
- **Actions rapides** : Play, Pause, Next, Skip
- **Statut visuel** : ON AIR, NEXT, STANDBY
- **Raccourcis clavier** : Navigation rapide
- **Mode plein écran** : Optimisé pour régie

### 🟡 PRIORITÉ MOYENNE

#### 5. Amélioration Lisibilité Broadcast
- **Police agrandie** : ≥ 18px en mode Régie
- **Contraste AAA** : WCAG AAA pour lisibilité maximale
- **Animations réduites** : Pas de distractions
- **Feedback immédiat** : Changements visuels instantanés
- **Mode haute visibilité** : Option pour régie distante

#### 6. Détection de Conflits Avancée
- **Conflits horaires** : Détection automatique
- **Conflits ressources** : Studio, équipe, matériel
- **Suggestions** : Propositions de résolution
- **Alertes préventives** : Avant publication

#### 7. Export Avancé
- **PDF multi-formats** : Régie, Direction, Commercial
- **Excel avec macros** : Calculs automatiques
- **iCal/ICS** : Compatible calendriers
- **API REST** : Export programmatique

#### 8. Statistiques Avancées
- **Tableaux de bord** : Par rôle (ADMIN, PRODUCTION, DIRECTION)
- **Métriques temps réel** : Conformité, écarts, incidents
- **Rapports automatisés** : Quotidiens, hebdomadaires, mensuels
- **Graphiques** : Visualisation des données

---

## 🔔 Système d'Alertes Intelligentes

### Architecture

```
┌─────────────────────────────────────────────────────────┐
│              ALERT ENGINE (Backend)                     │
├─────────────────────────────────────────────────────────┤
│  1. Event Trigger (Program Status Change)               │
│     ↓                                                    │
│  2. Rule Engine (Évaluation des règles)                │
│     ↓                                                    │
│  3. Message Builder (Génération du message)            │
│     ↓                                                    │
│  4. Queue Manager (Ajout à la queue)                   │
│     ↓                                                    │
│  5. Channel Adapters (Telegram, Email, etc.)           │
│     ↓                                                    │
│  6. Retry Logic (En cas d'échec)                       │
│     ↓                                                    │
│  7. Audit Log (Enregistrement)                         │
└─────────────────────────────────────────────────────────┘
```

### Types d'Alertes

#### 1. Alertes Temporelles
- **Programme Journalier** : Matin (04:30) / Soir (13:30)
- **Préparation** : T-60, T-45, T-30, T-15, T-5 minutes
- **ON AIR** : Début de diffusion
- **Fin de Service** : Résumé quotidien (23:00)

#### 2. Alertes Contextuelles
- **Anomalie** : Programme non démarré, DELAYED, OVERRUN, SKIPPED
- **Conflit** : Détection de conflit horaire
- **Validation** : Changement d'état workflow
- **Ramadan** : Programmes critiques (Iftar, Tarawih, Suhur)

#### 3. Alertes Métier
- **Commercial** : Rappel plateaux commerciaux
- **Direct** : Préparation directs
- **Événement** : Événements spéciaux
- **Religieux** : Programmes communautaires

### Règles d'Alertes (Exemple)

```typescript
// backend/src/alerts/rules.ts

interface AlertRule {
  id: string
  name: string
  trigger: AlertTrigger
  conditions: AlertCondition[]
  channels: AlertChannel[]
  template: string
  enabled: boolean
  priority: 'low' | 'medium' | 'high' | 'critical'
  throttle?: {
    maxPerHour: number
    maxPerDay: number
  }
}

// Exemple : Alerte Iftar Ramadan
const iftarAlertRule: AlertRule = {
  id: 'ramadan-iftar-t-30',
  name: 'Iftar Ramadan - T-30 minutes',
  trigger: {
    type: 'temporal',
    programType: 'RAMADAN',
    flags: { isCritical: true, isRamadan: true },
    timeBefore: 30 // minutes
  },
  conditions: [
    { field: 'program.title', operator: 'contains', value: 'IFTAR' },
    { field: 'program.opStatus', operator: 'equals', value: 'READY' }
  ],
  channels: ['telegram', 'email'],
  template: 'ramadan-iftar-preparation',
  enabled: true,
  priority: 'critical',
  throttle: {
    maxPerHour: 2,
    maxPerDay: 10
  }
}
```

### Templates d'Alertes

#### Telegram - Préparation Iftar

```
🕌 ALERTE RAMADAN - IFTAR EN DIRECT

📺 Programme : {program.title}
🕐 Horaire : {program.startTime} - {program.endTime}
⏰ Début dans : {timeRemaining} minutes

🔴 PROGRAMME CRITIQUE
🌙 Template : {templateName}
👥 Communauté : {community}

✅ Vérifications :
   • Studio prêt
   • Équipe en place
   • Matériel vérifié
   • Diffusion testée

📋 Actions :
   • Confirmer ON AIR
   • Vérifier connexion
   • Préparer fallback

#Ramadan #Iftar #Direct
```

#### Email - Programme Journalier Soir

```html
<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8">
  <style>
    body { font-family: Arial, sans-serif; }
    .header { background: #f59e0b; color: white; padding: 20px; }
    .program { border-left: 4px solid #ef4444; padding: 10px; margin: 10px 0; }
    .critical { background: #fee2e2; }
    .live { background: #dc2626; color: white; font-weight: bold; }
  </style>
</head>
<body>
  <div class="header">
    <h1>📺 GRILLE RAMADAN – SOIR</h1>
    <p>Date : {date} | Heure : {currentTime}</p>
  </div>

  <h2>Programmes du Soir (14:00 - 00:00)</h2>

  {#each programs as program}
    <div class="program {program.isCritical ? 'critical' : ''}">
      <h3>
        {#if program.isLive}🔴 LIVE{/if}
        {program.title}
      </h3>
      <p>🕐 {program.startTime} - {program.endTime} ({program.duration} min)</p>
      <p>📂 {program.category} | {program.type}</p>
      {#if program.isRamadan}
        <p>🌙 Ramadan | {program.community}</p>
      {/if}
    </div>
  {/each}

  <hr>
  <p><small>GrilleTV Pro V5 | Broadcast SN+</small></p>
</body>
</html>
```

---

## 🌙 Gestion Ramadan Avancée

### Communautés Religieuses

```typescript
// backend/src/ramadan/flags.ts

enum ReligiousCommunity {
  SUFI = 'SUFI',
  MOURIDE = 'MOURIDE',
  TOUBA = 'TOUBA',
  MASSALIKUL_JINAAN = 'MASSALIKUL_JINAAN',
  GENERIC = 'GENERIC' // Générique (toutes communautés)
}

interface RamadanFlags {
  isRamadan: boolean
  isCritical: boolean // Iftar, Tarawih, Suhur
  isEvent: boolean // Plateaux, directs
  isCommercial: boolean
  community?: ReligiousCommunity
  isMagal?: boolean // Événement Mouride
  isGamou?: boolean // Événement Touba
  isZiar?: boolean // Visite pieuse
  isKhadim?: boolean // Service religieux
  fallbackContent?: string
}

// Exemple de programme Mouride
const magalProgram: RamadanProgram = {
  title: 'MAGAL TOUBA - CÉLÉBRATION',
  category: 'Religieux',
  type: 'LIVE',
  startTime: '10:00',
  endTime: '12:00',
  flags: {
    isRamadan: true,
    isCritical: true,
    isEvent: true,
    community: ReligiousCommunity.MOURIDE,
    isMagal: true
  }
}
```

### Templates par Communauté

```typescript
// backend/src/ramadan/templates.ts

const ramadanTemplates = {
  SUFI: {
    name: 'Template Ramadan Sufi',
    programs: [
      { title: 'DHIKR COLLECTIF', time: '05:00', flags: { isCritical: true } },
      { title: 'TAFSIR SUFI', time: '06:00' },
      { title: 'SAMA (MUSIQUE SPIRITUELLE)', time: '20:00' }
    ]
  },
  MOURIDE: {
    name: 'Template Ramadan Mouride',
    programs: [
      { title: 'KHASSAID (LOUANGES)', time: '05:00', flags: { isCritical: true } },
      { title: 'SERIGNE TOUBA', time: '18:00' },
      { title: 'MAGAL TOUBA', time: '20:00', flags: { isMagal: true } }
    ]
  },
  TOUBA: {
    name: 'Template Ramadan Touba',
    programs: [
      { title: 'GAMOU TOUBA', time: '10:00', flags: { isGamou: true, isCritical: true } },
      { title: 'KHADIM TOUBA', time: '14:00' },
      { title: 'TARAWIH TOUBA', time: '20:30', flags: { isCritical: true } }
    ]
  },
  MASSALIKUL_JINAAN: {
    name: 'Template Ramadan Massalikul Jinaan',
    programs: [
      { title: 'ZIAR MASSALIKUL JINAAN', time: '08:00', flags: { isZiar: true } },
      { title: 'ENSEIGNEMENT MASSALIKUL', time: '15:00' },
      { title: 'DHIKR MASSALIKUL', time: '21:00' }
    ]
  }
}
```

### Calendrier Lunaire

```typescript
// backend/src/ramadan/calendar.ts

interface LunarCalendar {
  calculateRamadanDates(year: number): {
    start: Date
    end: Date
    nights: number
  }
  
  getCurrentNight(): number
  
  isRamadan(): boolean
  
  getCommunityEvents(community: ReligiousCommunity): Event[]
}

// Exemple d'utilisation
const calendar = new LunarCalendar()
const ramadan2025 = calendar.calculateRamadanDates(2025)
// { start: Date('2025-02-28'), end: Date('2025-03-30'), nights: 30 }
```

---

## 📝 Workflow Éditorial

### États de Validation

```
DRAFT → PENDING_REVIEW → APPROVED → PUBLISHED
         ↓                ↓
      REJECTED        PENDING_APPROVAL
```

### Schéma Prisma

```prisma
model WorkflowState {
  id          String   @id @default(cuid())
  gridId      String
  state       WorkflowStateType
  requestedBy String
  reviewedBy  String?
  approvedBy  String?
  comments    String?
  createdAt   DateTime @default(now())
  updatedAt   DateTime @updatedAt
  
  grid        Grid     @relation(fields: [gridId], references: [id])
  requester   User     @relation("WorkflowRequester", fields: [requestedBy], references: [id])
  reviewer    User?    @relation("WorkflowReviewer", fields: [reviewedBy], references: [id])
  approver    User?    @relation("WorkflowApprover", fields: [approvedBy], references: [id])
  
  @@map("workflow_states")
}

enum WorkflowStateType {
  DRAFT
  PENDING_REVIEW
  PENDING_APPROVAL
  APPROVED
  REJECTED
  PUBLISHED
}

model WorkflowComment {
  id          String   @id @default(cuid())
  workflowId  String
  userId      String
  comment     String
  createdAt   DateTime @default(now())
  
  workflow    WorkflowState @relation(fields: [workflowId], references: [id])
  user        User          @relation(fields: [userId], references: [id])
  
  @@map("workflow_comments")
}
```

### Rôles et Permissions

```typescript
// Rôles workflow
const WORKFLOW_ROLES = {
  PROGRAMMER: {
    canCreate: true,
    canEdit: true,
    canSubmit: true, // Soumettre pour review
    canApprove: false,
    canPublish: false
  },
  PRODUCTION: {
    canCreate: true,
    canEdit: true,
    canSubmit: true,
    canApprove: true, // Approuver pour publication
    canPublish: false
  },
  DIRECTION: {
    canCreate: true,
    canEdit: true,
    canSubmit: true,
    canApprove: true,
    canPublish: true // Publier définitivement
  },
  ADMIN: {
    canCreate: true,
    canEdit: true,
    canSubmit: true,
    canApprove: true,
    canPublish: true,
    canBypass: true // Contourner le workflow
  }
}
```

---

## 🎮 Vue Opérateur Playlist

### Interface Simplifiée

```
┌─────────────────────────────────────────────────────┐
│  [ON AIR] Programme Actuel                          │
│  ┌─────────────────────────────────────────────┐   │
│  │ 📺 TITRE DU PROGRAMME                       │   │
│  │ 🕐 14:00 - 14:30 (30 min)                   │   │
│  │ ⏱️  +15:23 / -14:37                         │   │
│  │ [████████████░░░░░░░░] 45%                  │   │
│  └─────────────────────────────────────────────┘   │
│                                                     │
│  [NEXT] Programme Suivant                          │
│  ┌─────────────────────────────────────────────┐   │
│  │ 📺 PROCHAIN PROGRAMME                       │   │
│  │ 🕐 14:30 - 15:00 (30 min)                   │   │
│  │ ⏰ Dans 14:37                               │   │
│  └─────────────────────────────────────────────┘   │
│                                                     │
│  [ACTIONS RAPIDES]                                  │
│  [▶ Play] [⏸ Pause] [⏭ Next] [⏹ Stop]            │
│                                                     │
│  [RACCOURCIS]                                       │
│  Espace = Pause | → = Next | ← = Previous          │
└─────────────────────────────────────────────────────┘
```

### API Playlist

```typescript
// backend/src/operators/playlist.ts

interface PlaylistAPI {
  // Obtenir la playlist du jour
  getTodayPlaylist(): Promise<PlaylistItem[]>
  
  // Actions opérateur
  play(programId: string): Promise<void>
  pause(): Promise<void>
  next(): Promise<void>
  skip(programId: string): Promise<void>
  
  // Statut
  getCurrentStatus(): Promise<PlaylistStatus>
}

// GET /api/v5/playlist/today
// POST /api/v5/playlist/play/:programId
// POST /api/v5/playlist/pause
// POST /api/v5/playlist/next
// POST /api/v5/playlist/skip/:programId
```

---

## 🔌 API Backend V5

### Endpoints Principaux

#### Alertes

```typescript
// GET /api/v5/alerts/rules
// Liste toutes les règles d'alertes

// POST /api/v5/alerts/rules
// Créer une nouvelle règle

// PUT /api/v5/alerts/rules/:id
// Modifier une règle

// DELETE /api/v5/alerts/rules/:id
// Supprimer une règle

// GET /api/v5/alerts/history
// Historique des alertes envoyées

// POST /api/v5/alerts/test
// Tester une alerte (manuel)
```

#### Workflow

```typescript
// GET /api/v5/workflow/:gridId
// État workflow d'une grille

// POST /api/v5/workflow/:gridId/submit
// Soumettre pour review

// POST /api/v5/workflow/:gridId/approve
// Approuver

// POST /api/v5/workflow/:gridId/reject
// Rejeter (avec commentaire)

// POST /api/v5/workflow/:gridId/publish
// Publier

// GET /api/v5/workflow/:gridId/history
// Historique workflow
```

#### Ramadan

```typescript
// GET /api/v5/ramadan/templates
// Liste tous les templates

// GET /api/v5/ramadan/templates/:community
// Template par communauté

// POST /api/v5/ramadan/apply
// Appliquer un template

// GET /api/v5/ramadan/calendar
// Calendrier lunaire

// GET /api/v5/ramadan/events/:community
// Événements communautaires
```

#### Opérateur Playlist

```typescript
// GET /api/v5/playlist/today
// Playlist du jour

// GET /api/v5/playlist/current
// Programme en cours

// GET /api/v5/playlist/next
// Programme suivant

// POST /api/v5/playlist/play/:programId
// Démarrer programme

// POST /api/v5/playlist/pause
// Pause

// POST /api/v5/playlist/next
// Programme suivant

// POST /api/v5/playlist/skip/:programId
// Passer un programme
```

---

## 🎨 Composants Frontend V5

### Workflow Éditorial

```tsx
// frontend/src/components/workflow/ApprovalFlow.tsx

interface ApprovalFlowProps {
  gridId: string
  currentState: WorkflowState
  onStateChange: (newState: WorkflowState) => void
}

const ApprovalFlow: React.FC<ApprovalFlowProps> = ({
  gridId,
  currentState,
  onStateChange
}) => {
  // États visuels
  const states = [
    { id: 'DRAFT', label: 'Brouillon', color: 'gray' },
    { id: 'PENDING_REVIEW', label: 'En Révision', color: 'yellow' },
    { id: 'APPROVED', label: 'Approuvé', color: 'green' },
    { id: 'PUBLISHED', label: 'Publié', color: 'blue' }
  ]
  
  return (
    <div className="workflow-flow">
      {states.map((state, index) => (
        <WorkflowStep
          key={state.id}
          state={state}
          isActive={currentState === state.id}
          isCompleted={index < states.findIndex(s => s.id === currentState)}
          onClick={() => onStateChange(state.id)}
        />
      ))}
    </div>
  )
}
```

### Vue Opérateur Playlist

```tsx
// frontend/src/components/operator/PlaylistView.tsx

const PlaylistView: React.FC = () => {
  const { currentProgram, nextProgram, status } = usePlaylist()
  
  return (
    <div className="playlist-view">
      {/* Programme ON AIR */}
      <OnAirDisplay program={currentProgram} />
      
      {/* Programme Suivant */}
      <NextProgramDisplay program={nextProgram} />
      
      {/* Actions Rapides */}
      <QuickActions
        onPlay={() => handlePlay()}
        onPause={() => handlePause()}
        onNext={() => handleNext()}
        onSkip={() => handleSkip()}
      />
      
      {/* Raccourcis Clavier */}
      <KeyboardShortcuts />
    </div>
  )
}
```

---

## 🔄 Migration V4 → V5

### Stratégie de Migration

1. **Compatibilité Totale**
   - API V4 reste fonctionnelle
   - API V5 ajoute de nouvelles fonctionnalités
   - Pas de breaking changes

2. **Migration Progressive**
   - Phase 1 : Backend V5 (alertes, workflow)
   - Phase 2 : Frontend V5 (composants)
   - Phase 3 : Migration données (workflow states)

3. **Rollback Possible**
   - Toutes les fonctionnalités V5 sont optionnelles
   - V4 reste utilisable en parallèle

### Checklist Migration

- [ ] Migration Prisma (nouveaux modèles)
- [ ] Migration données (workflow states)
- [ ] Tests API V5
- [ ] Tests Frontend V5
- [ ] Documentation utilisateur
- [ ] Formation équipes

---

## 📊 Métriques de Succès V5

### Performance
- ✅ Temps de chargement < 2s
- ✅ Alertes envoyées < 5s
- ✅ Workflow validation < 30s

### Fiabilité
- ✅ Uptime > 99.9%
- ✅ Alertes non-bloquantes (100%)
- ✅ Firebase optionnel (graceful degradation)

### Utilisabilité
- ✅ Lisibilité 2-3 mètres (mode Régie)
- ✅ Actions opérateur < 2 clics
- ✅ Workflow validation < 5 étapes

---

## 🎯 Conclusion

**GrilleTV Pro V5** transforme l'application en une **plateforme professionnelle** adaptée aux besoins spécifiques d'une chaîne religieuse, avec :

- ✅ **Alertes intelligentes** contextuelles et non-bloquantes
- ✅ **Workflow éditorial** de validation multi-niveaux
- ✅ **Gestion Ramadan avancée** avec spécificités religieuses
- ✅ **Vue opérateur** simplifiée pour régie
- ✅ **Compatibilité totale** avec V4

**Prochaine étape** : Validation de cette vision avec les équipes métier avant implémentation.

---

**Document préparé par :** Architecte Logiciel Senior  
**Date :** Décembre 2024  
**Version :** 1.0


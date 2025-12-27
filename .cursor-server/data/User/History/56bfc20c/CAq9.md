# 🌙 Système de Templates Ramadan - GrilleTV Pro

## 📋 Vue d'ensemble

Système complet de génération automatique de grilles de programmes pour le mois de Ramadan, avec templates pré-configurés, flags métier, intégration avec les alertes et exports PDF spécialisés.

## 🎯 Fonctionnalités

### 1. Templates Disponibles

- **WEEK** : Semaine normale (Lundi-Jeudi)
- **FRIDAY** : Vendredi (avec Khutba)
- **WEEKEND** : Week-end (Samedi-Dimanche)
- **COMMERCIAL** : Template avec programmes sponsorisés
- **FALLBACK** : Template minimal de secours

### 2. Programmes Générés Automatiquement

Chaque template génère des programmes réalistes incluant :

- **Suhur** (repas avant l'aube) - 🔴 CRITIQUE
- **Fajr** (prière de l'aube) - 🔴 CRITIQUE
- **Tafsir** (exégèse coranique)
- **Plateau Pré-Iftar** - ⭐ ÉVÉNEMENT
- **Iftar EN DIRECT** - 🔴 CRITIQUE + ⭐ ÉVÉNEMENT
- **Tarawih EN DIRECT** - 🔴 CRITIQUE + ⭐ ÉVÉNEMENT
- **Xassida / Coran / Invocation**
- **Programmes de secours** : "🎵 Animation / Xassida / Coran"

### 3. Flags Métier

Chaque programme généré inclut des flags stockés dans la description :

```typescript
{
  isRamadan: boolean      // Programme spécifique Ramadan
  isCritical: boolean    // Programme critique (Iftar, Tarawih, Suhur)
  isEvent: boolean       // Événement spécial (plateaux, directs)
  isCommercial: boolean  // Programme sponsorisé
  fallbackContent?: string // Contenu de secours
}
```

### 4. Intégration Alertes

Les alertes Telegram/Email sont automatiquement enrichies avec :
- Badge 🌙 RAMADAN
- Badges 🔴 CRITIQUE, ⭐ ÉVÉNEMENT, 💰 COMMERCIAL
- Mise en avant des programmes critiques (Iftar, Tarawih)

### 5. Exports PDF

Les PDF incluent :
- Badge "🌙 TEMPLATE RAMADAN - Généré automatiquement"
- Badges visuels sur les programmes (🔴 ⭐ 💰)
- Mention dans le footer

## 🚀 Utilisation

### API Endpoints

#### Liste des templates
```bash
GET /api/v3/ramadan/templates
```

#### Récupérer un template spécifique
```bash
GET /api/v3/ramadan/templates/:type
# Types: WEEK, FRIDAY, WEEKEND, COMMERCIAL, FALLBACK
```

#### Appliquer un template à une grille
```bash
POST /api/v3/ramadan/apply
Content-Type: application/json

{
  "gridId": "grid-id",
  "templateType": "WEEK",
  "startDate": "2025-03-01",
  "endDate": "2025-03-31",
  "overwriteExisting": false,
  "applyToWeek": false  // true pour appliquer tous les templates de la semaine
}
```

#### Appliquer tous les templates de la semaine
```bash
POST /api/v3/ramadan/apply
Content-Type: application/json

{
  "gridId": "grid-id",
  "startDate": "2025-03-01",
  "endDate": "2025-03-31",
  "overwriteExisting": true,
  "applyToWeek": true
}
```

## 📁 Structure du Module

```
backend/src/ramadan/
├── types.ts          # Types TypeScript
├── programs.ts       # Générateurs de programmes
├── templates.ts      # Définitions des templates
├── apply.ts          # Application des templates
├── alerts.ts         # Intégration avec les alertes
└── README.md         # Documentation
```

## 🔧 Configuration

Les flags Ramadan sont stockés dans le champ `description` des programmes au format :

```
[RAMADAN_FLAGS]{"isRamadan":true,"isCritical":true,"isEvent":false,"isCommercial":false}[/RAMADAN_FLAGS]
```

Cela permet de :
- Ne pas modifier le schéma Prisma
- Conserver la compatibilité avec l'existant
- Extraire les flags facilement

## 📊 Audit Trail

L'application d'un template crée automatiquement un log d'audit :

```
action: 'RAMADAN_TEMPLATE_APPLIED'
changes: {
  templateId: 'ramadan-week',
  templateName: 'Template Ramadan - Semaine',
  templateType: 'WEEK',
  programsCreated: 25,
  programsSkipped: 0,
  overwriteExisting: false
}
```

## ✅ Checklist

- [x] Types TypeScript définis
- [x] 5 templates implémentés
- [x] Générateurs de programmes réalistes
- [x] Flags métier (stockés dans description)
- [x] Application de templates (avec gestion conflits)
- [x] Endpoints API créés
- [x] Intégration avec alertes Telegram/Email
- [x] Exports PDF adaptés
- [ ] UI Frontend (sélecteur de templates, badge Ramadan)

## 🎨 Frontend (À venir)

- Sélecteur de templates dans l'interface
- Badge 🌙 RAMADAN sur les programmes
- Indicateurs visuels (🔴 ⭐ 💰)
- Bouton "Créer à partir d'un template"

## 📝 Notes Techniques

- Les flags sont stockés dans `description` pour éviter de modifier le schéma
- Les programmes peuvent être édités après import
- Compatible avec toutes les vues existantes (Semaine, Jour, Régie)
- Les alertes détectent automatiquement les programmes Ramadan
- Les PDF affichent les badges Ramadan automatiquement


# 🎛️ Mode UI RÉGIE ON AIR - Documentation

## Vue d'ensemble

Le mode UI RÉGIE ON AIR est une interface spécialisée pour la régie live, optimisée pour la lisibilité à distance (2-3 mètres) et la gestion en temps réel des programmes ON AIR.

## Fonctionnalités

### 1. Sélection du mode UI

Trois modes sont disponibles :
- **STANDARD** : Interface standard pour production/coordination
- **REGIE** : Mode optimisé pour régie live (lisibilité maximale, contraste élevé)
- **DIRECTION** : Mode pour direction des programmes (vue globale, statistiques)

Le sélecteur de mode est disponible dans le Header de l'application.

### 2. Styles adaptés au mode RÉGIE

En mode RÉGIE, l'interface applique automatiquement :
- **Horaires en police monospace** : Taille ≥ 14px, police `Courier New` / `Monaco`
- **Titres de programmes agrandis** : Taille ≥ 15px
- **Contraste élevé** : Couleurs optimisées pour lecture à distance
- **Programme ON AIR mis en évidence** : Fond rouge, bordure épaisse, animation pulse
- **Scroll automatique** : Défilement automatique vers le programme ON AIR

### 3. Auto-détection du statut ON AIR

Le statut ON_AIR est calculé automatiquement côté backend basé sur :
- `startTime` et `endTime` du programme
- Date et heure courante
- Fuseau horaire (par défaut : `Africa/Dakar`)
- Jours de diffusion du programme

**Règles métier** :
- Si l'heure actuelle est dans la plage `startTime` - `endTime` ET le jour actuel est dans `days` → Statut = `ON_AIR` (AIRED en Prisma)
- Le calcul est effectué à chaque requête GET des programmes
- Un override manuel est possible pour les utilisateurs ADMIN

### 4. Exports PDF spécialisés

#### PDF RÉGIE ON AIR
- **Focus** : Horaire + Titre uniquement
- **Programme ON AIR** : Fortement visible (fond rouge, bordure épaisse)
- **Statistiques** : Supprimées (non pertinentes en régie)
- **Watermark** : "NE PAS DIFFUSER"
- **Lisible en situation de stress**

#### PDF DIRECTION DES PROGRAMMES
- **Vue globale complète** : Tous les détails
- **Statistiques avancées** :
  - Durée totale
  - Directs / Rediffusions
  - Temps libre
  - Programmes ON AIR
  - Incidents / écarts
- **Watermark** : "DOCUMENT INTERNE"

#### Footer standardisé
Tous les PDFs incluent un footer avec :
```
GrilleTV Pro v4.1 | Broadcast SN+ | Export 24/12/2024 14:32 | Mode: REGIE
```

## Architecture technique

### Frontend

**Store de gestion du mode UI** : `frontend/src/lib/uiModeStore.ts`
- Utilise Zustand avec persistance localStorage
- Types : `'STANDARD' | 'REGIE' | 'DIRECTION'`

**Composant sélecteur** : `frontend/src/components/UIModeSelector.tsx`
- Intégré dans le Header
- Boutons pour basculer entre les modes

**Styles CSS** : `frontend/src/styles.css`
- Attribut `data-ui-mode` appliqué au `<body>`
- Classes conditionnelles : `.regie-time`, `.regie-title`, `.program-onair`

**Composant grille** : `frontend/src/components/WeekAgendaModern.tsx`
- Détection du mode UI via `useUIModeStore()`
- Application conditionnelle des classes CSS
- Scroll automatique vers programme ON AIR

### Backend

**Calcul automatique ON_AIR** : `backend/src/lib/onAirCalculator.ts`
- Fonction `calculateOnAirStatus()` : Calcule le statut basé sur l'heure
- Fonction `calculateOnAirStatusForPrograms()` : Traite une liste de programmes
- Mapping Prisma ↔ Frontend : `AIRED` (Prisma) = `ON_AIR` (Frontend)

**Intégration API** : `backend/src/api-v3-prisma.ts`
- Endpoint `GET /api/v3/grids/:gridId/programs`
- Calcul automatique du statut à chaque requête
- Cache réduit à 1 minute pour refléter les changements en temps réel

### Exports PDF

**Fonctions d'export** : `frontend/src/legacy/lib/pdf.js`
- `exportWeekToPdf(programs, exportMode)`
- `exportDayToPdf(programs, day, exportMode)`
- Fonctions utilitaires :
  - `addStandardFooter(doc, exportMode)` : Footer standardisé
  - `addWatermark(doc, text, opacity)` : Watermark conditionnel

## Utilisation

### Activer le mode RÉGIE

1. Cliquer sur le bouton "Régie ON AIR" dans le Header
2. L'interface s'adapte automatiquement (styles, tailles, contraste)
3. Le programme ON AIR est automatiquement mis en évidence et scrollé

### Exporter en PDF RÉGIE

1. Activer le mode RÉGIE dans l'interface
2. Cliquer sur "Export PDF" (hebdomadaire ou journalier)
3. Le PDF généré sera automatiquement en mode RÉGIE avec watermark "NE PAS DIFFUSER"

### Exporter en PDF DIRECTION

1. Activer le mode DIRECTION dans l'interface
2. Cliquer sur "Export PDF"
3. Le PDF généré inclura toutes les statistiques et le watermark "DOCUMENT INTERNE"

## Contraintes techniques

- ✅ PostgreSQL reste la source de vérité
- ✅ Firebase = sync & présence uniquement (pas de logique métier)
- ✅ Aucune rupture de compatibilité avec l'existant
- ✅ Code lisible, documenté, maintenable
- ✅ Implémentation incrémentale

## Notes de développement

- Le calcul ON_AIR est effectué côté backend pour garantir la cohérence
- Le cache est réduit à 1 minute pour les programmes (au lieu de 3) pour refléter les changements en temps réel
- Les watermarks PDF utilisent une couleur grise (jsPDF ne supporte pas l'opacité directement)
- Le scroll automatique vers ON AIR fonctionne uniquement en mode RÉGIE


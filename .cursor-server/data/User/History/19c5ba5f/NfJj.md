# 📱 GrilleTV Pro - Mobile & Tablette (Broadcast Grade)

Interface mobile et tablette optimisée pour broadcast, régie et production.

## 🎯 Architecture

### Mobile (< 768px)
- **Navigation** : Bottom bar fixe avec 5 onglets
- **Écrans** :
  - `MobileTodayView` : Aujourd'hui avec ON AIR en haut
  - `MobileOnAirView` : Vue dédiée ON AIR (lecture pure)
  - `MobileWeekView` : Semaine avec swipe horizontal
  - `MobileAlertsView` : Alertes simplifiées
  - Menu (à venir)

### Tablette (768px - 1024px)
- **Landscape** : Split view 70/30
  - Main : Grille du jour
  - Sidebar : Régie légère (ON AIR + Timeline)
- **Portrait** : Utilise l'interface mobile

## 🎨 Design System

### Couleurs Broadcast
- Fond : `#0B1220` (Bleu nuit)
- ON AIR : `#C1121F` (Rouge)
- Texte : `#F1F5F9` (Blanc/Gris clair)

### Typographie
- **Mobile** :
  - Titre : 16px
  - Heures : 14px (monospace)
  - Corps : 14px
- **Tablette** : +20% (19.2px, 16.8px, 16.8px)

### Zones tactiles
- Minimum : 44px (iOS/Android standard)

## 📦 Composants

### Mobile
- `MobileAppWrapper` : Wrapper principal avec routing
- `MobileBottomNav` : Navigation bottom bar
- `MobileTodayView` : Écran "Aujourd'hui"
- `MobileOnAirView` : Vue ON AIR dédiée
- `MobileWeekView` : Vue semaine avec swipe
- `MobileAlertsView` : Vue alertes

### Tablette
- `TabletSplitView` : Layout 70/30
- `TabletRegieView` : Mode régie légère

## 🔧 Hook

- `useDeviceDetection` : Détection mobile/tablette/desktop + orientation

## 🎯 Principes UX

✅ **Ce qu'on fait**
- Hiérarchie visuelle forte
- Peu d'actions visibles à la fois
- Typographie large, contrastée
- États ON AIR très visibles
- Gestes naturels (scroll, swipe)

❌ **Ce qu'on évite**
- Tableaux complexes
- Grilles horaires complètes sur mobile
- Menus profonds
- Micro-interactions inutiles

## 🔄 Intégration

L'interface mobile/tablette est automatiquement activée dans `AppModernV3.tsx` selon le type d'appareil détecté.

**Aucun changement backend nécessaire** - Utilise la même API que la version desktop.


# 📋 Résumé des Modifications - Fallback & Enregistrements

## Fichiers Modifiés

### Backend (API)

1. **api/src/services/ffmpeg.ts**
   - Ajout de la logique de fallback avec watchdog timer (5 secondes)
   - Détection automatique de perte de signal
   - Commutation automatique LIVE ↔ FALLBACK
   - Logs détaillés des changements d'état
   - Fonction `initFallback()` pour initialiser le répertoire
   - Fonction `getFallbackState()` pour récupérer l'état

2. **api/src/services/recording.ts** (NOUVEAU)
   - Service complet pour gérer les enregistrements
   - `startRecording()` - Démarrer un enregistrement avec FFmpeg
   - `stopRecording()` - Arrêter proprement un enregistrement
   - `listRecordings()` - Lister les fichiers d'enregistrement
   - `getRecordingPath()` - Sécurité: validation des chemins
   - `deleteRecording()` - Supprimer un fichier
   - Protection contre path traversal

3. **api/src/routes/streams.ts**
   - Ajout des endpoints d'enregistrement:
     - POST /api/streams/:id/record/start
     - POST /api/streams/:id/record/stop
     - GET /api/streams/:id/recordings
     - GET /api/streams/:id/recordings/:filename (download)
     - DELETE /api/streams/:id/recordings/:filename
   - Mise à jour de `/status` pour inclure `fallbackState` et `recordingState`

4. **api/src/index.ts**
   - Initialisation de `initFallback()` et `initRecordings()` au démarrage

### Frontend (React)

1. **admin-ui/src/components/StreamCard.tsx**
   - Ajout de la requête `getStatus` pour récupérer fallbackState et recordingState
   - Affichage du badge FALLBACK (🟡) quand actif
   - Boutons d'enregistrement: ⏺️ Enregistrer / ⏹️ Arrêter Enregistrement
   - Badge d'enregistrement actif

2. **admin-ui/src/components/StreamCard.css**
   - Styles pour les badges de statut multiples
   - Styles pour les boutons d'enregistrement

3. **admin-ui/src/pages/Recordings.tsx** (NOUVEAU)
   - Page complète pour gérer les enregistrements
   - Liste des streams avec sélection
   - Tableau des enregistrements avec date, taille
   - Boutons télécharger (⬇️) et supprimer (🗑️)
   - Formatage des tailles de fichiers

4. **admin-ui/src/pages/Recordings.css** (NOUVEAU)
   - Styles pour la page d'enregistrements
   - Tableau responsive
   - Boutons d'action

5. **admin-ui/src/api/streams.ts**
   - Ajout des méthodes API:
     - `startRecording()`
     - `stopRecording()`
     - `getRecordings()`
     - `downloadRecording()`
     - `deleteRecording()`
   - Mise à jour de `StreamStatus` avec `fallbackState` et `recordingState`

6. **admin-ui/src/App.tsx**
   - Ajout de la route `/recordings`

7. **admin-ui/src/components/Layout.tsx**
   - Ajout du lien "⏺️ Enregistrements" dans le menu

### Scripts

1. **scripts/create-fallback-video.sh** (NOUVEAU)
   - Script pour générer la vidéo de fallback
   - Crée `/data/fallback/fallback.mp4` avec le message Broadcast Sénégal
   - Format: 1280x720, 30 secondes, boucle infinie

### Documentation

1. **README.md**
   - Section "Fallback Broadcast" complète
   - Section "Enregistrements" complète
   - Détails techniques dans "Fonctionnalités Avancées"
   - Mise à jour de la roadmap

## Fonctionnement Interne

### Fallback Broadcast

1. **Initialisation**: Au démarrage de l'API, `initFallback()` crée `/data/fallback/` et vérifie la présence de `fallback.mp4`

2. **Watchdog Timer**: Chaque stream actif a un timer qui vérifie toutes les 5 secondes:
   - Si en mode LIVE et aucun paquet reçu depuis 5+ secondes → bascule FALLBACK
   - Si en mode FALLBACK, vérifie périodiquement si l'input live est disponible → bascule LIVE

3. **Commutation**: 
   - FFmpeg est redémarré avec la nouvelle source (live ou fallback)
   - L'URL HLS publique ne change jamais
   - Les logs indiquent: `LIVE → FALLBACK` ou `FALLBACK → LIVE`

4. **Fallback Video**: 
   - Format: MP4, 1280x720, 30s, boucle infinie
   - Message: "Votre signal revient dans un instant by Broadcast Sénégal +221 77 724 56 54"

### Enregistrements

1. **Démarrage**: 
   - Un processus FFmpeg séparé est lancé
   - Lit depuis MediaMTX (même source que le stream HLS)
   - Utilise `-c copy` (passthrough) pour minimiser la charge CPU
   - Nom de fichier: `YYYY-MM-DD_HH-mm.mp4`

2. **Stockage**: 
   - Répertoire: `/data/recordings/<streamKey>/`
   - Un répertoire par stream

3. **Arrêt**: 
   - Envoie 'q' à FFmpeg pour finaliser proprement
   - Le fichier est immédiatement disponible

4. **Sécurité**: 
   - Validation des noms de fichiers (pas de path traversal)
   - Authentification JWT requise
   - Logs d'audit

## Tests Recommandés

1. **Fallback**:
   - Démarrer un stream
   - Arrêter l'input (OBS/Larix)
   - Vérifier que le badge passe en FALLBACK après 5s
   - Redémarrer l'input
   - Vérifier que le badge repasse en LIVE

2. **Enregistrements**:
   - Démarrer un stream
   - Cliquer sur "Enregistrer"
   - Vérifier le badge d'enregistrement
   - Attendre quelques secondes
   - Arrêter l'enregistrement
   - Aller dans "Enregistrements" et télécharger le fichier

## Notes de Production

- Le fallback nécessite `fallback.mp4` dans `/data/fallback/`
- Les enregistrements consomment de l'espace disque - surveillez `/data/recordings/`
- Le watchdog ajoute une charge CPU minime (vérification toutes les 5s)
- Les enregistrements utilisent passthrough pour minimiser la charge

# 📺 Guide d'Utilisation - GaLSEN24 TV Scheduler

## ✅ Système Opérationnel

Le système de programmation automatique est **100% fonctionnel** !

### 📊 Résultats de la génération

- ✅ **13 blocs de programmes** générés
- ✅ **Playlist quotidienne** : 24h de contenu
- ✅ **1967 items vidéo** organisés
- ✅ **Format ErsatzTV** compatible

## 🚀 Utilisation Rapide

### 1. Générer la programmation

```bash
cd /home/ubuntu/webtv-pro
npm run build-schedule
```

Ou directement :

```bash
/snap/bin/node scheduler/build.js
```

### 2. Fichiers générés

```
scheduler/output/
├── final_playlist.json    # Playlist complète de la journée
├── summary.json           # Résumé statistique
└── blocks/                # Blocs individuels
    ├── morning.json
    ├── news_loop.json
    ├── talk_societe.json
    ├── journal_midi.json
    ├── docs.json
    ├── urban24.json
    ├── diaspora.json
    ├── sport.json
    ├── flash.json
    ├── grand_journal.json
    ├── magazine.json
    ├── galsen_show.json
    └── night_replay.json
```

## 📋 Structure des Blocs

Chaque bloc JSON suit le format ErsatzTV :

```json
{
  "name": "Réveil GaLSEN",
  "items": [
    {
      "file": "/home/ubuntu/webtv-pro/ersatztv/media/video1.mp4",
      "duration": 44
    }
  ]
}
```

## 🎬 Organisation des Vidéos

### Tags recommandés dans les noms de fichiers

Pour que les vidéos soient automatiquement assignées aux bons programmes :

| Programme | Tags à utiliser |
|-----------|----------------|
| Réveil GaLSEN | `morning`, `réveil`, `matin` |
| GaLSEN Info Continu | `news`, `info`, `actualité`, `journal` |
| Parlons-en ! | `talk`, `société`, `débat` |
| Journal de Midi | `journal`, `midi` |
| GaLSEN Doc | `doc`, `documentaire` |
| Urban24 | `urban`, `musique`, `culture` |
| Diaspora Connect | `diaspora`, `immigration` |
| Mag Sport | `sport`, `football` |
| GaLSEN Actu – Le Flash | `flash`, `actu` |
| Le Grand Journal | `journal`, `grand`, `soir` |
| Magazine du Soir | `magazine`, `soir` |
| GaLSEN Show | `show`, `divertissement` |
| Rediffusions | Tous les contenus |

### Exemples de noms de fichiers

```
journal_midi_08_12_2024.mp4          → Journal de Midi
sport_football_senegal_vs_maroc.mp4  → Mag Sport
diaspora_paris_2024.mp4              → Diaspora Connect
doc_histoire_senegal.mp4              → GaLSEN Doc
urban_musique_rap_senegal.mp4        → Urban24
talk_societe_debat.mp4                → Parlons-en !
```

## 🔧 Intégration avec ErsatzTV

### Étape 1 : Créer les Collections

1. Accédez à ErsatzTV : `http://VOTRE_IP:8409`
2. Allez dans **Collections**
3. Pour chaque bloc :
   - Créez une nouvelle collection
   - Nom : `Réveil GaLSEN` (ou le nom du programme)
   - Importez les fichiers depuis le bloc JSON

### Étape 2 : Créer la Grille Horaire

1. Allez dans **Schedules**
2. Créez un nouveau programme
3. Ajoutez les blocs selon les horaires :
   - 06:00 → Collection "Réveil GaLSEN"
   - 09:00 → Collection "GaLSEN Info Continu"
   - etc.

### Étape 3 : Activer le Playout

1. Configurez la sortie RTMP vers OvenMediaEngine
2. Activez le programme
3. Le playout démarre automatiquement !

## 🔄 Automatisation Quotidienne

Pour générer automatiquement la programmation chaque jour :

```bash
# Ajouter au crontab
crontab -e

# Générer la programmation chaque jour à 2h du matin
0 2 * * * cd /home/ubuntu/webtv-pro && /snap/bin/node scheduler/build.js
```

## 📝 Personnalisation

### Modifier la grille

Éditez `scheduler/galsen24tv_schedule.json` :

```json
{
  "schedule": [
    { "time": "06:00", "program": "morning" },
    { "time": "09:00", "program": "news_loop" }
    // Ajoutez/modifiez les créneaux
  ]
}
```

### Modifier les tags

Éditez `scheduler/build.js` et modifiez `PROGRAM_TAGS` :

```javascript
const PROGRAM_TAGS = {
  'morning': ['morning', 'réveil', 'matin'],
  // Ajoutez vos propres tags
};
```

## 🐛 Dépannage

### Aucune vidéo trouvée

- Vérifiez que les fichiers sont dans `/ersatztv/media/`
- Vérifiez les extensions : `.mp4`, `.mkv`, `.avi`, `.mov`, `.m4v`

### Durées incorrectes

L'estimation actuelle est basée sur la taille du fichier. Pour une précision réelle :

1. Installez FFprobe : `sudo apt install ffmpeg`
2. Modifiez `utils.js` → `getDuration()` pour utiliser FFprobe

### Blocs vides

- Ajoutez plus de vidéos avec les tags appropriés
- Vérifiez les noms de fichiers

## 📊 Statistiques

Consultez `scheduler/output/summary.json` pour voir :

- Nombre total de programmes
- Nombre de vidéos par bloc
- Durée totale de la programmation
- Date de génération

## 🎯 Prochaines Améliorations

- [ ] Intégration FFprobe pour durées réelles
- [ ] Interface web pour modifier la grille
- [ ] Export automatique vers ErsatzTV API
- [ ] Génération d'EPG (Guide TV)
- [ ] Support de plusieurs chaînes

---

**GaLSEN24 TV** - Programmation automatique 24/7 🎬

Pour toute question : consultez `scheduler/README.md`

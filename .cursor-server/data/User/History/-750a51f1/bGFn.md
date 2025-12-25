# GaLSEN24 TV - Système de Programmation Automatique

Système complet de génération de grilles de programmes pour ErsatzTV.

## 📋 Structure

```
scheduler/
├── galsen24tv_schedule.json  # Grille de programmes (JSON)
├── build.js                   # Script principal de génération
├── utils.js                   # Fonctions utilitaires
├── output/                    # Fichiers générés
│   ├── blocks/               # Blocs individuels par programme
│   ├── final_playlist.json    # Playlist complète de la journée
│   └── summary.json          # Résumé de la génération
└── README.md                  # Cette documentation
```

## 🚀 Utilisation

### Générer la programmation

```bash
npm run build-schedule
```

Le script va :
1. ✅ Charger la grille depuis `galsen24tv_schedule.json`
2. ✅ Scanner les vidéos dans `/ersatztv/media`
3. ✅ Matcher les vidéos aux programmes selon les tags
4. ✅ Générer les blocs ErsatzTV dans `output/blocks/`
5. ✅ Créer la playlist quotidienne dans `output/final_playlist.json`

## 📺 Programmes configurés

| Programme | Heure | Durée | Tags |
|-----------|-------|-------|------|
| Réveil GaLSEN | 06:00 | 180 min | morning, réveil, matin |
| GaLSEN Info Continu | 09:00 | 120 min | news, info, actualité |
| Parlons-en ! | 11:00 | 60 min | talk, société, débat |
| Journal de Midi | 12:00 | 30 min | journal, midi, news |
| GaLSEN Doc | 12:30 | 90 min | doc, documentaire |
| Urban24 | 14:00 | 90 min | urban, musique, culture |
| Diaspora Connect | 15:30 | 90 min | diaspora, immigration |
| Mag Sport | 17:00 | 60 min | sport, football |
| GaLSEN Actu – Le Flash | 18:00 | 60 min | flash, actu, news |
| Le Grand Journal | 19:00 | 60 min | journal, grand, soir |
| Magazine du Soir | 20:00 | 60 min | magazine, soir |
| GaLSEN Show | 21:00 | 120 min | show, divertissement |
| Rediffusions | 23:00 | 420 min | tous les contenus |

## 🎬 Organisation des vidéos

Placez vos fichiers vidéo dans `/ersatztv/media/` avec des noms contenant les tags appropriés :

**Exemples de noms de fichiers :**
- `journal_midi_2024.mp4` → sera utilisé pour "Journal de Midi"
- `sport_football_senegal.mp4` → sera utilisé pour "Mag Sport"
- `diaspora_paris_2024.mp4` → sera utilisé pour "Diaspora Connect"
- `doc_histoire_senegal.mp4` → sera utilisé pour "GaLSEN Doc"

## 📝 Format de la grille

Le fichier `galsen24tv_schedule.json` contient :

- **channels** : Informations sur la chaîne
- **templates.programs** : Définition des programmes (id, titre, durée)
- **schedule** : Créneaux horaires (time, program)

## 🔧 Personnalisation

### Modifier la grille

Éditez `galsen24tv_schedule.json` pour :
- Ajouter/modifier des programmes
- Changer les horaires
- Ajuster les durées

### Modifier les tags

Éditez `build.js` et modifiez l'objet `PROGRAM_TAGS` pour ajuster les correspondances.

### Estimation de durée

Par défaut, la durée est estimée à partir de la taille du fichier. Pour une précision réelle, intégrez FFprobe dans `utils.js` → `getDuration()`.

## 📤 Export ErsatzTV

Les fichiers générés suivent le format ErsatzTV :

```json
[
  {
    "file": "/ersatztv/media/video1.mp4"
  },
  {
    "file": "/ersatztv/media/video2.mp4"
  }
]
```

## 💡 Prochaines étapes

1. **Générer la programmation** : `npm run build-schedule`
2. **Vérifier les fichiers** dans `scheduler/output/`
3. **Importer dans ErsatzTV** :
   - Créer des Collections depuis les blocs
   - Configurer la grille horaire
   - Activer le playout

## 🐛 Dépannage

### Aucune vidéo trouvée
- Vérifiez que les fichiers sont dans `/ersatztv/media/`
- Vérifiez les extensions (.mp4, .mkv, .avi, .mov, .m4v)

### Blocs vides
- Ajoutez plus de vidéos avec les tags appropriés
- Vérifiez les noms de fichiers

### Durées incorrectes
- Intégrez FFprobe pour obtenir les durées réelles
- Ajustez l'estimation dans `utils.js` → `getDuration()`

---

**GaLSEN24 TV** - Programmation automatique 24/7 🎬

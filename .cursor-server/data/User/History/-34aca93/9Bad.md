# 📄 Format JSON pour l'Import de Programmes

## Structure du fichier JSON

Le fichier JSON doit contenir un objet avec une propriété `programs` qui est un tableau de programmes.

```json
{
  "programs": [
    {
      "id": "optionnel-unique-id",
      "title": "Titre du programme",
      "category": "Nom de la catégorie",
      "typeDiffusion": "Direct | Live | Replay | Commercial",
      "start": "HH:mm",
      "end": "HH:mm",
      "duration": 30,
      "description": "Description optionnelle",
      "days": ["Lundi", "Mardi", "Mercredi", "Jeudi", "Vendredi", "Samedi", "Dimanche"],
      "opStatus": "PLANNED | CONFIRMED | IN_PRODUCTION | READY | ON_AIR | DONE | CANCELED"
    }
  ]
}
```

## Format simplifié (sans objet wrapper)

Vous pouvez aussi utiliser directement un tableau :

```json
[
  {
    "title": "LECTURE SAINT CORAN",
    "category": "Religieux",
    "typeDiffusion": "Direct",
    "start": "05:00",
    "end": "05:30",
    "duration": 30,
    "days": ["Lundi", "Mardi", "Mercredi"]
  }
]
```

## Champs requis

- **`title`** (string, requis) : Titre du programme (1-200 caractères)
- **`start`** (string, requis) : Heure de début au format `HH:mm` (ex: "08:00", "14:30")
- **`end`** (string, requis) : Heure de fin au format `HH:mm` (ex: "08:30", "15:00")
- **`days`** (array, requis) : Jours de diffusion (au moins un jour)

## Champs optionnels

- **`id`** (string) : Identifiant unique (généré automatiquement si absent)
- **`category`** (string) : Catégorie du programme (défaut: "Divers")
- **`typeDiffusion`** (string) : Type de diffusion
  - `"Direct"` ou `"Live"` → converti en `LIVE`
  - `"Replay"` ou `"Redif"` → converti en `REPLAY`
  - `"Commercial"` ou `"Publicité"` → converti en `ADS`
  - `"Special"` → converti en `SPECIAL`
  - Autre → converti en `PAD`
- **`duration`** (number) : Durée en minutes (calculée automatiquement si absent)
- **`description`** (string) : Description du programme
- **`opStatus`** (string) : Statut opérationnel
  - `"PLANNED"` : Planifié
  - `"CONFIRMED"` : Confirmé
  - `"IN_PRODUCTION"` : En production
  - `"READY"` : Prêt
  - `"ON_AIR"` : En direct
  - `"DONE"` : Terminé
  - `"CANCELED"` : Annulé

## Format des heures

Les heures doivent être au format `HH:mm` :
- ✅ `"08:00"` (8h00)
- ✅ `"14:30"` (14h30)
- ✅ `"23:59"` (23h59)
- ❌ `"8:00"` (manque le zéro)
- ❌ `"08:00:00"` (sera automatiquement converti en "08:00")
- ❌ `"8h00"` (format invalide)

## Format des jours

Les jours peuvent être en français ou en anglais :
- **Français** : `"Lundi"`, `"Mardi"`, `"Mercredi"`, `"Jeudi"`, `"Vendredi"`, `"Samedi"`, `"Dimanche"`
- **Anglais** : `"Monday"`, `"Tuesday"`, `"Wednesday"`, `"Thursday"`, `"Friday"`, `"Saturday"`, `"Sunday"`
- **Nombres** : `0` (Dimanche), `1` (Lundi), `2` (Mardi), `3` (Mercredi), `4` (Jeudi), `5` (Vendredi), `6` (Samedi)

## Exemple complet

```json
{
  "programs": [
    {
      "title": "LECTURE SAINT CORAN",
      "category": "Religieux",
      "typeDiffusion": "Direct",
      "start": "05:00",
      "end": "05:30",
      "duration": 30,
      "description": "Lecture quotidienne du Saint Coran",
      "days": ["Lundi", "Mardi", "Mercredi", "Jeudi", "Vendredi", "Samedi", "Dimanche"],
      "opStatus": "CONFIRMED"
    },
    {
      "title": "LE JOURNAL DE TOUBA",
      "category": "Information",
      "typeDiffusion": "Live",
      "start": "08:00",
      "end": "08:15",
      "duration": 15,
      "description": "Journal d'information matinal",
      "days": ["Lundi", "Mardi", "Mercredi", "Jeudi", "Vendredi"],
      "opStatus": "PLANNED"
    },
    {
      "title": "CAPSULES CULTURE",
      "category": "Culture",
      "typeDiffusion": "Replay",
      "start": "12:00",
      "end": "12:05",
      "duration": 5,
      "description": "Capsules culturelles et civisme",
      "days": ["Lundi", "Mercredi", "Vendredi"],
      "opStatus": "READY"
    },
    {
      "title": "COMMERCIAL",
      "category": "Publicité",
      "typeDiffusion": "Commercial",
      "start": "10:00",
      "end": "10:02",
      "duration": 2,
      "days": ["Lundi", "Mardi", "Mercredi", "Jeudi", "Vendredi", "Samedi", "Dimanche"],
      "opStatus": "CONFIRMED"
    }
  ]
}
```

## Validation automatique

L'import valide automatiquement :
- ✅ Format des heures (HH:mm)
- ✅ `endTime` > `startTime`
- ✅ Jours valides (0-6)
- ✅ Durée calculée automatiquement
- ✅ Suppression des doublons dans les jours
- ✅ Normalisation des catégories

## Notes importantes

1. **L'ID est optionnel** : Un nouvel ID sera généré automatiquement pour chaque programme importé
2. **La durée est calculée automatiquement** : Si `duration` est absent ou incorrect, elle sera calculée à partir de `start` et `end`
3. **Les jours en doublon sont supprimés** : `["Lundi", "Lundi", "Mardi"]` devient `[1, 2]`
4. **Le format d'heure est normalisé** : `"08:00:00"` devient automatiquement `"08:00"`
5. **Rate limiting** : Un délai de 100ms est ajouté entre chaque programme pour éviter les erreurs 429

## Export JSON depuis l'application

Pour exporter vos programmes au format JSON :
1. Cliquez sur le bouton "Exporter" dans le header
2. Sélectionnez "Export JSON"
3. Le fichier téléchargé sera au format compatible pour l'import


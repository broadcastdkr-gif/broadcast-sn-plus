# ✅ MediaMTX Startup Fix - Résumé

## Problème Initial
MediaMTX redémarrait en boucle avec l'erreur:
```
ERR: yaml: control characters are not allowed
```

## Solution Appliquée

### 1. Configuration Propre
- Fichier `mediamtx.yml` recréé avec uniquement des caractères ASCII
- Aucun caractère de contrôle, BOM, ou caractères cachés
- Configuration minimale et stable

### 2. Volume Docker
- Utilisation d'un volume Docker nommé `mediamtx-config`
- Fichier créé directement dans le volume via un container init
- Évite les problèmes de montage de fichiers avec caractères spéciaux

### 3. Configuration Optimisée
- Retrait de `sourceOnDemand` (inutile avec `source: publisher`)
- Configuration minimale pour broadcast ingest
- Logging vers stdout uniquement (Docker-friendly)

### 4. Structure Finale
```yaml
logLevel: info
logDestinations:
  - stdout
rtmp: true
rtmpAddress: :1935
srt: true
srtAddress: :6000
metrics: true
metricsAddress: :9997
paths:
  all:
    source: publisher
```

## Résultat

✅ **MediaMTX démarre correctement**
- RTMP listener actif sur port 1935
- SRT listener actif sur port 6000
- Metrics listener actif sur port 9997
- Configuration chargée sans erreur
- Aucun redémarrage en boucle

## Fichiers Modifiés

1. `mediamtx.yml` - Configuration propre et minimale
2. `docker-compose.yml` - Ajout du volume et container init
3. `scripts/init-mediamtx-config.sh` - Script de création (optionnel)

## Commandes Utiles

```bash
# Réinitialiser la configuration
docker compose --profile init up mediamtx-config-init --force-recreate

# Voir les logs
docker compose logs mediamtx -f

# Vérifier le statut
docker compose ps mediamtx

# Tester les endpoints
curl http://localhost:9997/metrics
```

## Notes Techniques

- Le fichier est créé dans `/config/mediamtx` (sans extension) car MediaMTX le cherche par défaut
- Un fichier `mediamtx.yml` est aussi créé pour référence
- Le volume persiste entre les redémarrages
- La configuration est recréée à chaque exécution du container init

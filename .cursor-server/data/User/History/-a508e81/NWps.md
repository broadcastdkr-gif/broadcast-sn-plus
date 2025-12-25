# Configuration Optimisée CPU - OvenMediaEngine

## ✅ Modifications Appliquées

### Profil de Transcodage Optimisé
- **Nom** : `cpu_optimized`
- **Qualités** : 2 seulement (1080p + 720p) pour réduire la charge CPU
- **Preset** : `veryfast` (le plus rapide pour CPU)
- **Profile H.264** : `baseline` (moins gourmand que `main` ou `high`)
- **B-Frames** : 0 (désactivées pour réduire la complexité)

### Paramètres Vidéo

#### 1080p
- **Résolution** : 1920x1080
- **Bitrate** : 4 Mbps
- **Framerate** : 30 fps
- **Preset** : veryfast
- **Profile** : baseline

#### 720p
- **Résolution** : 1280x720
- **Bitrate** : 2.5 Mbps
- **Framerate** : 30 fps
- **Preset** : veryfast
- **Profile** : baseline

### Audio
- **Codec** : AAC
- **Bitrate** : 128 kbps
- **Sample Rate** : 48 kHz
- **Channels** : 2 (stéréo)

## 📊 Charge CPU Estimée

Avec cette configuration :
- **1 flux 1080p** : ~2-3 vCPU
- **1 flux 720p** : ~1-2 vCPU
- **Total par flux** : ~3-5 vCPU

### Recommandations

1. **Limitez le nombre de flux simultanés** selon votre CPU
   - 4 vCPU : 1 flux max
   - 8 vCPU : 2-3 flux max
   - 16 vCPU : 4-6 flux max

2. **Surveillez la charge CPU**
   ```bash
   docker stats webtv-ome
   ```

3. **Si la charge est trop élevée**, vous pouvez :
   - Réduire à 1 seule qualité (720p uniquement)
   - Utiliser le preset `ultrafast` (encore plus rapide mais qualité moindre)
   - Réduire le bitrate

## 🔧 Ajustements Possibles

### Pour réduire encore la charge (qualité moindre)
Modifiez dans `Server.xml` :
- Preset : `veryfast` → `ultrafast`
- Bitrate 1080p : 4000000 → 3000000
- Bitrate 720p : 2500000 → 1800000

### Pour améliorer la qualité (si CPU disponible)
Modifiez dans `Server.xml` :
- Preset : `veryfast` → `faster`
- Profile : `baseline` → `main`
- Ajoutez une qualité 480p supplémentaire

## 📝 Configuration OBS Recommandée

Pour optimiser l'envoi depuis OBS :

### Encodage x264
- **Preset** : `veryfast` ou `faster`
- **Profile** : `baseline`
- **Bitrate** : 4000-5000 Kbps (CBR)
- **Keyframe Interval** : 2 secondes (60 frames à 30fps)

### Résolution
- **Output Resolution** : 1920x1080
- **FPS** : 30

## 🚀 Test de Performance

Pour tester la charge CPU avec un flux :

```bash
# Surveiller en temps réel
watch -n 1 'docker stats --no-stream webtv-ome'

# Voir les logs de transcodage
docker logs -f webtv-ome | grep -i encode
```

## ⚠️ Notes Importantes

- Le transcodage CPU est **gourmand en ressources**
- Surveillez la température du CPU si possible
- Un VPS avec CPU dédié est recommandé pour la production
- Pour plusieurs flux simultanés, considérez un VPS avec plus de vCPU

---

**Configuration appliquée le** : $(date)
**Fichier modifié** : `/home/ubuntu/webtv-pro/ome/conf/Server.xml`


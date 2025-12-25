# 📡 API OvenMediaEngine - Endpoints Valides

## 🔑 Authentification

Toutes les requêtes API nécessitent une authentification HTTP Basic :

- **Username** : `admin`
- **Password** : `ome-live-token-2025`

### Exemple avec curl :
```bash
curl -u "admin:ome-live-token-2025" http://51.75.204.180:8080/v1/stats/current
```

---

## ✅ Endpoints Valides

### 1. Statistiques Globales
```
GET /v1/stats/current
```
Retourne les statistiques globales du serveur.

**Exemple :**
```bash
curl -u "admin:ome-live-token-2025" \
     http://51.75.204.180:8080/v1/stats/current
```

---

### 2. Liste des VirtualHosts
```
GET /v1/vhosts
```
Retourne la liste de tous les VirtualHosts.

**Exemple :**
```bash
curl -u "admin:ome-live-token-2025" \
     http://51.75.204.180:8080/v1/vhosts
```

**Réponse :** `["live"]`

---

### 3. Statistiques d'un VirtualHost
```
GET /v1/stats/current/vhosts/{vhost}
```
Retourne les statistiques d'un VirtualHost spécifique.

**Exemple :**
```bash
curl -u "admin:ome-live-token-2025" \
     http://51.75.204.180:8080/v1/stats/current/vhosts/live
```

---

### 4. Liste des Applications
```
GET /v1/vhosts/{vhost}/apps
```
Retourne la liste des applications d'un VirtualHost.

**Exemple :**
```bash
curl -u "admin:ome-live-token-2025" \
     http://51.75.204.180:8080/v1/vhosts/live/apps
```

**Réponse :** `["stream1","stream2","stream3","stream4","stream5","stream6","stream7","stream8","stream9","stream10"]`

---

### 5. Statistiques d'une Application
```
GET /v1/stats/current/vhosts/{vhost}/apps/{app}
```
Retourne les statistiques d'une application spécifique.

**Exemple :**
```bash
curl -u "admin:ome-live-token-2025" \
     http://51.75.204.180:8080/v1/stats/current/vhosts/live/apps/stream1
```

---

### 6. Liste des Streams d'une Application
```
GET /v1/vhosts/{vhost}/apps/{app}/streams
```
Retourne la liste des streams actifs d'une application.

**Exemple :**
```bash
curl -u "admin:ome-live-token-2025" \
     http://51.75.204.180:8080/v1/vhosts/live/apps/stream1/streams
```

---

### 7. Statistiques d'un Stream
```
GET /v1/stats/current/vhosts/{vhost}/apps/{app}/streams/{stream}
```
Retourne les statistiques d'un stream spécifique.

**Exemple :**
```bash
curl -u "admin:ome-live-token-2025" \
     http://51.75.204.180:8080/v1/stats/current/vhosts/live/apps/stream1/streams/stream
```

---

## ❌ Endpoints qui retournent 404

Ces URLs ne sont **PAS** valides :
- `GET /` → 404
- `GET /v1/` → 404
- `GET /api/v1/stats/current` → 404

---

## 🌐 Accès Web

**URL Base :** `http://51.75.204.180:8080`

**Note :** OvenMediaEngine n'a pas d'interface web graphique par défaut. L'API REST est accessible via les endpoints ci-dessus.

Pour une interface graphique, vous pouvez :
1. Utiliser un client API REST (Postman, Insomnia, etc.)
2. Créer votre propre interface web qui consomme l'API
3. Utiliser un outil comme Swagger UI pour documenter l'API

---

## 📝 Exemples Complets

### Obtenir toutes les statistiques
```bash
# Statistiques globales
curl -u "admin:ome-live-token-2025" \
     http://51.75.204.180:8080/v1/stats/current

# Liste des VirtualHosts
curl -u "admin:ome-live-token-2025" \
     http://51.75.204.180:8080/v1/vhosts

# Liste des applications
curl -u "admin:ome-live-token-2025" \
     http://51.75.204.180:8080/v1/vhosts/live/apps

# Statistiques d'une application
curl -u "admin:ome-live-token-2025" \
     http://51.75.204.180:8080/v1/stats/current/vhosts/live/apps/stream1
```

---

## 🔧 Dépannage

### Erreur 401 (Unauthorized)
- Vérifiez que vous utilisez les bonnes credentials : `admin:ome-live-token-2025`
- Vérifiez le format de l'authentification HTTP Basic

### Erreur 404 (Controller not found)
- Vérifiez que l'URL est correcte (commence par `/v1/`)
- Utilisez un des endpoints listés ci-dessus
- Ne pas utiliser `/` ou `/v1/` seul

### Erreur de connexion
- Vérifiez que le conteneur est démarré : `docker compose ps`
- Vérifiez que le port 8080 est ouvert : `sudo ss -tuln | grep 8080`

---

**Documentation officielle :** https://docs.ovenmediaengine.com/rest-api/

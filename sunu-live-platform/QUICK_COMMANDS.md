# 🚀 Commandes Rapides

## Depuis n'importe où

Utilisez le script wrapper pour exécuter docker compose depuis n'importe quel répertoire:

```bash
/home/ubuntu/sunu-live-platform/scripts/docker-compose.sh ps
/home/ubuntu/sunu-live-platform/scripts/docker-compose.sh logs -f api
/home/ubuntu/sunu-live-platform/scripts/docker-compose.sh restart api
```

## Depuis le répertoire du projet

```bash
cd /home/ubuntu/sunu-live-platform

# Voir le statut
docker compose ps

# Voir les logs
docker compose logs -f api

# Redémarrer un service
docker compose restart api

# Arrêter tout
docker compose down

# Démarrer tout
docker compose up -d
```

## Alias utile (optionnel)

Ajoutez à votre `~/.bashrc`:

```bash
alias sunu-dc='cd /home/ubuntu/sunu-live-platform && docker compose'
```

Ensuite vous pouvez utiliser:
```bash
sunu-dc ps
sunu-dc logs -f api
sunu-dc restart api
```

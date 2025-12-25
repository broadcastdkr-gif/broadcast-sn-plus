#!/bin/bash

# Wrapper script pour docker compose
# S'assure qu'on est dans le bon répertoire

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_DIR="$(cd "$SCRIPT_DIR/.." && pwd)"

cd "$PROJECT_DIR"

# Exécute docker compose avec tous les arguments
docker compose "$@"


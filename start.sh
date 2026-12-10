#!/usr/bin/env bash
# Inicia o servidor local do Fly
cd "$(dirname "$0")"
PORT="${1:-8080}"
echo "Fly rodando em http://localhost:$PORT"
python3 -m http.server "$PORT"
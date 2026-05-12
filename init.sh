#!/usr/bin/env bash
# HelpDesk Pro — local dev bootstrap
# Usage: ./init.sh
#
# Prerequisites:
#   - Java 24 (Temurin) and Maven 3.9+
#   - Node 25 and npm 11+
#   - MySQL 8 running on localhost:3306 (run `docker compose up -d mysql` if you have the compose file)
#
# Note: backend/ and frontend/ are scaffolded by the harness pipeline.
#       This script will warn and exit if they don't exist yet.

set -euo pipefail

ROOT="$(cd "$(dirname "$0")" && pwd)"
cd "$ROOT"

mkdir -p logs

if [[ ! -d backend ]]; then
  echo "backend/ not found — scaffold it first via /claude-harness-engine:build or /claude-harness-engine:design"
  exit 1
fi
if [[ ! -d frontend ]]; then
  echo "frontend/ not found — scaffold it first via the harness pipeline"
  exit 1
fi

echo "==> Backend: resolving Maven dependencies..."
( cd backend && ./mvnw -q dependency:resolve )

echo "==> Frontend: installing npm dependencies..."
( cd frontend && npm ci )

echo "==> Starting backend (background) on :8080..."
( cd backend && nohup ./mvnw spring-boot:run > "$ROOT/logs/backend.log" 2>&1 & echo $! > "$ROOT/logs/backend.pid" )

echo "==> Starting frontend (background) on :5173..."
( cd frontend && nohup npm run dev > "$ROOT/logs/frontend.log" 2>&1 & echo $! > "$ROOT/logs/frontend.pid" )

echo "==> Health checks..."
for i in 1 2 3 4 5 6 7 8 9 10; do
  if curl -fs http://localhost:8080/actuator/health > /dev/null 2>&1; then
    echo "    backend: healthy"
    break
  fi
  echo "    backend: not ready (attempt $i/10) — waiting 3s..."
  sleep 3
done

for i in 1 2 3 4 5; do
  if curl -fs http://localhost:5173/ > /dev/null 2>&1; then
    echo "    frontend: healthy"
    break
  fi
  echo "    frontend: not ready (attempt $i/5) — waiting 3s..."
  sleep 3
done

echo ""
echo "Backend:  http://localhost:8080  (pid: $(cat logs/backend.pid))"
echo "Frontend: http://localhost:5173  (pid: $(cat logs/frontend.pid))"
echo "Logs:     logs/backend.log · logs/frontend.log"
echo ""
echo "Stop with:  kill \$(cat logs/backend.pid) \$(cat logs/frontend.pid)"

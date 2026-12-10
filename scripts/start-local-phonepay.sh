#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
MONGO_DATA="$ROOT_DIR/.local-mongodb/data"
MONGO_LOG="$ROOT_DIR/.local-mongodb/mongod.log"
API_LOG="$ROOT_DIR/.local-mongodb/api.log"
MONGO_URI="mongodb://127.0.0.1:27017/phonepay"
LAN_IP="$(hostname -I | awk '{print $1}')"
MONGO_PID=""
API_PID=""

if [[ -z "$LAN_IP" ]]; then
  echo "Could not determine this computer's LAN address." >&2
  exit 1
fi

mkdir -p "$MONGO_DATA"

cleanup() {
  if [[ -n "$API_PID" ]]; then kill "$API_PID" 2>/dev/null || true; fi
  if [[ -n "$MONGO_PID" ]]; then kill "$MONGO_PID" 2>/dev/null || true; fi
  wait 2>/dev/null || true
}
trap cleanup EXIT INT TERM

if ! mongosh "$MONGO_URI" --quiet --eval 'db.runCommand({ ping: 1 }).ok' >/dev/null 2>&1; then
  if ! command -v mongod >/dev/null 2>&1; then
    echo "mongod is not installed. Install MongoDB Community Server first." >&2
    exit 1
  fi
  mongod --dbpath "$MONGO_DATA" --bind_ip 127.0.0.1 --port 27017 --quiet >"$MONGO_LOG" 2>&1 &
  MONGO_PID=$!
  for _ in $(seq 1 30); do
    if mongosh "$MONGO_URI" --quiet --eval 'db.runCommand({ ping: 1 }).ok' >/dev/null 2>&1; then break; fi
    if ! kill -0 "$MONGO_PID" 2>/dev/null; then
      echo "MongoDB failed to start; see $MONGO_LOG" >&2
      exit 1
    fi
    sleep 1
  done
fi

MONGODB_URI="$MONGO_URI" PORT=3001 corepack pnpm --filter @workspace/api-server run dev:mongo >"$API_LOG" 2>&1 &
API_PID=$!
for _ in $(seq 1 30); do
  if curl -fsS http://127.0.0.1:3001/api/health >/dev/null 2>&1; then break; fi
  if ! kill -0 "$API_PID" 2>/dev/null; then
    echo "Mongo API failed to start; see $API_LOG" >&2
    exit 1
  fi
  sleep 1
done

echo "Local MongoDB: $MONGO_URI"
echo "Phone API: http://$LAN_IP:3001/api"
echo "Scan the Expo Go QR code below. Keep this terminal open."
EXPO_PUBLIC_API_URL="http://$LAN_IP:3001/api" corepack pnpm --filter @workspace/phonepe-app exec expo start --lan --port 8081

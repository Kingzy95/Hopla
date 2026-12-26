#!/bin/sh
# Arrête tout le système. Les données restent.
set -e
cd "$(dirname "$0")/.."
docker compose --profile demo stop

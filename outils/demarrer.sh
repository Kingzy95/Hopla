#!/bin/sh
# Lance tout le système. Robots compris, sauf avec : sh outils/demarrer.sh sans-robots
set -e
cd "$(dirname "$0")/.."
docker info >/dev/null 2>&1 || { echo "Ouvrez d'abord Docker Desktop."; exit 1; }
# Sans .env mais avec une base déjà créée, on reprend son mot de passe : un nouveau serait refusé.
if [ ! -f .env ]; then
  S=$(docker inspect hopla-base-1 --format '{{range .Config.Env}}{{println .}}{{end}}' 2>/dev/null | sed -n 's/^POSTGRES_PASSWORD=//p')
  (umask 077; echo "SECRET=${S:-$(openssl rand -hex 24)}" > .env)
fi
[ -f donnees/osrm/congo.osrm.properties ] || sh outils/cartes/preparer.sh
P="--profile demo"; [ "$1" = sans-robots ] && P=""
docker compose $P up -d --build --wait
echo "Passager : http://localhost:8080   Chauffeur : http://localhost:8080/chauffeur   Schéma : http://localhost:8080/schema"

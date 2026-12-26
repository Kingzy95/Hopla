#!/bin/sh
# Voir, valider et bloquer les comptes. Exemple : npm run comptes -- valider 061234567
cd "$(dirname "$0")/.."
exec docker compose exec -T comptes node back/comptes/gestion.ts "$@"

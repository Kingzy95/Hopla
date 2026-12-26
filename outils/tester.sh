#!/bin/sh
# Lance les tests sans les robots, puis les remet. Avec « pannes », coupe aussi de vrais services.
cd "$(dirname "$0")/.."
docker compose --profile demo stop robots
node --test --test-timeout=150000 --test-concurrency=1 tests/systeme.test.mjs tests/comptes.test.mjs; R=$?
[ "$1" = pannes ] && { node --test --test-timeout=150000 tests/pannes.test.mjs || R=1; }
docker compose --profile demo start robots
exit $R

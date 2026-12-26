#!/bin/sh
# L'extrait national est coupé à la frontière : on complète avec le contour entier du fleuve Congo.
set -e
D="$PWD/donnees"; n=0
until curl -sf --max-time 170 -A hopla-prototype --data-urlencode 'data=[out:xml][timeout:120];(relation["natural"="water"]["water"~"^(river|lake)$"](-4.36,15.12,-4.12,15.50);way["natural"="water"](-4.36,15.12,-4.12,15.50););(._;>;);out body qt;' https://overpass-api.de/api/interpreter -o "$D/fleuve.osm" && grep -q '<node' "$D/fleuve.osm"; do
  n=$((n+1)); [ $n -ge 5 ] && { echo "Fleuve indisponible, on garde le tracé simple."; rm -f "$D/fleuve.osm"; exit 0; }; sleep $((20*n)); done
docker run --rm -v "$D:/d" debian:stable-slim sh -ec 'apt-get -qq update >/dev/null; apt-get -qq install -y osmium-tool >/dev/null 2>&1
osmium sort -O /d/fleuve.osm -o /tmp/f.pbf; osmium tags-filter -O /tmp/f.pbf a/natural=water -o /tmp/e.pbf; osmium export -O /tmp/e.pbf --geometry-types=polygon -f geojsonseq -x print_record_separator=false -o /d/fleuve.seq'
rm -f "$D/fleuve.osm"; ls -lh "$D/fleuve.seq"

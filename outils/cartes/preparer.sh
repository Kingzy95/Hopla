#!/bin/sh
# Prépare les cartes : moteur d'itinéraires OSRM + fonds de carte et lieux des deux villes.
# À lancer depuis la racine du projet. Source : OpenStreetMap via Geofabrik (licence ODbL).
set -e
D="$PWD/donnees"
[ -f "$D/congo.osm.pbf" ] || curl -sL -o "$D/congo.osm.pbf" https://download.geofabrik.de/africa/congo-brazzaville-latest.osm.pbf
mkdir -p "$D/osrm" "$D/villes"
cp "$D/congo.osm.pbf" "$D/osrm/congo.osm.pbf"
IMG=ghcr.io/project-osrm/osrm-backend:v6.0.0
docker run --rm -v "$D/osrm:/d" $IMG osrm-extract -p /opt/car.lua /d/congo.osm.pbf
docker run --rm -v "$D/osrm:/d" $IMG osrm-partition /d/congo.osrm
docker run --rm -v "$D/osrm:/d" $IMG osrm-customize /d/congo.osrm
rm "$D/osrm/congo.osm.pbf"
docker run --rm -v "$D:/d" debian:stable-slim sh -ec '
apt-get -qq update >/dev/null; apt-get -qq install -y osmium-tool >/dev/null 2>&1
ville(){
  osmium extract -O -b $2 /d/congo.osm.pbf -o /tmp/$1.pbf
  osmium tags-filter -O /tmp/$1.pbf w/highway a/natural=water,wood,beach w/natural=coastline,water a/waterway=riverbank w/waterway=river a/leisure=park a/landuse=forest,cemetery w/aeroway=runway n/place -o /tmp/f.pbf
  osmium export -O /tmp/f.pbf -f geojsonseq -x print_record_separator=false -o /d/villes/$1.fond.seq
  osmium tags-filter -O /tmp/$1.pbf nwa/name -o /tmp/n.pbf
  osmium export -O /tmp/n.pbf -f geojsonseq -x print_record_separator=false -o /d/villes/$1.noms.seq
}
ville brazzaville 15.12,-4.36,15.36,-4.12
ville pointe-noire 11.78,-4.90,12.00,-4.66'
sh outils/cartes/fleuve.sh
node outils/cartes/villes.mjs

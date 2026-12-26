// Assemble les tronçons d'une même rue : un nom lisible sur la carte, un résultat dans la recherche.
import { nomRue } from './noms.mjs';

const METRES = 111_000; // un degré, près de l'équateur
const ecart = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]) * METRES;
const longueur = l => l.slice(1).reduce((s, c, i) => s + ecart(l[i], c), 0);
const cle = c => c.map(x => x.toFixed(7)).join();

/** Met bout à bout les tronçons qui se touchent. */
function coudre(troncons) {
  const restes = [...troncons];
  const fils = [];
  while (restes.length) {
    let fil = restes.shift();
    for (let i = 0; i < restes.length; i++) {
      const x = restes[i];
      const envers = x.toReversed();
      if (cle(x[0]) === cle(fil.at(-1))) fil = [...fil, ...x.slice(1)];
      else if (cle(envers[0]) === cle(fil.at(-1))) fil = [...fil, ...envers.slice(1)];
      else if (cle(x.at(-1)) === cle(fil[0])) fil = [...x, ...fil.slice(1)];
      else if (cle(envers.at(-1)) === cle(fil[0])) fil = [...envers, ...fil.slice(1)];
      else continue;
      restes.splice(i, 1);
      i = -1; // le fil a changé de bout : on reprend depuis le début
    }
    fils.push(fil);
  }
  return fils;
}

/** Regroupe les morceaux proches. Deux rues homonymes éloignées restent séparées. */
function grouper(fils) {
  const groupes = [];
  for (const fil of fils) {
    const touche = g => g.some(f => f.some(a => fil.some(b => ecart(a, b) < 500)));
    const voisins = groupes.filter(touche);
    for (const g of voisins) groupes.splice(groupes.indexOf(g), 1);
    groupes.push([fil, ...voisins.flat()]);
  }
  return groupes;
}

/** Point situé sur la rue, à mi-longueur. */
function milieu(fil) {
  let reste = longueur(fil) / 2;
  for (let i = 1; i < fil.length; i++) {
    const d = ecart(fil[i - 1], fil[i]);
    if (d >= reste && d > 0)
      return [0, 1].map(k => +(fil[i - 1][k] + ((fil[i][k] - fil[i - 1][k]) * reste) / d).toFixed(5));
    reste -= d;
  }
  return fil[0];
}

const genre = n => (/^(place|rond)/i.test(n) ? 'Carrefour' : /^(pont|viaduc)/i.test(n) ? 'Pont' : 'Rue');

/** À partir des tronçons { nom, rang, ligne } : les lignes à étiqueter et l'index de recherche. */
export function assemblerRues(troncons) {
  const parNom = Map.groupBy(
    troncons.map(t => ({ ...t, nom: nomRue(t.nom) })).filter(t => t.nom),
    t => t.nom.toLowerCase(),
  );
  const lignes = [];
  const index = [];
  for (const groupe of parNom.values()) {
    const { nom } = groupe[0];
    const rang = Math.max(...groupe.map(t => t.rang));
    const fils = coudre(groupe.map(t => t.ligne));
    for (const ligne of fils) lignes.push({ nom, rang, ligne });
    for (const g of grouper(fils)) {
      const principal = g.toSorted((a, b) => longueur(b) - longueur(a))[0];
      index.push({ nom, genre: genre(nom), p: rang >= 3 ? 4 : rang === 2 ? 3 : 2, c: milieu(principal) });
    }
  }
  return { lignes, index: index.sort((a, b) => b.p - a.p || a.nom.localeCompare(b.nom, 'fr')) };
}

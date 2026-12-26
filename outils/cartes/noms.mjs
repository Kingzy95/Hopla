// Remet au propre les noms saisis dans OpenStreetMap.

// « CENTRE DE SANTÉ » devient « Centre de Santé » ; les sigles isolés restent intacts.
export const lisible = s =>
  (s.match(/\p{Lu}{5,}/gu) ?? []).length < 2
    ? s
    : s
        .replace(/\p{Lu}{3,}/gu, m => m[0] + m.slice(1).toLowerCase())
        .replace(/ (DE|DU|LA|LE|ET|Des|Les)(?= )/g, m => m.toLowerCase());

const VOIE =
  /^(rue|ruelle|avenue|boulevard|route|autoroute|allée|impasse|place|rond[- ]point|chemin|pont|viaduc|voie|quai|corniche)\b/i;

/** Nom de rue corrigé, ou null quand ce n'en est pas un (code de relevé, saisie de test). */
export function nomRue(brut) {
  const n = lisible(brut.trim().replace(/\s+/g, ' '))
    .replace(/^av(e)?\.? /i, 'Avenue ')
    .replace(/^(bd|bld|blvd|boulvard)\.? /i, 'Boulevard ')
    .replace(/^ron[dt][- ]?point/i, 'Rond-Point')
    .replace(/^Rue(?=\p{Lu})/u, 'Rue ')
    .slice(0, 70);
  if (VOIE.test(n)) return n[0].toUpperCase() + n.slice(1);
  const douteux = /^\p{Ll}/u.test(n) || /^R[ .].*\d/.test(n) || /^(hotel|hôtel|r[ée]sidence)\b/i.test(n);
  return douteux || n.length < 3 ? null : n;
}

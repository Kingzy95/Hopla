// Icônes et logo.
const TRACES = {
  marche: 'M4 10h16l-2 10H6zM8 10l3-6M16 10l-3-6',
  sante: 'M9 3h6v6h6v6h-6v6H9v-6H3V9h6z',
  ecole: 'M2 9l10-5 10 5-10 5zM6 11v5q6 4 12 0v-5',
  avion: 'M12 3v18M12 8l9 6M12 8l-9 6M12 18l4 3M12 18l-4 3',
  quartier: 'M3 21V10l6-4v15M9 21V3l12 5v13M13 10h.01M17 11h.01M13 14h.01M17 15h.01',
  pin: 'M12 21s7-6 7-12a7 7 0 10-14 0c0 6 7 12 7 12M12 9h.01',
  rue: 'M8 3L4 21M16 3l4 18M12 4v3M12 11v3M12 18v3',
  bus: 'M5 4h14v13H5zM5 11h14M8 17v3M16 17v3M8 14h.01M16 14h.01',
  cible: 'M12 2v4M12 18v4M2 12h4M18 12h4M18 12a6 6 0 11-12 0 6 6 0 0112 0',
  swap: 'M7 4v15M3 15l4 4 4-4M17 20V5M13 9l4-4 4 4',
  table: 'M6 3v8M9 3v8M6 8h3M7.500 11v10M17 3c-3 2-3 8 0 9v9',
};
export const ico = k =>
  `<svg class="l" viewBox="0 0 24 24" width="22" aria-hidden="true"><path d="${TRACES[k] ?? TRACES.pin}"/></svg>`;
/** Famille d'un lieu : décide de son icône et de sa couleur sur la carte. */
export const famille = g =>
  /March|Commerc|Superm/.test(g)
    ? 'marche'
    : /Hôpital|Clinique|Pharma|santé/.test(g)
      ? 'sante'
      : /cole|Univ|lycée/.test(g)
        ? 'ecole'
        : /port$/.test(g)
          ? 'avion'
          : /Arrêt|Gare/.test(g)
            ? 'bus'
            : /^Rue$|Carrefour|Pont/.test(g)
              ? 'rue'
              : /Quartier/.test(g)
                ? 'quartier'
                : /Rest|Bar|Café|nuit/.test(g)
                  ? 'table'
                  : 'pin';
export const icoGenre = g => ico(famille(g));
export const logo = `<span class="logo"><svg width="34" height="22" viewBox="0 0 34 22" aria-hidden="true"><path d="M5 17Q17-9 29 17" fill="none" stroke="var(--hot)" stroke-width="5" stroke-linecap="round"/><circle cx="5" cy="17" r="5" fill="var(--ink)"/><rect x="24" y="12" width="10" height="10" rx="3" fill="var(--ink)"/></svg>Hopla</span>`;

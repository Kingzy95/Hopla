// Réglages de la recherche de chauffeur et des durées.
/** OSRM suppose une circulation fluide : on allonge les durées. */
export const FACTEUR_CIRCULATION = 1.5;
export const DUREE_OFFRE_MS = 12_000;
export const RELANCE_MS = 13_000; // toujours > DUREE_OFFRE_MS
export const ESSAIS_MAX = 8;
export const RAYON_KM = 6;
export const AGE_MINIMUM = 18;

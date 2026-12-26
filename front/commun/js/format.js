// Mise en forme des prix, distances et durées.
export const fcfa = n => `${Number(n).toLocaleString('fr-FR')} FCFA`;
export const dist = m =>
  m < 950
    ? `${Math.max(10, Math.round(m / 10) * 10)} m`
    : `${(m / 1000).toLocaleString('fr-FR', { maximumFractionDigits: 1 })} km`;
export const mins = s => `${Math.max(1, Math.round(s / 60))} min`;

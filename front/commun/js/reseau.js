// Bandeau « Réseau coupé ».
let alerte;
export const reseau = ok => {
  if (!alerte) {
    alerte = document.createElement('div');
    alerte.id = 'net';
    alerte.role = 'status';
    alerte.hidden = true;
    document.body.append(alerte);
  }
  alerte.textContent = 'Réseau coupé, on réessaie';
  alerte.hidden = ok;
};

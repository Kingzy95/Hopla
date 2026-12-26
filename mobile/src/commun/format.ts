// Mise en forme des prix, distances, durées et dates.
export const nombre = (n: number) => String(Math.abs(Math.round(n))).replace(/\B(?=(\d{3})+$)/g, '\u202f');
export const fcfa = (n: number) => `${nombre(n)} FCFA`;
export const signe = (n: number) => `${n < 0 ? '−' : '+'} ${nombre(n)}`;
export const distance = (m: number) =>
  m < 950
    ? `${Math.max(10, Math.round(m / 10) * 10)} m`
    : `${(m / 1000).toFixed(1).replace(/\.0$/, '').replace('.', ',')} km`;
export const minutes = (s: number) => `${Math.max(1, Math.round(s / 60))} min`;
export const note = (n: number) => String(n).replace('.', ',');
export const telephone = (t: string) => t.replace(/^(\d{2})(\d{3})(\d{2})(\d{2})$/, '$1 $2 $3 $4');
const deux = (n: number) => String(n).padStart(2, '0');
export const heure = (d: string) => {
  const x = new Date(d);
  return `${x.getHours()} h ${deux(x.getMinutes())}`;
};
const MOIS = 'janv. févr. mars avr. mai juin juil. août sept. oct. nov. déc.'.split(' ');
export const jour = (d: string) => {
  const x = new Date(d);
  const minuit = (t: Date) => new Date(t.getFullYear(), t.getMonth(), t.getDate()).getTime();
  const ecart = Math.round((minuit(new Date()) - minuit(x)) / 86_400_000);
  return ecart === 0 ? 'Aujourd’hui' : ecart === 1 ? 'Hier' : `${x.getDate()} ${MOIS[x.getMonth()]}`;
};

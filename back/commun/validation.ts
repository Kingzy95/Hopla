// Contrôle des valeurs reçues.
import { Erreur } from './erreur.ts';
import { AGE_MINIMUM } from './reglages.ts';

export const uuid = (x: unknown): string => {
  if (typeof x !== 'string' || !/^[0-9a-f-]{36}$/i.test(x))
    throw new Erreur(400, 'identifiant', 'Identifiant invalide.');
  return x;
};
export const texte = (x: unknown, max: number) =>
  typeof x === 'string' ? x.trim().replace(/\s+/g, ' ').slice(0, max) : '';

/** Prénom ou nom de famille : des lettres, avec espaces, traits d'union et apostrophes. */
export const nomPropre = (x: unknown, champ: 'prenom' | 'nom'): string => {
  const t = texte(x, 40);
  if (!/^\p{L}[\p{L}\p{M} '’.-]+$/u.test(t))
    throw new Erreur(422, champ, champ === 'prenom' ? 'Indiquez votre prénom.' : 'Indiquez votre nom.');
  return t;
};

/** Date de naissance AAAA-MM-JJ d'une personne assez âgée. */
export const naissance = (x: unknown): string => {
  const t = typeof x === 'string' ? x : '';
  const d = new Date(`${t}T00:00:00Z`);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(t) || Number.isNaN(d.getTime()) || d.toISOString().slice(0, 10) !== t)
    throw new Erreur(422, 'naissance', 'Date de naissance incorrecte.');
  const limite = (ans: number) => {
    const j = new Date();
    j.setUTCFullYear(j.getUTCFullYear() - ans);
    return j;
  };
  if (d < limite(110)) throw new Erreur(422, 'naissance', 'Date de naissance incorrecte.');
  if (d > limite(AGE_MINIMUM))
    throw new Erreur(403, 'age', `Hopla est réservé aux personnes de ${AGE_MINIMUM} ans et plus.`);
  return t;
};
export const montant = (x: unknown, mini: number, maxi: number): number => {
  if (!Number.isInteger(x) || (x as number) < mini || (x as number) > maxi)
    throw new Erreur(
      422,
      'montant',
      `Montant entre ${mini.toLocaleString('fr-FR')} et ${maxi.toLocaleString('fr-FR')} FCFA.`,
    );
  return x as number;
};

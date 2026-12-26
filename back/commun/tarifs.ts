// Véhicules, prix, commission et moyens de paiement.
export type IdVehicule = 'moto' | 'hop' | 'confort' | 'tribu';
export type Paiement = 'especes' | 'mtn' | 'airtel';

/** Prix d'un taxi de Brazzaville : 1 000 F au minimum, puis selon la distance et la durée. */
const TAXI = { prise: 500, km: 175, min: 20, mini: 1000 };
const MOTO = { prise: 200, km: 100, min: 10, mini: 500 };

/** `plus` : ce que Hopla ajoute au prix du taxi, en francs CFA. */
export const VEHICULES: Record<IdVehicule, { nom: string; detail: string; base: typeof TAXI; plus: number }> =
  {
    moto: { nom: 'Hop Moto', detail: '1 place, casque fourni', base: MOTO, plus: 0 },
    hop: { nom: 'Hop Taxi', detail: '4 places', base: TAXI, plus: 500 },
    confort: { nom: 'Hop Confort', detail: '4 places, climatisée', base: TAXI, plus: 1000 },
    tribu: { nom: 'Hop Tribu', detail: '6 places', base: TAXI, plus: 1500 },
  };
export const PAIEMENTS: Record<Paiement, string> = {
  especes: 'Espèces',
  mtn: 'MTN MoMo',
  airtel: 'Airtel Money',
};

/** Part de Hopla sur chaque course. 0 pour un lancement sans commission. */
export const TAUX_COMMISSION = 0.15;
export const commission = (prix: number): number => Math.round(prix * TAUX_COMMISSION);

/** Solde prépayé du chauffeur, en francs CFA. */
export const SOLDE = { offert: 1000, rechargeMin: 200, rechargeMax: 10_000, retraitMin: 200 };

export const prix = (v: IdVehicule, metres: number, secondes: number): number => {
  const { base: t, plus } = VEHICULES[v];
  const p = t.prise + (metres / 1000) * t.km + (secondes / 60) * t.min;
  return Math.max(t.mini, Math.ceil(p / 50) * 50) + plus;
};

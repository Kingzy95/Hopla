/** Erreur prévue : son message est montré à l'utilisateur. */
export class Erreur extends Error {
  statut: number;
  code: string;
  constructor(statut: number, code: string, message: string) {
    super(message);
    this.statut = statut;
    this.code = code;
  }
}

export const COMPTE_BLOQUE = 'Ce compte est bloqué. Contactez l’équipe Hopla.';

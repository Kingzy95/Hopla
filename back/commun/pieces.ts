// Documents demandés à un chauffeur avant sa première course.
import type { IdVehicule } from './tarifs.ts';

export const PIECES = {
  identite: 'Pièce d’identité',
  permis: 'Permis de conduire',
  carte_grise: 'Carte grise',
  assurance: 'Assurance',
  photo: 'Photo de vous',
  casque: 'Photo des casques',
};
export type Piece = keyof typeof PIECES;

export const piecesPour = (v: IdVehicule): Piece[] =>
  (Object.keys(PIECES) as Piece[]).filter(p => p !== 'casque' || v === 'moto');

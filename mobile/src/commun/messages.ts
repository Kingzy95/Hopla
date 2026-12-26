// Conversation de la course en cours, pour les deux rôles.
import { create } from 'zustand';
import { appelDe } from './session';
import type { Message, Role } from './types';

type Conversation = { course: string | null; liste: Message[]; nonLus: number; ouverte: boolean };
const VIDE: Conversation = { course: null, liste: [], nonLus: 0, ouverte: false };
export const useMessages = create<Conversation>(() => VIDE);

const ajouter = (liste: Message[], m: Message) =>
  liste.some(x => x.id === m.id) ? liste : [...liste, m].sort((a, b) => a.id - b.id);

export async function chargerMessages(role: Role, course: string) {
  if (useMessages.getState().course !== course) useMessages.setState({ ...VIDE, course });
  const { messages } = await appelDe<{ messages: Message[] }>(role, `/api/courses/${course}/messages`);
  if (useMessages.getState().course === course) useMessages.setState({ liste: messages });
}
export function recevoirMessage(role: Role, course: string, m: Message) {
  useMessages.setState(s => {
    const meme = s.course === course;
    const nonLus = meme ? s.nonLus : 0;
    return {
      course,
      liste: ajouter(meme ? s.liste : [], m),
      nonLus: s.ouverte || m.de === role ? nonLus : nonLus + 1,
    };
  });
}
export async function envoyerMessage(role: Role, course: string, texte: string) {
  const r = await appelDe<{ message: Message }>(role, `/api/courses/${course}/messages`, { texte });
  recevoirMessage(role, course, r.message);
}
export const ouvrirMessages = (ouverte: boolean) =>
  useMessages.setState(ouverte ? { ouverte, nonLus: 0 } : { ouverte });
export const viderMessages = () => useMessages.setState(VIDE);

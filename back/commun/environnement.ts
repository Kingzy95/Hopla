/** Lit une variable d'environnement, et s'arrête net si elle manque. */
export const env = (k: string, d?: string): string => {
  const v = process.env[k] ?? d;
  if (v === undefined || v === '') throw new Error(`Variable d'environnement manquante : ${k}`);
  return v;
};

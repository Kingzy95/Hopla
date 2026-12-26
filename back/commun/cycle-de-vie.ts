// Démarrage patient et arrêt propre.
/** Réessaie une connexion tant que l'infrastructure démarre. */
export async function patienter<T>(nom: string, f: () => Promise<T>): Promise<T> {
  for (let i = 0; ; i++) {
    try {
      return await f();
    } catch (e: any) {
      if (i > 40) throw e;
      console.log(`${nom} pas prêt, nouvel essai : ${e.message}`);
      await new Promise(r => setTimeout(r, 1500));
    }
  }
}
export function arretPropre(f: () => Promise<unknown>): void {
  for (const s of ['SIGTERM', 'SIGINT'])
    process.once(s, () => {
      setTimeout(() => process.exit(0), 4000).unref();
      void f().finally(() => process.exit(0));
    });
}

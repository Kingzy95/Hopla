// Appels à la passerelle.
const pause = ms => new Promise(r => setTimeout(r, ms));

/** `insister` : seulement pour les demandes qu'on peut renvoyer sans risque. */
export async function api(chemin, corps, { jeton, insister = corps === undefined } = {}) {
  for (let i = 0; ; i++) {
    let r;
    try {
      r = await fetch(chemin, {
        method: corps === undefined ? 'GET' : 'POST',
        headers: {
          'content-type': 'application/json',
          ...(jeton ? { authorization: `Bearer ${jeton}` } : {}),
        },
        body: corps === undefined ? undefined : JSON.stringify(corps),
        signal: AbortSignal.timeout(12000),
      });
    } catch {
      r = null;
    }
    if (r && r.status !== 503) {
      const j = await r.json().catch(() => ({}));
      if (r.ok) return j;
      throw Object.assign(new Error(j.message || 'Problème de notre côté. Réessayez.'), {
        code: j.erreur,
        statut: r.status,
      });
    }
    if (!insister || i >= 4)
      throw Object.assign(new Error('Pas de réseau. Vérifiez votre connexion puis réessayez.'), {
        code: 'reseau',
      });
    await pause(600 * 2 ** i);
  }
}

// Connexion par numéro de téléphone et code.
import { createHash, randomInt } from 'node:crypto';
import { appel } from '../../commun/appel.ts';
import { env } from '../../commun/environnement.ts';
import { Erreur } from '../../commun/erreur.ts';
import { type Session, signer, verifier } from '../../commun/jetons.ts';
import type { Routes } from '../../commun/serveur.ts';
import { PAIEMENTS, SOLDE, VEHICULES } from '../../commun/tarifs.ts';
import { naissance, nomPropre, texte } from '../../commun/validation.ts';
import { VILLES } from '../../commun/villes.ts';
import { COMPTES, DEMO, PORTS_CHAUFFEUR } from '../contexte.ts';
import { adresse, compterEssai, limiterPartout, utiliserCode } from '../partage.ts';
import { session } from '../securite.ts';

const telephone = (x: unknown): string => {
  const t = String(x ?? '')
    .replace(/[\s.\-()]/g, '')
    .replace(/^(\+|00)242/, '');
  if (!/^0[456]\d{7}$/.test(t))
    throw new Erreur(422, 'telephone', 'Numéro congolais attendu : 9 chiffres, par exemple 06 123 45 67.');
  return t;
};

type Role = Session['role'];
const DUREE_SESSION = 30 * 86_400_000;
const ouvrir = (u: any) => ({
  jeton: signer(
    'session',
    { id: u.id, role: u.role, ville: u.ville, ...(u.vehicule ? { vehicule: u.vehicule } : {}) },
    DUREE_SESSION,
  ),
  utilisateur: {
    id: u.id,
    role: u.role,
    telephone: u.telephone,
    prenom: u.prenom ?? u.nom.split(' ')[0],
    nom: u.nom,
    ville: u.ville,
    vehicule: u.vehicule,
    modele: u.modele,
    plaque: u.plaque,
    statut: u.statut,
  },
});

/** Première connexion : l'identité est demandée une seule fois. */
async function inscrire(tel: string, role: Role, c: any) {
  const identite = {
    prenom: nomPropre(c.prenom, 'prenom'),
    nom: nomPropre(c.nom, 'nom'),
    naissance: naissance(c.naissance),
  };
  if (!Object.hasOwn(VILLES, c.ville))
    throw new Erreur(422, 'ville', 'Choisissez Brazzaville ou Pointe-Noire.');
  const v =
    role === 'chauffeur'
      ? {
          vehicule: c.vehicule,
          modele: texte(c.modele, 40),
          plaque: texte(c.plaque, 14).toUpperCase(),
          gilet: c.vehicule === 'moto' ? texte(c.gilet, 12) : '',
        }
      : null;
  if (v && (!Object.hasOwn(VEHICULES, v.vehicule) || !v.modele || !v.plaque))
    throw new Erreur(422, 'vehicule', 'Complétez le véhicule : type, modèle et plaque.');
  const robot = DEMO && c.robot === true;
  if (v?.vehicule === 'moto' && !v.gilet && !robot)
    throw new Erreur(422, 'gilet', 'Indiquez le numéro de votre gilet.');
  const { utilisateur } = await appel(`${COMPTES}/utilisateurs`, {
    telephone: tel,
    role,
    ...identite,
    ville: c.ville,
    ...v,
    robot,
  });
  return ouvrir(utilisateur);
}

export const routesConnexion: Routes = {
  'GET /api/config': () => ({
    villes: VILLES,
    vehicules: VEHICULES,
    paiements: PAIEMENTS,
    portsChauffeur: PORTS_CHAUFFEUR,
    solde: SOLDE,
    demo: DEMO,
  }),
  'POST /api/connexion/code': async r => {
    const tel = telephone(r.corps.telephone);
    await limiterPartout(`ip:${adresse(r)}`, DEMO ? 400 : 10, DEMO ? 40 : 0.1);
    await limiterPartout(`tel:${tel}`, DEMO ? 30 : 4, 0.05);
    const code = String(randomInt(100000, 1000000));
    const sel = randomInt(1e12).toString(36);
    const empreinte = createHash('sha256')
      .update(`${sel}${code}${env('SECRET')}`)
      .digest('base64url');
    return { defi: signer('defi', { tel, sel, empreinte }, 300_000), ...(DEMO ? { codeDemo: code } : {}) }; // SMS simulé : aucun opérateur branché
  },
  'POST /api/connexion': async ({ corps: c }) => {
    const d = verifier<{ tel: string; sel: string; empreinte: string }>('defi', c.defi);
    if (!d) throw new Erreur(410, 'code_expire', 'Code expiré. Demandez-en un autre.');
    const trop = new Erreur(429, 'trop_essais', 'Trop d’essais. Demandez un autre code.');
    if ((await compterEssai(d.empreinte, d.exp)) > 5) throw trop;
    if (
      createHash('sha256')
        .update(`${d.sel}${String(c.code)}${env('SECRET')}`)
        .digest('base64url') !== d.empreinte
    )
      throw new Erreur(422, 'code', 'Code incorrect.');
    if (!(await utiliserCode(d.empreinte, d.exp))) throw trop;
    const role: Role = c.role === 'chauffeur' ? 'chauffeur' : 'passager';
    const { utilisateur: u } = await appel(`${COMPTES}/utilisateurs/connexion`, { telephone: d.tel, role });
    if (u) return ouvrir(u);
    if (c.prenom !== undefined) return inscrire(d.tel, role, c);
    return { nouveau: true, inscription: signer('inscription', { tel: d.tel, role }, 20 * 60_000) };
  },
  'POST /api/inscription': ({ corps: c }) => {
    const i = verifier<{ tel: string; role: Role }>('inscription', c.inscription);
    if (!i) throw new Erreur(410, 'code_expire', 'Trop de temps a passé. Demandez un autre code.');
    return inscrire(i.tel, i.role, c);
  },
  'POST /api/ville': async r => {
    const u = session(r, 'passager');
    if (!Object.hasOwn(VILLES, r.corps.ville))
      throw new Erreur(422, 'ville', 'Choisissez Brazzaville ou Pointe-Noire.');
    await appel(`${COMPTES}/utilisateurs/${u.id}/ville`, { ville: r.corps.ville });
    return { jeton: signer('session', { id: u.id, role: u.role, ville: r.corps.ville }, DUREE_SESSION) };
  },
};

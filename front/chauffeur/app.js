// Démarrage de l'application chauffeur : connexion, carte, flux en direct et écoute de l'écran.
import { api } from '../commun/js/api.js';
import { creerCarte } from '../commun/js/carte/carte.js';
import { connexion } from '../commun/js/connexion.js';
import { $ } from '../commun/js/dom.js';
import { flux } from '../commun/js/flux.js';
import { ico } from '../commun/js/icones.js';
import { ACTIONS } from './actions.js';
import { dessiner, viser, voir } from './affichage.js';
import { decompter, recu, synchroniser } from './course.js';
import { etat, souvenir } from './etat.js';
import { avancerVoiture, position, suivreGps } from './position.js';

const panel = $('#panel');
$('#rec').innerHTML = ico('cible');
$('#rec').onclick = () => viser();

async function entrer() {
  const ville = etat.moi.utilisateur.ville;
  etat.carte?.detruire();
  etat.carte = await creerCarte($('#map'), ville, p => {
    if (!etat.simule || etat.course || etat.offre) return;
    etat.pos = p;
    dessiner();
    viser(false);
    position();
  });
  etat.pos = etat.config.villes[ville].centre;
  voir();
  etat.lien = flux(
    etat.config.portsChauffeur.map(
      p => `${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.hostname}:${p}`,
    ),
    etat.moi.jeton,
    recu,
    synchroniser,
  );
  etat.veille = setInterval(() => {
    if (etat.course) synchroniser();
  }, 15000);
}

panel.addEventListener('click', e => {
  const d = e.target.closest('button')?.dataset.do;
  if (d && etat.moi) ACTIONS[d]();
});
panel.addEventListener('change', e => {
  if (e.target.id === 'mode') {
    etat.simule = e.target.value === '1';
    suivreGps();
  }
});

setInterval(avancerVoiture, 200);
setInterval(decompter, 200);
setInterval(() => {
  if (!etat.route?.roule) position();
}, 4000);

etat.config = await api('/api/config');
if (etat.moi?.jeton) entrer();
else {
  creerCarte($('#map'), 'brazzaville').then(c => {
    if (etat.carte) c.detruire();
    else etat.carte = c;
  });
  connexion(panel, 'chauffeur', etat.config, r => {
    etat.moi = r;
    souvenir.ecrire(r);
    entrer();
  });
}

// Démarrage de l'application passager : connexion, carte, flux en direct et écoute de l'écran.
import { api } from '../commun/js/api.js';
import { creerCarte } from '../commun/js/carte/carte.js';
import { connexion } from '../commun/js/connexion.js';
import { $ } from '../commun/js/dom.js';
import { flux } from '../commun/js/flux.js';
import { ico } from '../commun/js/icones.js';
import { ACTIONS } from './actions.js';
import { viser, voir } from './affichage.js';
import { recu, synchroniser } from './course.js';
import { etat, FINIS, souvenir } from './etat.js';
import { lieux, poser, toucher, trouves } from './lieux.js';
import { appel } from './session.js';

const panel = $('#panel');
$('#rec').innerHTML = ico('cible');
$('#rec').onclick = () => viser();

async function entrer() {
  const ville = etat.moi.utilisateur.ville;
  etat.carte?.detruire();
  etat.carte = await creerCarte($('#map'), ville, toucher);
  const c = etat.config.villes[ville].centre;
  if (!etat.depart) etat.depart = await appel(`/api/lieux/proche?p=${c}`).catch(() => null);
  voir('accueil');
  etat.lien = flux(
    [`${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}/api/flux`],
    etat.moi.jeton,
    recu,
    synchroniser,
  );
  etat.rafraichir = setInterval(() => {
    if (etat.course && !FINIS.includes(etat.course.statut)) synchroniser();
  }, 15000);
}

panel.addEventListener('click', e => {
  const b = e.target.closest('button');
  if (!b || !etat.moi) return;
  const d = b.dataset;
  if (d.do) ACTIONS[d.do]();
  else if (d.lieu) {
    if (etat.ecran === 'accueil') etat.champ = 'arrivee';
    poser(trouves[+d.lieu]);
  } else if (d.pay) {
    etat.repere = $('#rep').value;
    etat.paiement = d.pay;
    voir('choix', true);
    $(`[data-pay=${d.pay}]`).focus();
  } else if (d.note) {
    etat.note = +d.note;
    voir('terminee', true);
    $(`[data-note="${d.note}"]`).focus();
  }
});
panel.addEventListener('change', e => {
  if (e.target.name === 'veh') {
    etat.repere = $('#rep').value;
    etat.vehicule = e.target.value;
    voir('choix', true);
    $(`#veh-${etat.vehicule}`).focus();
  }
});
panel.addEventListener('focusin', e => {
  if (e.target.id === 'qd') etat.champ = 'depart';
  if (e.target.id === 'qa') etat.champ = 'arrivee';
});
let frappe;
panel.addEventListener('input', e => {
  if (/^q[da]$/.test(e.target.id)) {
    clearTimeout(frappe);
    frappe = setTimeout(() => lieux(e.target.value), 180);
  }
});
panel.addEventListener('keydown', e => {
  if (e.key === 'Enter' && /^q[da]$/.test(e.target.id) && trouves[0]) poser(trouves[0]);
});

etat.config = await api('/api/config');
if (etat.moi?.jeton) entrer();
else {
  creerCarte($('#map'), 'brazzaville').then(c => {
    if (etat.carte) c.detruire();
    else etat.carte = c;
  });
  connexion(panel, 'passager', etat.config, r => {
    etat.moi = r;
    souvenir.ecrire(r);
    entrer();
  });
}

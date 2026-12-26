// Écrans du chauffeur : chaque fonction renvoie le HTML d'un écran. Pour retoucher les textes, c'est ici.
import { esc } from '../commun/js/dom.js';
import { dist, fcfa, mins } from '../commun/js/format.js';
import { logo } from '../commun/js/icones.js';
import { profil } from '../commun/js/vehicules.js';
import { etat } from './etat.js';

const erreur = () => /* HTML */ `
  <p class="err" id="err" role="alert">${esc(etat.err)}</p>
`;
const trajet = c => /* HTML */ `
  <div class="ends">
    <div>
      <i class="a"></i>
      <span>${esc(c.depart.nom)}</span>
    </div>
    <div>
      <i class="b"></i>
      <span>${esc(c.arrivee.nom)}</span>
    </div>
  </div>
`;
const repere = c =>
  c.repere
    ? /* HTML */ `
        <p>
          <b>Repère :</b>
          ${esc(c.repere)}
        </p>
      `
    : '';
const client = c => /* HTML */ `
  <p>
    <b>${esc(c.passager.nom)}</b>
    <a href="tel:+242${esc(c.passager.telephone)}">+242 ${esc(c.passager.telephone)}</a>
  </p>
  ${repere(c)}
`;
const consigne = () => /* HTML */ `
  <p id="cons" class="dim" aria-live="off"></p>
`;
const rouler = t =>
  etat.simule
    ? /* HTML */ `
        <button class="alt" data-do="rouler" style="margin-bottom:10px">
          ${etat.route?.roule ? 'Arrêter la voiture' : t}
        </button>
      `
    : '';

const enLigne = () => /* HTML */ `
  <p id="attente">
    <b>En ligne.</b>
    Les offres arrivent ici.
  </p>
  <div class="bar seek"><div></div></div>
  <button class="alt" data-do="pause">Se mettre en pause</button>
`;
const horsLigne = () => /* HTML */ `
  <button class="go" data-do="ligne"><span>Passer en ligne</span></button>
`;

export const ECRANS = {
  repos: () => {
    const g = etat.compte?.gains ?? { courses: 0, total: 0, especes: 0 };
    return /* HTML */ `
      <header>
        ${logo}
        <b>Chauffeur</b>
      </header>
      <p class="dim" style="margin:0">Gagné aujourd’hui</p>
      <div class="big">${fcfa(g.total)}</div>
      <p class="dim">
        ${g.courses} course${g.courses > 1 ? 's' : ''}, dont ${fcfa(g.especes)} en
        espèces${etat.compte?.note ? `. Note ${String(etat.compte.note).replace('.', ',')} sur 5` : ''}
      </p>
      <div class="drv" style="grid-template-columns:92px minmax(0,1fr)">
        ${profil(etat.moi.utilisateur.vehicule)}
        <div>
          <b>${esc(etat.moi.utilisateur.modele)}</b>
          <br />
          <span class="plate">${esc(etat.moi.utilisateur.plaque)}</span>
        </div>
      </div>
      ${erreur()}${etat.enLigne ? enLigne() : horsLigne()}
      <label class="champ" for="mode" style="margin-top:12px">
        Ma position
        <select id="mode">
          <option value="1" ${etat.simule ? 'selected' : ''}>Simulée, je touche la carte</option>
          <option value="0" ${etat.simule ? '' : 'selected'}>GPS de cet appareil</option>
        </select>
      </label>
      <button class="link" data-do="sortir">Quitter</button>
    `;
  },
  offre: () => {
    const o = etat.offre;
    return /* HTML */ `
      <div class="bar" style="height:14px"><div id="reste" style="width:100%"></div></div>
      <h1 tabindex="-1">${fcfa(o.prix)}</h1>
      <p>
        <b>${etat.config.paiements[o.paiement]}.</b>
        Client à ${dist(o.distance)}, trajet de ${dist(o.metres)}, ${mins(o.secondes)}.
      </p>
      ${trajet(o)}${repere(o)}${erreur()}
      <button class="go" data-do="accepter">
        <span>Accepter</span>
        <span id="sec"></span>
      </button>
      <div style="margin-top:10px"><button class="alt" data-do="refuser">Refuser</button></div>
    `;
  },
  acceptee: c => /* HTML */ `
    <h1 tabindex="-1">Allez chercher ${esc(c.passager.nom)}</h1>
    ${consigne()}${trajet(c)}${client(c)}${erreur()}${rouler('Rouler vers le client')}
    <button class="go" data-do="arrivee">
      <span>Je suis arrivé</span>
    </button>
    <div style="margin-top:10px">
      <button class="alt" data-do="abandonner">
        ${etat.sur ? 'Confirmer : laisser la course' : 'Laisser la course'}
      </button>
    </div>
  `,
  arrivee: c => /* HTML */ `
    <h1 tabindex="-1">Demandez le code</h1>
    ${client(c)}
    <form id="fc">
      <label class="champ" for="pin">
        Code du passager, 4 chiffres
        <input
          class="code"
          id="pin"
          inputmode="numeric"
          maxlength="4"
          autocomplete="off"
          value="${esc(etat.code)}"
        />
      </label>
      ${erreur()}
      <button class="go"><span>Démarrer la course</span></button>
    </form>
    <div style="margin-top:10px">
      <button class="alt" data-do="abandonner">
        ${etat.sur ? 'Confirmer : laisser la course' : 'Le client ne vient pas'}
      </button>
    </div>
  `,
  en_route: c => /* HTML */ `
    <h1 tabindex="-1">Vers ${esc(c.arrivee.nom)}</h1>
    ${consigne()}
    <p class="dim">${fcfa(c.prix)}, ${etat.config.paiements[c.paiement]}</p>
    ${erreur()}${rouler('Rouler vers l’arrivée')}
    <button class="go" data-do="fin">
      <span>Terminer la course</span>
    </button>
  `,
  fin: () => /* HTML */ `
    <h1 tabindex="-1">${etat.fin.paiement === 'especes' ? 'Encaissez' : 'Course payée'}</h1>
    <div class="big">${fcfa(etat.fin.prix)}</div>
    <p>
      ${etat.fin.paiement === 'especes' ? `En espèces, auprès de ${esc(etat.fin.passager.nom)}.` : `${etat.config.paiements[etat.fin.paiement]} simulé, reçu ${esc(etat.fin.recu)}. Aucun argent n’a circulé.`}
    </p>
    <button class="go" data-do="suite">
      <span>${etat.fin.paiement === 'especes' ? 'Argent reçu' : 'Continuer'}</span>
    </button>
  `,
};
export const ecran = () =>
  etat.fin ? 'fin' : etat.course ? etat.course.statut : etat.offre ? 'offre' : 'repos';

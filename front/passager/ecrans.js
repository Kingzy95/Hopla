// Écrans du passager : chaque fonction renvoie le HTML d'un écran. Pour retoucher les textes, c'est ici.
import { esc } from '../commun/js/dom.js';
import { dist, fcfa, mins } from '../commun/js/format.js';
import { ico, icoGenre, logo } from '../commun/js/icones.js';
import { profil } from '../commun/js/vehicules.js';
import { autreVille, etat } from './etat.js';

export const ligne = (l, i) => /* HTML */ `
  <button class="row" data-lieu="${i}">
    <span class="ic">${icoGenre(l.genre)}</span>
    <span>
      <b>${esc(l.nom)}</b>
      <small>${esc([l.genre, l.quartier].filter(Boolean).join(', '))}</small>
    </span>
  </button>
`;
const telephone = h => /* HTML */ `
  Téléphone :
  <a href="tel:+242${esc(h.telephone)}">+242 ${esc(h.telephone)}</a>
`;
const fiche = c => /* HTML */ `
  <div class="drv">
    <div class="av" aria-hidden="true">${esc(c.chauffeur.nom[0])}</div>
    <div>
      <b>${esc(c.chauffeur.nom)}</b>
      <small>
        ${c.chauffeur.note ? `${String(c.chauffeur.note).replace('.', ',')} sur 5` : 'Pas encore noté'}
      </small>
      <br />
      <small>${esc(c.chauffeur.modele)}</small>
      <br />
      <span class="plate">${esc(c.chauffeur.plaque)}</span>
    </div>
    ${profil(c.vehicule)}
  </div>
  <p>
    <small>${c.chauffeur.robot ? 'Chauffeur robot, pour les essais' : telephone(c.chauffeur)}</small>
  </p>
`;
const erreur = () => /* HTML */ `
  <p class="err" id="err" role="alert">${esc(etat.err)}</p>
`;
const annuler = () => /* HTML */ `
  <button class="alt" data-do="annuler">${etat.sur ? 'Confirmer l’annulation' : 'Annuler'}</button>
`;
const bouts = () => /* HTML */ `
  <div class="ends">
    <button data-do="depart">
      <i class="a"></i>
      <span>${esc(etat.depart?.nom ?? 'Choisir le départ')}</span>
    </button>
    <button data-do="arrivee">
      <i class="b"></i>
      <span class="${etat.arrivee ? '' : 'dim'}">
        ${esc(etat.arrivee?.nom ?? 'Chercher une destination')}
      </span>
    </button>
  </div>
`;

export const ECRANS = {
  accueil: () => /* HTML */ `
    <header>
      ${logo}
      <button class="link" data-do="historique">Mes courses</button>
    </header>
    <h1 tabindex="-1">On va où ?</h1>
    ${bouts()}${erreur()}
    <div id="res"></div>
    <header style="margin:8px 0 0">
      <button class="link" data-do="ville">Aller à ${esc(autreVille()[1].nom)}</button>
      <button class="link" data-do="sortir">Quitter</button>
    </header>
    <p class="note">Version d’essai. Tarifs d’exemple, aucun paiement réel.</p>
  `,
  recherche: () => /* HTML */ `
    <header>
      <button class="link" data-do="accueil">Retour</button>
      <button class="link" data-do="ici">Ma position</button>
    </header>
    <div class="ends">
      <label for="qd">
        <i class="a"></i>
        <input
          id="qd"
          autocomplete="off"
          placeholder="Départ"
          aria-label="Départ"
          value="${esc(etat.depart?.nom)}"
        />
      </label>
      <label for="qa">
        <i class="b"></i>
        <input
          id="qa"
          autocomplete="off"
          placeholder="Destination"
          aria-label="Destination"
          value="${esc(etat.arrivee?.nom)}"
        />
      </label>
    </div>
    <p class="note" style="margin:0 0 4px">Rue, marché, quartier… ou touchez la carte.</p>
    ${erreur()}
    <div id="res"></div>
  `,
  choix: () => {
    const e = etat.est;
    return /* HTML */ `
      <header>
        <button class="link" data-do="accueil">Retour</button>
        <small>${dist(e.metres)}, environ ${mins(e.secondes)}</small>
      </header>
      <div class="trip">
        ${bouts()}
        <button class="sq" data-do="inverser" aria-label="Inverser départ et destination">
          ${ico('swap')}
        </button>
      </div>
      <div class="cars" role="radiogroup" aria-label="Véhicule">
        ${Object.entries(etat.config.vehicules)
          .map(
            ([k, v]) => /* HTML */ `
              <label>
                <input
                  type="radio"
                  name="veh"
                  id="veh-${k}"
                  value="${k}"
                  ${k === etat.vehicule ? 'checked' : ''}
                />
                ${profil(k)}
                <span>
                  <b>${v.nom}</b>
                  <small>${v.detail}</small>
                </span>
                <b>${fcfa(e.prix[k])}</b>
              </label>
            `,
          )
          .join('')}
      </div>
      <label class="champ" for="rep" style="margin-top:10px">
        Repère pour vous trouver
        <input
          id="rep"
          maxlength="160"
          placeholder="Portail bleu, face à la pharmacie"
          value="${esc(etat.repere)}"
        />
      </label>
      <div class="chips" role="group" aria-label="Paiement">
        ${Object.entries(etat.config.paiements)
          .map(
            ([k, n]) => /* HTML */ `
              <button data-pay="${k}" aria-pressed="${k === etat.paiement}">${n}</button>
            `,
          )
          .join('')}
      </div>
      ${erreur()}
      <button class="go fixe" data-do="commander" ${etat.occupe ? 'disabled' : ''}>
        <span>Commander ${etat.config.vehicules[etat.vehicule].nom}</span>
        <span>${fcfa(e.prix[etat.vehicule])}</span>
      </button>
    `;
  },
  recherche_chauffeur: c => /* HTML */ `
    <h1 tabindex="-1">On cherche un chauffeur</h1>
    <p class="dim">Départ : ${esc(c.depart.nom)}. Chaque chauffeur a 12 secondes pour répondre.</p>
    <div class="bar seek"><div></div></div>
    ${erreur()}${annuler()}
  `,
  acceptee: c => /* HTML */ `
    <h1 tabindex="-1" id="loin" data-titre="${esc(c.chauffeur.nom)} arrive">
      ${esc(c.chauffeur.nom)} arrive
    </h1>
    ${fiche(c)}
    <div class="code-pin">
      <span>
        Code à donner
        <br />
        <small>avant de partir</small>
      </span>
      <strong>${c.code}</strong>
    </div>
    ${erreur()}${annuler()}
  `,
  arrivee: c => /* HTML */ `
    <h1 tabindex="-1">${esc(c.chauffeur.nom)} est là</h1>
    <p class="dim">Vérifiez la plaque, puis donnez le code.</p>
    ${fiche(c)}
    <div class="code-pin">
      <span>Votre code</span>
      <strong>${c.code}</strong>
    </div>
    ${erreur()}
    <button class="go" data-do="abord"><span>Je suis à bord</span></button>
    <div style="margin-top:10px">${annuler()}</div>
  `,
  en_route: c => /* HTML */ `
    <h1 tabindex="-1" id="loin" data-titre="En route">En route</h1>
    <div class="ends">
      <div>
        <i class="b"></i>
        <span>${esc(c.arrivee.nom)}</span>
      </div>
    </div>
    ${fiche(c)}${erreur()}
  `,
  terminee: c => /* HTML */ `
    <h1 tabindex="-1">Vous y êtes</h1>
    <dl>
      <dt>${etat.config.vehicules[c.vehicule].nom}, ${dist(c.metres)}</dt>
      <dd>${fcfa(c.prix)}</dd>
      <dt>Paiement</dt>
      <dd>${etat.config.paiements[c.paiement]}</dd>
      <dt class="t">Total</dt>
      <dd class="t">${fcfa(c.prix)}</dd>
    </dl>
    <p class="dim">
      ${c.paiement === 'especes' ? 'À remettre au chauffeur en espèces.' : `Paiement simulé, reçu ${esc(c.recu)}. Aucun argent débité.`}
    </p>
    <b>Comment était la course avec ${esc(c.chauffeur.nom)} ?</b>
    <div class="stars">
      ${[1, 2, 3, 4, 5]
        .map(
          i => /* HTML */ `
            <button
              class="${i <= etat.note ? 'on' : ''}"
              data-note="${i}"
              aria-label="${i} sur 5"
              aria-pressed="${i === etat.note}"
            >
              <svg viewBox="0 0 24 24">
                <path
                  d="M12 2l3 6.500 7 .9-5.200 4.800 1.400 7L12 17.700 5.800 21.200l1.400-7L2 9.400l7-.9z"
                />
              </svg>
            </button>
          `,
        )
        .join('')}
    </div>
    ${erreur()}
    <button class="go" data-do="finir"><span>Terminer</span></button>
  `,
  sans_chauffeur: () => /* HTML */ `
    <h1 tabindex="-1">Aucun chauffeur libre</h1>
    <p>Personne n’a pu prendre la course. Réessayez dans quelques minutes ou changez de véhicule.</p>
    <button class="go" data-do="reessayer"><span>Réessayer</span></button>
  `,
  historique: () => /* HTML */ `
    <header><button class="link" data-do="accueil">Retour</button></header>
    <h1 tabindex="-1">Mes courses</h1>
    ${
      etat.hist.length
        ? etat.hist
            .map(
              h => /* HTML */ `
                <div class="row">
                  <span class="ic">${ico('pin')}</span>
                  <span>
                    <b>${esc(h.arrivee.nom)}</b>
                    <small>
                      ${new Date(h.termineeLe).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' })},
                      ${etat.config.villes[h.ville].nom}
                    </small>
                  </span>
                  <b>${fcfa(h.prix)}</b>
                </div>
              `,
            )
            .join('')
        : '<p class="dim">Rien pour l’instant. Votre première course apparaîtra ici.</p>'
    }
  `,
};

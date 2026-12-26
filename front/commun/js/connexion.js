// Écran de connexion, commun au passager et au chauffeur.
import { api } from './api.js';
import { $, esc } from './dom.js';
import { logo } from './icones.js';

export function connexion(panel, role, config, entree) {
  let defi = '';
  let demo = '';
  let tel = '';
  const ch = role === 'chauffeur';
  const etape1 = () => {
    panel.innerHTML = /* HTML */ `
      <header>${logo}${ch ? '<b>Chauffeur</b>' : ''}</header>
      <h1 tabindex="-1">${ch ? 'Roulez avec Hopla' : 'Une course à Brazzaville ou Pointe-Noire'}</h1>
      <form id="f1">
        <label class="champ" for="tel">
          Numéro de téléphone
          <input
            id="tel"
            type="tel"
            inputmode="tel"
            autocomplete="tel-national"
            placeholder="06 123 45 67"
            value="${esc(tel)}"
            required
          />
        </label>
        <p class="err" id="err" role="alert"></p>
        <button class="go"><span>Recevoir le code</span></button>
      </form>
      <p class="note">Version d’essai : aucun SMS n’est envoyé, le code s’affiche ici.</p>
    `;
    $('#f1').onsubmit = envoi(async () => {
      tel = $('#tel').value;
      const r = await api('/api/connexion/code', { telephone: tel });
      defi = r.defi;
      demo = r.codeDemo ?? '';
      etape2();
    });
  };
  const envoi = f => async e => {
    e.preventDefault();
    const b = e.target.querySelector('.go');
    b.disabled = true;
    $('#err').textContent = '';
    try {
      await f();
    } catch (x) {
      $('#err').textContent = x.message;
      if (x.code === 'code_expire' || x.code === 'trop_essais') setTimeout(etape1, 1800);
    } finally {
      b.disabled = false;
    }
  };
  const etape2 = () => {
    panel.innerHTML = /* HTML */ `
      <header>
        <button class="link" id="ret">Retour</button>
        ${ch ? '<b>Chauffeur</b>' : ''}
      </header>
      <h1 tabindex="-1">Votre code</h1>
      <form id="f2">
        <label class="champ" for="cod">
          Code à 6 chiffres
          <input
            class="code"
            id="cod"
            inputmode="numeric"
            maxlength="6"
            autocomplete="one-time-code"
            value="${esc(demo)}"
            required
          />
        </label>
        <p class="err" id="err" role="alert"></p>
        <button class="go"><span>Continuer</span></button>
      </form>
    `;
    $('#ret').onclick = etape1;
    $('#cod').focus();
    $('#f2').onsubmit = envoi(async () => {
      const r = await api('/api/connexion', { defi, code: $('#cod').value.trim(), role });
      if (r.nouveau) etape3(r.inscription);
      else entree(r);
    });
  };
  /** Première connexion seulement : identité, ville et véhicule. */
  const etape3 = inscription => {
    const options = (liste, choisi) =>
      Object.entries(liste)
        .map(
          ([k, v]) => /* HTML */ `
            <option value="${k}" ${k === choisi ? 'selected' : ''}>${v.nom}</option>
          `,
        )
        .join('');
    panel.innerHTML = /* HTML */ `
      <header>${logo}${ch ? '<b>Chauffeur</b>' : ''}</header>
      <h1 tabindex="-1">Créez votre compte</h1>
      <form id="f3">
        <label class="champ" for="prenom">
          Prénom
          <input id="prenom" autocomplete="given-name" maxlength="40" required />
        </label>
        <label class="champ" for="nom">
          Nom
          <input id="nom" autocomplete="family-name" maxlength="40" required />
        </label>
        <label class="champ" for="nai">
          Date de naissance
          <input id="nai" type="date" autocomplete="bday" required />
        </label>
        <label class="champ" for="vil">
          Ville
          <select id="vil">
            ${options(config.villes)}
          </select>
        </label>
        ${
          ch
            ? /* HTML */ `
                <label class="champ" for="veh">
                  Type de véhicule
                  <select id="veh">
                    ${options(config.vehicules, 'hop')}
                  </select>
                </label>
                <label class="champ" for="mod">
                  Modèle et couleur
                  <input id="mod" maxlength="40" placeholder="Toyota Corolla verte" required />
                </label>
                <label class="champ" for="pla">
                  Plaque
                  <input id="pla" maxlength="14" autocapitalize="characters" required />
                </label>
                <label class="champ" for="gil">
                  Numéro de gilet, pour une moto
                  <input id="gil" maxlength="12" />
                </label>
              `
            : ''
        }
        <p class="err" id="err" role="alert"></p>
        <button class="go"><span>Créer mon compte</span></button>
      </form>
    `;
    $('#prenom').focus();
    $('#f3').onsubmit = envoi(async () => {
      entree(
        await api('/api/inscription', {
          inscription,
          prenom: $('#prenom').value,
          nom: $('#nom').value,
          naissance: $('#nai').value,
          ville: $('#vil').value,
          ...(ch
            ? {
                vehicule: $('#veh').value,
                modele: $('#mod').value,
                plaque: $('#pla').value,
                gilet: $('#gil').value,
              }
            : {}),
        }),
      );
    });
  };
  etape1();
}

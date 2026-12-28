// La porte de fin d'étage (solo) : une question, un appui long, et la porte s'ouvre sur l'étage suivant.
import { animate } from 'motion/mini';
import { ETAGES } from '../data/etages.js';
import { ECRANS, ACCUEIL } from '../data/application.js';
import { insecables } from './texte.js';
import { appuiLong } from './appui-long.js';

const esc = s => String(s).replace(/[&<>"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));

const BATTANTS = '<div class="po-battant g"></div><div class="po-battant d"></div>', TROP_COURT = 'Garde le doigt appuyé jusqu’au bout.';

export function creerPorte({ stage, reduced, inviter = () => true }){
  const root = document.createElement('div'); root.id = 'porte'; root.className = 'ecran'; root.hidden = true;
  root.setAttribute('role', 'dialog'); root.setAttribute('aria-modal', 'true'); root.setAttribute('aria-labelledby', 'po-titre');
  document.body.appendChild(root);
  root.addEventListener('keydown', e => e.stopPropagation()); // les raccourcis du jeu restent hors de l'écran

  function ouvrir(index, reponses){
    return new Promise(resolve => {
      const E = ETAGES[index], rep = {};
      const options = g => typeof g.options === 'function' ? g.options(reponses) : g.options;
      E.groupes.forEach(g => rep[g.id] = g.texte ? '' : []);
      root.innerHTML = insecables(`${BATTANTS}<div class="po-scene"><form class="po-corps">
        <p class="po-etage"><i style="background:${E.couleur}"></i>${E.nom}, porte ${index + 1} sur 6</p>
        <h2 id="po-titre" tabindex="-1">${E.question}</h2>
        ${E.groupes.map(g => g.texte
          ? `<label class="po-groupe"><span>${g.titre}</span><textarea data-g="${g.id}" maxlength="280" rows="2"></textarea></label>`
          : `<fieldset class="po-groupe"><legend>${g.titre}</legend><div class="po-choix">${options(g).map(o => `<button type="button" aria-pressed="false" data-g="${g.id}" data-v="${esc(o.id)}">${esc(o.label)}</button>`).join('')}</div></fieldset>`).join('')}
        </form><div class="po-pied"><p class="po-aide" aria-live="polite"></p><button type="button" class="po-tenir" aria-describedby="po-aide"><span>Maintiens pour ouvrir la porte</span></button></div></div>`);
      const tenir = root.querySelector('.po-tenir'), aide = root.querySelector('.po-aide'); aide.id = 'po-aide';
      const manque = () => E.groupes.find(g => rep[g.id].length < g.min);
      const phrase = g => g.texte ? 'Écris une phrase pour continuer.' : g.min > 1 ? `Choisis ${g.min} réponses pour continuer.` : `Il manque une réponse : ${g.titre.split(',')[0].replace(/ \?$/, '').toLowerCase()}.`;
      const verifier = () => { const m = manque(); tenir.setAttribute('aria-disabled', String(!!m)); aide.textContent = m ? phrase(m) : ''; };
      root.querySelectorAll('.po-choix button').forEach(b => b.onclick = () => {
        const g = E.groupes.find(x => x.id === b.dataset.g), v = b.dataset.v, l = rep[g.id], i = l.indexOf(v);
        if (i >= 0) l.splice(i, 1); else { if (l.length >= g.max) l.shift(); l.push(v); } // un choix de trop remplace le plus ancien
        root.querySelectorAll(`button[data-g="${g.id}"]`).forEach(x => x.setAttribute('aria-pressed', String(l.includes(x.dataset.v)))); verifier(); });
      root.querySelectorAll('textarea').forEach(t => t.oninput = () => { rep[t.dataset.g] = t.value.trim(); verifier(); });
      root.querySelector('form').onsubmit = e => e.preventDefault();
      verifier();
      montrer();
      appuiLong(tenir, () => franchir(index, 'Ta réponse est gardée pour ton bilan.', () => resolve(rep)), () => { aide.textContent = TROP_COURT; });
    });
  }

  // Dans l'application : la porte s'ouvre quand la mission y est faite. verifier() demande au compte et rend les six portes.
  function mission(index, verifier){
    return new Promise(resolve => {
      const E = ETAGES[index], ecran = ECRANS[E.id];
      const cadre = (corps, pied) => { root.innerHTML = insecables(`${BATTANTS}<div class="po-scene"><div class="po-corps"><p class="po-etage"><i style="background:${E.couleur}"></i>${E.nom}, porte ${index + 1} sur 6</p>
        <h2 id="po-titre" tabindex="-1">${E.question}</h2>${corps}</div><div class="po-pied"><p class="po-aide" id="po-aide" aria-live="polite"></p>${pied}</div></div>`); };
      const pied = `<a class="po-suite" href="${ecran.href}">Aller à « ${ecran.nom} »</a><div class="po-liens"><button type="button" data-verifier>C’est fait, vérifier</button><a href="${ACCUEIL}">Revenir plus tard</a></div>`;
      async function essayer(){
        let porte = null, statut = 0; try { porte = (await verifier()).find(x => x.etape === E.id); } catch (e){ statut = e.statut || -1; }
        if (!porte) cadre(`<p class="po-texte">${statut === 401 || statut === 403 ? 'Tu n’es plus connecté à ton compte. Reviens à l’accueil pour te reconnecter : ton pion t’attendra ici.' : 'Ton compte ne répond pas. Vérifie ta connexion, puis réessaie.'}</p>`,
          `<button type="button" class="po-suite" data-verifier>Réessayer</button><div class="po-liens"><a href="${ACCUEIL}">Revenir à l’accueil</a></div>`);
        else { const ouverte = !!porte.ouverteLe;
          cadre(`<div class="po-mission"><p>${ouverte ? 'Ta mission est faite.' : 'Ta mission, dans l’application :'}</p><ul>${porte.conditions.map(c => `<li class="${c.fait || ouverte ? 'fait' : ''}"><span>${esc(c.libelle)}</span><small>${c.fait || ouverte ? 'C’est fait' : c.requis > 1 ? `${c.valeur} sur ${c.requis}` : 'À faire'}</small></li>`).join('')}</ul></div>`,
            ouverte ? '<button type="button" class="po-tenir" aria-describedby="po-aide"><span>Maintiens pour ouvrir la porte</span></button>' : pied);
          if (ouverte) appuiLong(root.querySelector('.po-tenir'), () => franchir(index, 'Ce que tu as fait est gardé dans ton compte.', resolve), () => { root.querySelector('.po-aide').textContent = TROP_COURT; }); }
        const v = root.querySelector('[data-verifier]');
        if (v) v.onclick = async () => { v.disabled = true; await essayer(); if (root.querySelector('[data-verifier]')) root.querySelector('.po-aide').textContent = 'Il manque encore quelque chose.'; root.querySelector('h2').focus({ preventScroll:true }); };
      }
      essayer().then(montrer);
    });
  }

  function montrer(){
    root.hidden = false; stage.inert = true; document.body.classList.add('ecran-ouvert');
    root.querySelector('.po-scene').scrollTop = 0; root.querySelector('h2').focus({ preventScroll:true });
    if (!reduced.on) animate(root.querySelector('.po-corps'), { opacity:[0, 1] }, { duration:.35 });
  }

  // la porte s'ouvre : l'invitation d'Arbre de Vie, puis les deux battants s'écartent sur l'arbre
  function franchir(index, garde, suite){
    const E = ETAGES[index], corps = root.querySelector('.po-scene'), suivant = ETAGES[index + 1];
    const partir = async () => {
      root.classList.add('ouverte');
      if (!reduced.on){ const o = { duration:.9, ease:[.7, 0, .2, 1] };
        await Promise.all([animate(root.querySelector('.po-battant.g'), { transform:['translateX(0)', 'translateX(-101%)'] }, o), animate(root.querySelector('.po-battant.d'), { transform:['translateX(0)', 'translateX(101%)'] }, o)]); }
      root.hidden = true; root.classList.remove('ouverte'); root.innerHTML = ''; stage.inert = false; document.body.classList.remove('ecran-ouvert'); suite();
    };
    if (!E.invitation) return partir();
    corps.innerHTML = insecables(`<div class="po-corps po-gagne"><p class="po-etage"><i style="background:${suivant.couleur}"></i>Étage suivant : ${suivant.nom}</p><h2 tabindex="-1">La porte s’ouvre.</h2>
      <p class="po-texte">${garde}</p>${inviter() ? `<p class="po-invite">${ECRANS[E.id].invitation || E.invitation} <span>Arbre de Vie le propose. Tu pourras le montrer à tes parents à la fin.</span></p>` : ''}</div>
      <div class="po-pied"><button type="button" class="po-suite">Monter d’un étage</button></div>`);
    corps.querySelector('h2').focus({ preventScroll:true }); corps.querySelector('.po-suite').onclick = e => { e.currentTarget.disabled = true; partir(); };
  }
  return { ouvrir, mission };
}

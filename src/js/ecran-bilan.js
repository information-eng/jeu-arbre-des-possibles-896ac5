// L'écran de fin : l'arbre des réponses (solo), puis ce que la partie a laissé, puis l'invitation adressée aux parents.
import { animate } from 'motion/mini';
import { PRESTATIONS, CONTACT } from '../data/etages.js';
import { construireBilan } from './bilan.js';
import { ACCUEIL } from '../data/application.js';
import { insecables } from './texte.js';
import { bouquet, VERTS, DORES } from './feuillage.js';

const virgules = s => String(s).replace(/ — /g, ', '); // les textes des cartes, comme à l'écran du jeu
const esc = s => String(s).replace(/[&<>"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const pluriel = (n, mot) => `${n} ${mot}${n > 1 ? 's' : ''}`;

// l'arbre se lit du sommet (le plan) aux racines (les goûts)
const arbre = etages => `<ol class="bi-arbre" reversed>${etages.slice().reverse().map((e, i) => `<li class="${i % 2 ? 'gauche' : 'droite'}">
    <svg class="bi-feuilles" viewBox="0 0 120 100" aria-hidden="true">${bouquet(i * 3 + 1, i ? VERTS : DORES)}</svg>
    <div class="bi-txt"><p class="bi-etage">${esc(e.nom)}</p><h3>${esc(e.titre)}</h3><p class="bi-fort">${e.fort.map(f => `<span>${esc(f)}</span>`).join(' ')}</p>${e.detail ? `<p class="bi-detail">${esc(e.detail)}</p>` : ''}${e.citation ? `<p class="bi-citation">« ${esc(e.citation)} »</p>` : ''}</div></li>`).join('')}</ol>`;

const metiers = l => `<ul>${l.map(m => `<li><b>${esc(m.metier[0].toUpperCase() + m.metier.slice(1))}</b><span>${m.univers ? esc(m.univers) + ', avec ' : 'Avec '}${esc(m.qui.split(',')[0])}</span></li>`).join('')}</ul>`;

function restes(b){
  const blocs = [];
  if (b.metiersOui.length) blocs.push(`<section><h3>Les métiers qui m’ont parlé</h3>${metiers(b.metiersOui)}</section>`);
  if (b.metiersPeutEtre.length) blocs.push(`<section><h3>Peut-être, à creuser</h3>${metiers(b.metiersPeutEtre)}</section>`);
  if (b.notes.length) blocs.push(`<section><h3>Ce que j’ai écrit</h3><dl>${b.notes.map(n => `<div><dt>${esc(n.sujet)}</dt><dd>${esc(n.note)}</dd></div>`).join('')}</dl></section>`);
  if (b.retenir.length) blocs.push(`<section><h3>À retenir des quiz</h3><p class="bi-detail">${pluriel(b.quiz.bons, 'bonne réponse').replace(/bonne réponses/, 'bonnes réponses')} sur ${b.quiz.total}. Voici le reste.</p><dl>${b.retenir.map(r => `<div><dt>${esc(virgules(r.question))}</dt><dd>${esc(virgules(r.reponse))}</dd></div>`).join('')}</dl></section>`);
  return blocs.length ? `<div class="bi-restes">${blocs.join('')}</div>` : '';
}

export function creerEcranBilan({ stage, reduced, inviter = () => true }){
  const root = document.createElement('div'); root.id = 'bilan'; root.className = 'ecran'; root.hidden = true;
  root.setAttribute('role', 'dialog'); root.setAttribute('aria-modal', 'true'); root.setAttribute('aria-labelledby', 'bi-titre'); document.body.appendChild(root);
  root.addEventListener('keydown', e => e.stopPropagation());

  function afficher(joueurs, solo, compte, courant = 0){
    const p = joueurs[courant], b = construireBilan(p, compte?.arbre), vide = !b.metiersOui.length && !b.metiersPeutEtre.length && !b.notes.length && !b.retenir.length;
    const titre = solo ? (p.nomme ? `${esc(p.name)}, voici ton arbre.` : 'Voici ton arbre.') : 'Tout le monde est au sommet.';
    const mail = `mailto:${CONTACT.mail}?subject=${encodeURIComponent(CONTACT.objet)}&body=${encodeURIComponent(CONTACT.message)}`;
    root.innerHTML = insecables(`<div class="bi-page"><header><h2 id="bi-titre" tabindex="-1">${titre}</h2>
        <p>${compte ? 'Il reprend ce que tu as fait dans le jeu et dans l’application. Ce n’est pas un test : à toi de le faire évoluer.' : solo ? 'Il reprend tes réponses dans le jeu. Ce n’est pas un test : à toi de le faire évoluer.' : 'Chaque bilan reprend les réponses données pendant la partie.'}</p></header>
      ${solo ? '' : `<div class="bi-joueurs" role="group" aria-label="Choisir un bilan">${joueurs.map((q, k) => `<button type="button" aria-pressed="${k === courant}" data-k="${k}">${esc(q.name)}</button>`).join('')}</div>`}
      ${solo && b.etages.length ? arbre(b.etages) : ''}
      ${restes(b)}
      ${!solo && vide ? `<p class="bi-vide">${esc(p.name)} n’a rien noté pendant cette partie.</p>` : ''}
      ${solo ? '' : '<p class="bi-seul">Pour faire pousser ton propre arbre, relance le jeu en choisissant « Seul ».</p>'}
      <div class="bi-actions"><button type="button" class="bi-imprimer">Imprimer ou garder en PDF</button><button type="button" class="bi-rejouer">Nouvelle partie</button></div>
      <p class="bi-detail bi-alerte" aria-live="polite">${compte ? compte.enregistre() ? `Ton arbre est enregistré dans ton compte. <a href="${ACCUEIL}">Retour à l’accueil</a>` : 'La connexion est perdue : garde ton bilan en PDF avant de quitter cette page.' : 'Rien n’est enregistré : garde ton bilan avant de quitter cette page.'}</p></div>
      ${inviter() ? `<section class="bi-parents"><div><h2>Pour tes parents</h2><p>Ce jeu ouvre des pistes. Arbre de Vie peut accompagner la suite.</p>
        <ul>${PRESTATIONS.map(x => `<li><b>${x.nom}</b><span>${x.pour}</span></li>`).join('')}</ul>
        <a class="bi-contact" href="${mail}">Écrire à Arbre de Vie</a><p class="bi-adresse">${CONTACT.mail}</p></div></section>` : ''}`);
    root.querySelectorAll('.bi-joueurs button').forEach(x => x.onclick = () => { afficher(joueurs, solo, compte, +x.dataset.k); root.querySelector(`[data-k="${x.dataset.k}"]`).focus(); });
    root.querySelector('.bi-imprimer').onclick = () => print();
    const rejouer = root.querySelector('.bi-rejouer');
    rejouer.onclick = () => { if (rejouer.dataset.sur) return compte ? compte.recommencer() : location.reload(); rejouer.dataset.sur = 1; rejouer.textContent = compte ? 'Repartir des racines, en gardant mes réponses' : 'Effacer ce bilan et rejouer'; };
  }
  return { ouvrir(joueurs, solo, compte = null){
    afficher(joueurs, solo, compte); root.hidden = false; stage.inert = true; document.body.classList.add('ecran-ouvert'); root.scrollTop = 0; root.querySelector('h2').focus({ preventScroll:true });
    // l'arbre pousse une fois, des racines au sommet ; les textes sont lisibles tout de suite
    if (solo && !reduced.on){ const f = [...root.querySelectorAll('.bi-feuilles')].reverse();
      f.forEach((el, i) => animate(el, { transform:['scale(0)', 'scale(1)'] }, { duration:.5, delay:.15 + i*.16, ease:[.2, 1.3, .4, 1] })); }
  } };
}

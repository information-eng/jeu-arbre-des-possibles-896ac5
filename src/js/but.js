// Avant le premier dé, en solo : le but du jeu en trois dessins, et rien d'autre.
import { insecables } from './texte.js';

const T = 'stroke="#1a1a1a" stroke-width="5" stroke-linejoin="round" stroke-linecap="round"';
const ETAPES = [
  ['Lance le dé', 'Ton pion grimpe dans l’arbre.', `<rect x="16" y="16" width="68" height="68" rx="16" fill="#fff" ${T}/><g fill="#1a1a1a"><circle cx="35" cy="35" r="7"/><circle cx="65" cy="65" r="7"/><circle cx="50" cy="50" r="7"/></g>`],
  ['Ouvre la porte', 'Il y en a une par étage, avec une petite mission.', `<path d="M20 90V44a30 30 0 0 1 60 0v46z" fill="#fff" ${T}/><path d="M50 16v74" ${T}/><circle cx="62" cy="58" r="5" fill="#1a1a1a"/>`],
  ['Atteins le sommet', 'Tu repars avec tes forces, tes métiers, tes études et ton plan.', `<path d="M22 88V14" ${T}/><path d="M22 18h58l-14 18 14 18H22z" fill="#fff" ${T}/>`]
];
export function montrerBut({ stage }){
  return new Promise(resolve => {
    const root = document.createElement('div'); root.id = 'but'; root.className = 'ecran';
    root.setAttribute('role', 'dialog'); root.setAttribute('aria-modal', 'true'); root.setAttribute('aria-labelledby', 'but-titre');
    root.innerHTML = insecables(`<div class="but-corps"><h2 id="but-titre" tabindex="-1">Six étages, six portes, un sommet.</h2>
      <ol>${ETAPES.map(([t, d, s]) => `<li><svg viewBox="0 0 100 100" aria-hidden="true">${s}</svg><div><b>${t}</b><span>${d}</span></div></li>`).join('')}</ol>
      <button type="button" class="po-suite">C’est parti</button></div>`);
    document.body.appendChild(root); stage.inert = true; document.body.classList.add('ecran-ouvert');
    root.addEventListener('keydown', e => e.stopPropagation());
    root.querySelector('h2').focus({ preventScroll:true });
    root.querySelector('button').onclick = () => { root.remove(); stage.inert = false; document.body.classList.remove('ecran-ouvert'); resolve(); };
  });
}

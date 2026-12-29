// En haut de l'écran : les six étages de l'arbre sur une seule ligne, du pied au sommet. Coché : porte ouverte. Orange : étage en cours.
import { animate } from 'motion/mini';
import { ETAGES } from '../data/etages.js';

const COCHE = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 13l5 5 9-11" fill="none" stroke="currentColor" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"/></svg>';

export function creerRuban({ hud, aller }){
  const nav = document.createElement('nav'); nav.id = 'ruban'; nav.setAttribute('aria-label', 'Ton ascension, étage par étage'); hud.prepend(nav);
  nav.innerHTML = ETAGES.map((e, i) => `<button type="button" data-e="${i}"><i></i></button>`).join('');
  nav.onclick = e => { const b = e.target.closest('button'); if (b) aller(+b.dataset.e); };
  let avant = '';
  // portes : les étages ouverts en solo ; null à plusieurs, où seul l'étage du joueur compte. pousse : l'étage qui vient de s'ouvrir.
  function montrer(portes, etage, pousse = -1){
    const cle = [portes ? [...portes].sort().join() : '-', etage].join('/'); if (cle === avant) return; avant = cle;
    nav.querySelectorAll('button').forEach((b, i) => {
      const fait = portes ? portes.has(i) : i < etage, ici = !fait && i === (portes ? ETAGES.findIndex((_, k) => !portes.has(k)) : etage);
      b.firstChild.innerHTML = fait ? COCHE : String(i + 1);
      b.className = fait ? 'fait' : ici ? 'ici' : ''; b.setAttribute('aria-label', `Étage ${i + 1}, ${ETAGES[i].nom}, ${fait ? 'porte ouverte' : ici ? 'étage en cours' : 'à venir'}`);
      if (i === pousse && !matchMedia('(prefers-reduced-motion: reduce)').matches) animate(b.firstChild, { transform:['scale(.4)', 'scale(1)'] }, { duration:.6, ease:[.2, 1.6, .4, 1] });
    });
  }
  return { montrer };
}

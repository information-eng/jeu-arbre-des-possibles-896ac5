// « Ton arbre » pendant la partie : six feuillages en haut de l'écran. Pâle à venir, orange pour l'étage en cours, vert et chargé de fruits une fois la porte ouverte.
import { animate } from 'motion/mini';
import { ETAGES } from '../data/etages.js';
import { bouquet, VERTS, DORES } from './feuillage.js';

const PALES = ['#cfc4b6', '#d9cfc2', '#e2d9ce', '#eae3da', '#f1ece5'];
const FRUITS = '<g fill="#f38f30"><circle cx="34" cy="60" r="7"/><circle cx="66" cy="34" r="7"/><circle cx="88" cy="66" r="7"/></g>';

export function creerRuban({ hud, aller }){
  const nav = document.createElement('nav'); nav.id = 'ruban'; nav.setAttribute('aria-label', 'Ton arbre, étage par étage'); hud.prepend(nav);
  nav.innerHTML = ETAGES.map((e, i) => `<button type="button" data-e="${i}"><svg viewBox="0 0 120 100" aria-hidden="true"></svg></button>`).join('');
  nav.onclick = e => { const b = e.target.closest('button'); if (b) aller(+b.dataset.e); };
  let avant = '';
  // portes : les étages ouverts en solo ; null à plusieurs, où seul l'étage du joueur compte. pousse : l'étage qui vient de s'ouvrir.
  function montrer(portes, etage, pousse = -1){
    const cle = [portes ? [...portes].sort().join() : '-', etage].join('/'); if (cle === avant) return; avant = cle;
    nav.querySelectorAll('button').forEach((b, i) => {
      const fait = portes ? portes.has(i) : i < etage, ici = !fait && i === (portes ? ETAGES.findIndex((_, k) => !portes.has(k)) : etage);
      b.firstChild.innerHTML = bouquet(i*3 + 1, fait ? VERTS : ici ? DORES : PALES) + (fait ? FRUITS : '');
      b.className = fait ? 'fait' : ici ? 'ici' : ''; b.setAttribute('aria-label', `${ETAGES[i].nom}, ${fait ? 'porte ouverte' : ici ? 'étage en cours' : 'à venir'}`);
      if (i === pousse && !matchMedia('(prefers-reduced-motion: reduce)').matches) animate(b.firstChild, { transform:['scale(.4)', 'scale(1)'] }, { duration:.7, ease:[.2, 1.6, .4, 1] });
    });
  }
  return { montrer };
}

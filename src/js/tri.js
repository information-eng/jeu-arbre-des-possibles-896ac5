// Trier des métiers à la porte : une carte à la fois, au doigt ou avec les deux boutons.
import { animate } from 'motion/mini';

const esc = s => String(s).replace(/[&<>"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const SEUIL = 80;

// groupe : { id, cartes:[{ id, label, detail }], min } ; min = nombre de métiers à trier. fini(oui, non) est appelé une seule fois.
export function creerTri({ hote, groupe, reduced, chaque = () => {}, fini }){
  const oui = [], non = []; let k = 0, bloque = false;
  hote.innerHTML = `<p class="tri-compte" aria-live="polite"></p><div class="tri-pile"></div>
    <div class="tri-choix"><button type="button" data-tri="non">Pas pour moi</button><button type="button" data-tri="oui">Ça m’attire</button></div>`;
  const pile = hote.querySelector('.tri-pile'), compte = hote.querySelector('.tri-compte');
  const carte = c => c ? `<b>${esc(c.label)}</b><span>${esc(c.detail || '')}</span>` : '';
  function poser(){
    compte.textContent = `Métier ${k + 1} sur ${groupe.min}`;
    pile.innerHTML = `${k + 1 < groupe.min ? '<div class="tri-carte dessous" aria-hidden="true"></div>' : ''}<div class="tri-carte dessus">${carte(groupe.cartes[k])}</div>`;
    const el = pile.querySelector('.dessus'); let x0 = null, dx = 0;
    el.onpointerdown = e => { if (bloque) return; x0 = e.clientX; dx = 0; el.setPointerCapture(e.pointerId); };
    el.onpointermove = e => { if (x0 === null) return; dx = e.clientX - x0; el.style.transform = `translateX(${dx}px) rotate(${dx/22}deg)`; el.dataset.vers = dx > SEUIL/2 ? 'oui' : dx < -SEUIL/2 ? 'non' : ''; };
    el.onpointerup = el.onpointercancel = () => { if (x0 === null) return; x0 = null; if (Math.abs(dx) > SEUIL) return ranger(dx > 0, dx); el.style.transform = ''; el.dataset.vers = ''; };
  }
  async function ranger(aime, dx = 0){
    if (bloque) return; bloque = true;
    const el = pile.querySelector('.dessus'), but = (aime ? 1 : -1) * 420; el.dataset.vers = aime ? 'oui' : 'non';
    (aime ? oui : non).push(groupe.cartes[k].id); k++; chaque(oui, non);
    if (!reduced.on) await animate(el, { transform:[`translateX(${dx}px) rotate(${dx/22}deg)`, `translateX(${but}px) rotate(${but/22}deg)`], opacity:[1, 0] }, { duration:.24 });
    bloque = false;
    if (k >= groupe.min) return fini(oui, non);
    poser();
  }
  hote.querySelectorAll('[data-tri]').forEach(b => b.onclick = () => ranger(b.dataset.tri === 'oui'));
  poser();
}

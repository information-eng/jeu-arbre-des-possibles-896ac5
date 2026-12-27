// Bouton « appui long » : 700 ms au doigt ou à la souris. Au clavier et au lecteur d'écran, une simple validation suffit.
const DUREE = 700;
export function appuiLong(bouton, valider, trop_court){
  let debut = 0, raf = 0, fini = false;
  const remplir = u => bouton.style.setProperty('--p', u);
  const finir = () => { if (fini) return; fini = true; cancelAnimationFrame(raf); debut = 0; remplir(1); valider(); };
  const pas = now => { const u = Math.min(1, (now - debut) / DUREE); remplir(u); if (u >= 1) finir(); else raf = requestAnimationFrame(pas); };
  const lacher = () => { if (!debut || fini) return; cancelAnimationFrame(raf); debut = 0; remplir(0); trop_court(); };
  bouton.addEventListener('pointerdown', e => { if (bouton.getAttribute('aria-disabled') === 'true' || fini || e.button) return; bouton.setPointerCapture(e.pointerId); debut = performance.now(); raf = requestAnimationFrame(pas); });
  bouton.addEventListener('pointerup', lacher); bouton.addEventListener('pointercancel', lacher);
  bouton.addEventListener('contextmenu', e => e.preventDefault());
  // detail === 0 : clic venu du clavier ou d'une aide technique
  bouton.addEventListener('click', e => { if (e.detail === 0 && bouton.getAttribute('aria-disabled') !== 'true') finir(); });
}

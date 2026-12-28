// Les habitants du pied de l'arbre : des graines en baskets, chacune son humeur. Même trait que les mi-bêtes.
import * as THREE from 'three';
import { morceau, boule, membre, feuille, visagePeint, maillageVisage, tache, oeil, sourcil, bouche } from './trait-manga.js';

const PROFIL = [[.02,0],[.27,.05],[.37,.24],[.34,.46],[.2,.7],[.07,.86],[.001,.9]];
const CHAUSSURES = ['#f38f30','#00628f','#e5673a','#f4c542'];
const HUMEURS = {
  malin(x, c){ for (const d of [-1,1]) oeil(x, 512 + d*190, 500, 92, 96, ['#2f8f5b','#a5ec8f'], 'normal', { d, incline:-.14, ...(d > 0 ? { paupiere:.36, peau:c } : {}) }); sourcil(x, [226,350,320,320,414,392], '#3a2a1c'); sourcil(x, [610,350,716,268,812,310], '#3a2a1c'); bouche(x, 'malin', 512, 690, 1.2); },
  boudeur(x, c){ for (const d of [-1,1]) oeil(x, 512 + d*190, 510, 90, 92, ['#8a5a1e','#f0c05a'], 'normal', { d, paupiere:.42, peau:c }); sourcil(x, [226,350,320,360,420,420], '#3a2a1c'); sourcil(x, [604,420,704,360,798,350], '#3a2a1c'); bouche(x, 'moue', 512, 700, 1.3); },
  dormeur(x){ for (const d of [-1,1]) oeil(x, 512 + d*190, 520, 92, 90, null, 'clin', { d }); bouche(x, 'oh', 530, 672, .8); tache(x, 'rgba(255,255,255,.75)', () => x.arc(622, 640, 46, 0, 7)); },
  hilare(x){ for (const d of [-1,1]) oeil(x, 512 + d*190, 520, 92, 90, null, 'joie', { d }); bouche(x, 'rire', 512, 670, 1.5); }
};
const NOMS = Object.keys(HUMEURS);

export function creerEsprit(k, couleur){
  const genre = NOMS[k % NOMS.length], points = new THREE.SplineCurve(PROFIL.map(p => new THREE.Vector2(...p))).getPoints(24).map(p => new THREE.Vector2(Math.max(.0005, p.x), p.y));
  const m = morceau(), chaussure = CHAUSSURES[k % 4], bois = '#6b4a2e';
  m.pose(new THREE.LatheGeometry(points, 28), couleur);
  // bras en brindilles : poings sur les hanches, ou en l'air
  for (const d of [-1,1]) m.pose(membre(genre === 'hilare' ? [[d*.34,.36,.05],[d*.52,.44,.08],[d*.56,.66,.1]] : [[d*.34,.4,.05],[d*.54,.3,.1],[d*.36,.18,.2]], .026, .024), bois, { fin:true });
  const g = new THREE.Group(), b = new THREE.Group(), corps = m.fondre(), visage = maillageVisage([new THREE.LatheGeometry(points, 28, -Math.PI*.4, Math.PI*.8)]);
  visage.material = visagePeint(`esprit/${genre}/${couleur}`, x => { x.translate(0, 190); x.scale(1, .82); HUMEURS[genre](x, couleur); });
  corps.position.y = visage.position.y = .1; b.add(corps, visage); g.add(b);
  const pieds = morceau(); for (const d of [-1,1]) pieds.pose(membre([[d*.13,.2,0],[d*.15,.14,.01],[d*.15,.07,.01]], .05, .05), bois, { fin:true }).pose(boule(.1, 16, 12), chaussure, { p:[d*.16,.07,.07], s:[.92,.72,1.45] }).pose(boule(.1, 16, 12), '#ffffff', { p:[d*.16,.026,.07], s:[1,.36,1.55], fin:true });
  g.add(pieds.fondre());
  const f = morceau().pose(feuille(), '#5e9b45', { r:[0,0,-.75], s:.95, fin:true }).pose(feuille(), '#8fbf5a', { r:[0,0,.6], s:.75, fin:true }).fondre(), lg = new THREE.Group(); lg.position.y = .98; lg.add(f); b.add(lg);
  return { g, b, lg };
}

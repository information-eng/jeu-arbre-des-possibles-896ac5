// Les six mi-bêtes : tête d'animal, corps et allure de héros. Dessins originaux.
// Les identifiants sont ceux des anciens pions-arbres : les parties déjà enregistrées gardent un personnage.
import * as THREE from 'three';
import { ENCRE, morceau, boule, anneau, membre, pointe, amande, feuille, tour, formeTete, maillageVisage, visagePeint, tache, oeil, sourcil, bouche } from './trait-manga.js';

const NOIR = '#26302f', VERT = '#5e9b45', VERT2 = '#8fbf5a';
const TETE = { r:.335, s:[1.04,.95,.93] }, COU = 1.05, HAUT = .25; // la tête pivote au cou ; son centre est HAUT plus loin
export const ECHELLE = .86;

// Mains : jamais un seul doigt levé, le geste se lirait mal.
const BETES = {
  erable:{ poil:'#e9742b', clair:'#fff3df', meche:'#b8451a', main:NOIR, pantalon:'#22463b', chaussure:'#f4c542', nez:.17, iris:['#2f8f5b','#a5ec8f'],
    jambes:[[[-.09,.6,0],[-.2,.36,.1],[-.24,.1,.02]], [[.09,.6,0],[.2,.34,.06],[.25,.1,-.06]]],
    bras:[[[-.13,.93,0],[-.3,.78,.05],[-.21,.63,.13]], [[.13,.93,0],[.33,.88,.08],[.38,1.07,.2]]], doigts:[[], [[.05,.13,.01],[-.035,.135,.01]]] },
  chene:{ poil:'#c98f58', clair:'#f6e2c4', meche:'#5b3a26', main:'#5b3a26', pantalon:'#3a3f55', chaussure:'#e5673a', nez:.15, iris:['#8a5a1e','#f0c05a'],
    jambes:[[[-.09,.6,0],[-.13,.35,.02],[-.14,.1,0]], [[.09,.6,0],[.15,.35,.06],[.16,.1,.05]]],
    bras:[[[-.13,.93,0],[-.26,.74,.02],[-.17,.64,.15]], [[.13,.93,0],[.26,.74,.02],[.17,.64,.15]]] },
  hetre:{ poil:'#5d7f8c', clair:'#e8eef0', meche:'#36505f', main:'#5d7f8c', pantalon:'#2a3350', chaussure:'#f38f30', nez:0, iris:['#e8902a','#ffdf6b'],
    jambes:[[[-.09,.6,0],[-.12,.35,.03],[-.11,.1,0]], [[.09,.6,0],[.2,.36,.12],[.06,.13,.14]]],
    bras:[[[-.13,.93,0],[-.32,.8,-.01],[-.22,.68,.05]], [[.13,.93,0],[.26,.8,.1],[.12,.9,.26]]] },
  gland:{ poil:'#b4552b', clair:'#ffe9cf', meche:'#7d3417', main:'#7d3417', pantalon:'#35524a', chaussure:'#ffffff', nez:.13, iris:['#4a2c1a','#c9813c'],
    jambes:[[[-.09,.6,0],[-.13,.35,.05],[-.1,.1,.03]], [[.09,.6,0],[.13,.35,.05],[.1,.1,.03]]],
    bras:[[[-.13,.93,0],[-.27,.77,.12],[-.075,.79,.27]], [[.13,.93,0],[.27,.77,.12],[.075,.79,.27]]] },
  saule:{ poil:'#6fae45', clair:'#e6efb2', meche:'#4c8a36', main:'#6fae45', pantalon:'#5a4632', chaussure:'#00628f', nez:.02, iris:['#d98a1e','#ffe07a'], tete:{ s:[1.14,.82,.93], joue:.16 }, yeux:[.19,.27,.27],
    jambes:[[[-.09,.6,0],[-.23,.38,.08],[-.2,.1,.02]], [[.09,.6,0],[.23,.38,.08],[.2,.1,.02]]],
    bras:[[[-.13,.93,0],[-.34,.8,.04],[-.42,.98,.12]], [[.13,.93,0],[.34,.8,.04],[.42,.98,.12]]], doigts:[[[-.09,.06,.02],[-.03,.11,.02],[.05,.1,.02]], [[.09,.06,.02],[.03,.11,.02],[-.05,.1,.02]]] },
  platane:{ poil:'#8b9299', clair:'#f1f3f2', meche:'#4a5158', main:NOIR, pantalon:'#6b3a4a', chaussure:'#b5def8', nez:.15, iris:['#2f6f9a','#a5dcf5'],
    jambes:[[[-.09,.6,0],[-.1,.35,.02],[-.13,.1,.02]], [[.09,.6,0],[.24,.4,.06],[.27,.1,.1]]],
    bras:[[[-.13,.93,0],[-.31,.8,.04],[-.27,1.0,.2]], [[.13,.93,0],[.3,.77,-.02],[.2,.63,.08]]], doigts:[[[-.075,.09,.01],[-.02,.12,.01],[.04,.115,.01],[.09,.06,.01]], []] }
};

// ---------- visages : normal, clin (clignement), joie, surprise ----------
const rond = (x, cx, cy, a, b, r = 0) => () => x.ellipse(cx, cy, a, b, r, 0, 7);
const bec = { joie:'rire', surprise:'oh' };
const VISAGES = {
  erable(x, h, B){ tache(x, B.clair, () => { x.moveTo(512,520); x.bezierCurveTo(440,560,380,670,110,570); x.bezierCurveTo(170,900,400,1010,512,1010); x.bezierCurveTo(624,1010,854,900,914,570); x.bezierCurveTo(644,670,584,560,512,520); });
    for (const d of [-1,1]) oeil(x, 512 + d*205, 500, 92, 96, B.iris, h, { d, incline:-.16 });
    sourcil(x, [200,350,300,330,412,412], B.meche); sourcil(x, [606,356,720,262,826,300], B.meche); bouche(x, bec[h] || 'malin', 512, 748, 1.15); },
  chene(x, h, B){ tache(x, B.clair, rond(x, 512, 730, 196, 160)); for (const d of [-1,1]) oeil(x, 512 + d*208, 510, 88, 92, B.iris, h, { d, paupiere:.36, peau:B.poil });
    sourcil(x, [214,376,300,346,400,372], B.meche, 32); sourcil(x, [624,340,724,300,810,340], B.meche, 32); bouche(x, bec[h] || 'moue', 512, 775, 1.1); },
  hetre(x, h, B){ for (const d of [-1,1]) tache(x, B.clair, rond(x, 512 + d*180, 535, 206, 226, d*.2)); for (const d of [-1,1]) oeil(x, 512 + d*188, 520, 108, 108, B.iris, h, { d, incline:-.1 });
    sourcil(x, [180,330,300,300,436,410], B.meche, 38); sourcil(x, [588,410,724,300,844,330], B.meche, 38); },
  gland(x, h, B){ tache(x, B.clair, () => { x.moveTo(512,560); x.bezierCurveTo(400,560,330,700,190,690); x.bezierCurveTo(250,930,420,1010,512,1010); x.bezierCurveTo(604,1010,774,930,834,690); x.bezierCurveTo(694,700,624,560,512,560); });
    for (const d of [-1,1]) oeil(x, 512 + d*205, 505, 94, 112, B.iris, h, { d }); sourcil(x, [226,352,300,312,392,340], B.meche, 30); sourcil(x, [632,340,724,312,798,352], B.meche, 30);
    bouche(x, bec[h] || 'dents', 512, 742, 1.2); },
  // la grenouille a les yeux sur la tête : ils sont peints en haut du dessin, puis posés sur deux boules
  saule(x, h, B){ tache(x, B.clair, () => { x.moveTo(120,600); x.quadraticCurveTo(512,760,904,600); x.bezierCurveTo(880,900,640,1010,512,1010); x.bezierCurveTo(384,1010,144,900,120,600); });
    for (const d of [-1,1]) oeil(x, 512 + d*256, 132, 84, 84, B.iris, h, { d, paupiere:.42, peau:B.poil }); tache(x, B.meche, rond(x, 474, 420, 11, 16)); tache(x, B.meche, rond(x, 550, 420, 11, 16));
    if (h === 'normal' || h === 'clin') bouche(x, 'large', 512, 640, 1.2); else bouche(x, bec[h], 512, 640, 1.5); },
  platane(x, h, B){ for (const d of [-1,1]) tache(x, B.clair, rond(x, 512 + d*226, 440, 200, 150, d*.3)); tache(x, B.clair, rond(x, 512, 735, 230, 180));
    for (const d of [-1,1]) tache(x, '#3b4248', () => { x.moveTo(512 + d*70, 470); x.bezierCurveTo(512 + d*150, 340, 512 + d*350, 370, 512 + d*430, 560); x.bezierCurveTo(512 + d*330, 690, 512 + d*150, 660, 512 + d*70, 470); });
    for (const d of [-1,1]) oeil(x, 512 + d*212, 510, 84, 86, B.iris, h, { d, incline:-.12, ...(d > 0 ? { paupiere:.4, peau:'#3b4248' } : {}) });
    sourcil(x, [212,336,310,292,402,352], B.meche, 30); sourcil(x, [622,372,722,346,816,376], B.meche, 30); bouche(x, bec[h] || 'malin', 512, 765, 1.1); }
};
export const humeur = (bete, h) => visagePeint(bete + '/' + h, x => VISAGES[bete](x, h, BETES[bete]));

// ---------- corps habillé ----------
const clair = c => { const k = new THREE.Color(c); return k.r*.3 + k.g*.6 + k.b*.1 > .45; };
function corps(B, couleur){
  const m = morceau(), bord = clair(couleur) ? '#f38f30' : '#fff3df', h = .6, t = .4;
  B.jambes.forEach((j, i) => { const d = i ? 1 : -1, f = j[2]; m.pose(membre(j, .1, .09), B.pantalon)
    .pose(boule(.1), B.chaussure, { p:[f[0] + d*.012, f[1] - .02, f[2] + .055], s:[.92,.72,1.5] }).pose(boule(.1), B.chaussure === '#ffffff' ? '#f38f30' : '#ffffff', { p:[f[0] + d*.012, f[1] - .066, f[2] + .055], s:[1,.36,1.6], fin:true }); });
  m.pose(tour([[.02,h-.09],[.135,h-.07],[.155,h+.04],[0,h+.08]]), B.pantalon)
    .pose(tour([[.03,h-.02],[.175,h-.015],[.189,h+.06],[.175,h+t*.6],[.127,h+t*.93],[.05,h+t],[.001,h+t+.01]]), couleur)
    .pose(anneau(.173, .022), bord, { p:[0,h,0], r:[Math.PI/2,0,0], fin:true })
    .pose(anneau(.115, .055), couleur, { p:[0,h+t-.015,-.03], r:[Math.PI/2+.25,0,0], s:[1.1,1,1] });
  for (const d of [-1,1]) m.pose(membre([[d*.05,h+t-.06,.145],[d*.055,h+t-.13,.178],[d*.05,h+t-.19,.187]], .011, .012), bord, { trait:false });
  B.bras.forEach((b, i) => { const z = new THREE.Vector3(...b[2]), d = z.clone().sub(new THREE.Vector3(...b[1])).normalize(), main = z.clone().addScaledVector(d, .055), pli = z.clone().addScaledVector(d, -.02);
    m.pose(membre(b, .068, .075), couleur).pose(anneau(.055, .02, 18), bord, { p:pli.toArray(), q:new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,0,1), d), fin:true }).pose(boule(.066, 16, 12), B.main, { p:main.toArray() });
    (B.doigts?.[i] || []).forEach(f => m.pose(membre([main.toArray(), [main.x + f[0]*.6, main.y + f[1]*.6, main.z + f[2]*.6], [main.x + f[0], main.y + f[1], main.z + f[2]]], .024, .021), B.main, { fin:true })); });
  return m;
}

// ---------- têtes ----------
const oreille = (m, d, pts, r, plat, c) => m.pose(amande(pts.map(([x,y,z]) => [d*x,y,z]), r, plat), c);
const mecheDe = (m, B) => (pts, r, plat = .65) => m.pose(pointe(pts, r, plat, .8), B.meche);
const TETES = {
  erable(m, B){ for (const d of [-1,1]){ oreille(m, d, [[.184,.216,-.02],[.27,.432,-.03],[.324,.67,-.02]], .113, .5, B.poil);
      m.pose(amande([[d*.2,.26,.038],[d*.27,.42,.032],[d*.308,.572,.022]], .067, .3), B.clair, { trait:false }).pose(pointe([[d*.292,.53,-.027],[d*.307,.594,-.022],[d*.321,.653,-.022]], .063, .56), NOIR, { trait:false })
        .pose(pointe([[d*.26,-.06,.06],[d*.38,-.1,.05],[d*.47,-.2,.03]], .09, .6, .8), B.clair).pose(pointe([[d*.24,-.13,.06],[d*.33,-.2,.05],[d*.38,-.31,.03]], .08, .6, .8), B.clair); }
    const M = mecheDe(m, B); [[-.16,.16,-.24],[-.04,.27,-.1],[.09,.24,.1],[.18,.12,.3]].forEach(([a,b,c]) => M([[a*.5,.26,.08],[a,.36+b*.35,.08],[c+.06,.3+b*1.15,.13]], .095)); M([[.03,.27,.16],[.04,.31,.31],[.14,.17,.36]], .075); },
  chene(m, B){ const bois = '#8a5a34';
    for (const d of [-1,1]){ oreille(m, d, [[.274,.118,-.02],[.43,.176,0],[.568,.118,.03]], .083, .55, B.poil); m.pose(amande([[d*.323,.132,.034],[d*.43,.162,.044],[d*.52,.127,.05]], .044, .3), '#f3c9b0', { trait:false })
        .pose(pointe([[d*.13,.26,0],[d*.24,.42,-.02],[d*.25,.6,0],[d*.36,.76,.02]], .036, 1, .5), bois).pose(pointe([[d*.24,.44,-.01],[d*.36,.49,.03],[d*.42,.58,.05]], .026, 1, .5), bois, { fin:true }).pose(pointe([[d*.25,.58,0],[d*.18,.68,.02],[d*.17,.76,.03]], .022, 1, .5), bois, { fin:true })
        .pose(feuille(), VERT, { p:[d*.41,.56,.05], r:[0,0,-d*.9], s:.62, fin:true }).pose(feuille(), VERT2, { p:[d*.35,.74,.02], r:[0,0,-d*.25], s:.68, fin:true }).pose(feuille(), VERT, { p:[d*.17,.74,.03], r:[0,0,d*.4], s:.5, fin:true }); }
    const M = mecheDe(m, B); M([[-.08,.27,.1],[-.02,.38,.24],[-.2,.2,.35]], .1); M([[.03,.28,.1],[.1,.37,.23],[0,.2,.36]], .1); M([[.1,.27,.05],[.2,.32,.2],[.17,.17,.32]], .08); },
  hetre(m, B){ m.pose(pointe([[0,0,.29],[0,-.05,.385],[0,-.14,.37]], .056, 1, .7), '#f0a63a', { trait:false });
    for (const d of [-1,1]) m.pose(pointe([[d*.14,.24,.08],[d*.3,.4,.03],[d*.52,.5,-.02]], .12, .6, .75), B.poil).pose(pointe([[d*.18,.28,.15],[d*.28,.38,.115],[d*.41,.45,.06]], .055, .5, .75), B.clair, { fin:true });
    const M = mecheDe(m, B); M([[0,.28,.08],[-.04,.42,.05],[.06,.55,.05]], .08); M([[.05,.28,.04],[.1,.4,0],[.2,.48,0]], .07); },
  gland(m, B){ for (const d of [-1,1]){ oreille(m, d, [[.18,.2,-.02],[.25,.34,-.03],[.27,.5,-.02]], .1, .55, B.poil); m.pose(amande([[d*.195,.25,.035],[d*.25,.34,.03],[d*.262,.43,.02]], .055, .3), B.clair, { trait:false })
        .pose(pointe([[d*.255,.42,-.02],[d*.27,.56,-.02],[d*.36,.68,-.01]], .05, .6, .7), B.meche).pose(pointe([[d*.24,.43,0],[d*.22,.55,0],[d*.25,.65,.02]], .035, .6, .7), B.meche, { fin:true }); }
    // chapeau de gland, porté comme un béret
    m.pose(new THREE.SphereGeometry(.2, 20, 10, 0, Math.PI*2, 0, Math.PI*.55), '#8a5a2c', { p:[-.03,.245,.05], r:[.12,0,.2], s:[1,.72,1] }).pose(membre([[-.06,.37,.06],[-.08,.44,.06],[-.05,.5,.07]], .022, .026), '#5b3a26', { fin:true }); },
  saule(m, B){ for (const d of [-1,1]) m.pose(boule(.135, 22, 16), B.poil, { p:[d*.19,.255,.1] });
    // une feuille de nénuphar et sa fleur
    m.pose(new THREE.CylinderGeometry(.17, .15, .03, 20, 1, false, .3, 5.7), VERT, { p:[0,.29,-.1], r:[-.2,0,0], fin:true }); for (let i = 0; i < 6; i++){ const a = i/6*Math.PI*2; m.pose(amande([[0,0,0],[Math.cos(a)*.05,.06,Math.sin(a)*.05],[Math.cos(a)*.08,.13,Math.sin(a)*.08]], .035, 1), '#f9c9d0', { p:[.03,.31,-.1], fin:true }); }
    m.pose(boule(.03, 10, 8), '#f4c542', { p:[.03,.36,-.1], trait:false }); },
  platane(m, B){ for (const d of [-1,1]){ m.pose(boule(.115), B.poil, { p:[d*.23,.27,-.02], s:[1,1.05,.5] }).pose(boule(.07), B.clair, { p:[d*.232,.275,.03], s:[1,1.05,.4], trait:false }).pose(pointe([[d*.27,-.08,.05],[d*.38,-.13,.04],[d*.46,-.24,.02]], .09, .6, .8), B.clair); }
    const M = mecheDe(m, B); M([[-.05,.28,.1],[-.14,.4,.12],[-.3,.42,.16]], .085); M([[0,.29,.08],[-.02,.44,.1],[-.14,.53,.12]], .09); M([[.06,.28,.06],[.1,.4,.08],[.06,.52,.1]], .075); }
};

// ---------- queue, ailes (elles remuent) ; repère : le bas du dos ----------
const QUEUES = {
  erable:(m, B) => m.pose(amande([[0,0,0],[.2,-.1,-.18],[.42,.08,-.22],[.5,.38,-.14]], .135), B.poil).pose(amande([[.44,.16,-.205],[.49,.3,-.17],[.5,.48,-.11]], .118), B.clair),
  chene:(m, B) => m.pose(amande([[0,.06,-.01],[0,.14,-.13],[0,.28,-.14]], .08), B.clair),
  hetre(m, B){ for (let r = 0; r < 3; r++) for (let i = 0; i < 7; i++){ const a = (i-3)/3*1.15, x = Math.sin(a), z = -Math.cos(a); m.pose(amande([[x*.14,.38-r*.14,z*.13+.12],[x*(.24+r*.04),.24-r*.15,z*(.22+r*.03)+.12],[x*(.3+r*.05),.04-r*.15,z*(.27+r*.04)+.12]], .075, .45), (r+i)%2 ? B.poil : B.clair, { fin:true }); } },
  gland:(m, B) => m.pose(amande([[0,0,0],[.12,-.02,-.24],[.3,.28,-.32],[.34,.66,-.24],[.52,.78,-.16],[.6,.62,-.12]], .2), B.poil).pose(amande([[.35,.64,-.16],[.5,.75,-.1],[.58,.62,-.07]], .1), '#e08a4a', { trait:false }),
  saule:null,
  platane(m, B){ const p = [[0,0,0],[.2,-.12,-.16],[.42,-.02,-.2],[.54,.24,-.14],[.52,.46,-.08]]; m.pose(amande(p, .12), B.poil); const c = new THREE.CatmullRomCurve3(p.map(q => new THREE.Vector3(...q)), false, 'centripetal');
    for (const u of [.34,.52,.7,.88]){ const q = c.getPointAt(u), t = c.getTangentAt(u), r = .12*Math.pow(Math.sin(Math.PI*Math.min(1, u*.93 + .05)), .85); m.pose(new THREE.CylinderGeometry(r*1.06, r*1.06, .055, 14), NOIR, { p:q.toArray(), q:new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0), t), trait:false }); } }
};

// ---------- accessoires ----------
const ACCESSOIRES = {
  lunettes({ tete, B }){ const [x, y, z] = B.yeux || [.168,.005,.335]; for (const d of [-1,1]) tete.pose(anneau(.115, .016), ENCRE, { p:[d*x,y,z], r:[0,d*.3,0], trait:false }); tete.pose(membre([[-x+.11,y+.02,z+.03],[0,y+.035,z+.045],[x-.11,y+.02,z+.03]], .013, .013), ENCRE, { trait:false }); },
  casque({ tete }){ tete.pose(new THREE.TorusGeometry(.375, .028, 8, 26, Math.PI), '#2e2e2e', { p:[0,-.01,-.04] }); for (const d of [-1,1]) tete.pose(boule(.105), '#f38f30', { p:[d*.375,-.01,-.04], s:[.5,1,1] }).pose(boule(.07), '#fff5a9', { p:[d*.415,-.01,-.04], s:[.4,1,1], fin:true }); },
  echarpe({ corps, couleur }){ const c = clair(couleur) || couleur.toLowerCase() === '#f38f30' ? couleur.toLowerCase() === '#f38f30' ? '#f4c542' : '#e5673a' : '#f4c542';
    corps.pose(anneau(.135, .05), c, { p:[0,1,0], r:[Math.PI/2+.12,0,0], s:[1.1,1,1] }).pose(amande([[-.1,.99,-.1],[-.34,.97,-.24],[-.56,1.1,-.26]], .07, .4), c).pose(amande([[-.1,.97,-.1],[-.3,.85,-.26],[-.5,.84,-.32]], .06, .4), c); },
  fleurs({ tete, B }){ const c = ['#fff5a9','#f9c9d0','#ffffff','#b5def8','#f38f30'], y = B === BETES.saule ? .16 : .2; for (let k = 0; k < 11; k++){ const a = k/11*Math.PI*2; tete.pose(boule(.052, 10, 8), c[k%5], { p:[Math.cos(a)*.3, y + (Math.sin(a) > 0 ? -.0 : .02), Math.sin(a)*.28], fin:true }); } },
  sac({ corps }){ corps.pose(boule(.2), '#007052', { p:[0,.8,-.24], s:[1,1.15,.7] }).pose(boule(.13), '#f38f30', { p:[0,.73,-.35], s:[1,.7,.5], fin:true }); for (const d of [-1,1]) corps.pose(membre([[d*.1,.98,-.1],[d*.125,.9,.17],[d*.15,.68,.1]], .024, .024), '#00533d', { fin:true }); }
};

// ---------- assemblage ----------
export function creerMiBete({ avatar, accessory, couleur }){
  const id = BETES[avatar] ? avatar : 'erable', B = BETES[id], forme = { ...TETE, ...B.tete, nez:B.nez };
  const c = corps(B, couleur), t = morceau(), q = QUEUES[id] && morceau();
  t.pose(formeTete(forme), B.poil); TETES[id](t, B);
  if (B.nez > .1) t.pose(boule(.036, 14, 10), NOIR, { p:[0,-.03, id === 'erable' ? .462 : id === 'gland' ? .428 : .44], s:[1.2,.78,.8], trait:false });
  if (id === 'gland') c.pose(boule(.075), '#d9a05b', { p:[0,.8,.36], s:[1,1.15,1] }).pose(new THREE.SphereGeometry(.085, 16, 8, 0, Math.PI*2, 0, Math.PI*.5), '#8a5a2c', { p:[0,.835,.36], s:[1,.75,1] });
  ACCESSOIRES[accessory]?.({ corps:c, tete:t, B, couleur });
  if (q) QUEUES[id](q, B);

  const g = new THREE.Group(), cou = new THREE.Group(), tete = t.fondre(); g.scale.setScalar(ECHELLE); g.add(c.fondre());
  cou.position.y = COU; tete.position.y = HAUT; cou.add(tete); g.add(cou);
  const visages = [formeTete(forme, true)];
  if (id === 'saule') for (const d of [-1,1]){ const o = new THREE.SphereGeometry(.137, 16, 12, Math.PI*.2, Math.PI*.6, Math.PI*.22, Math.PI*.56), uv = o.attributes.uv;
    // les repères du dessin : 256 de large autour de chaque œil, en haut
    const u0 = uv.array.filter((_, i) => i%2 === 0), v0 = uv.array.filter((_, i) => i%2 === 1), mn = Math.min(...v0), mx = Math.max(...v0), un = Math.min(...u0), ux = Math.max(...u0);
    for (let i = 0; i < uv.count; i++) uv.setXY(i, .5 + d*.25 + ((uv.getX(i)-un)/(ux-un) - .5)*.25, 1 - 132/1024 + ((uv.getY(i)-mn)/(mx-mn) - .5)*.25);
    visages.push(o.translate(d*.19, .255, .1)); }
  const visage = maillageVisage(visages); visage.material = humeur(id, 'normal'); tete.add(visage);
  let queue = null; if (q){ queue = q.fondre(); queue.position.set(0, .62, -.12); g.add(queue); }
  return { groupe:g, cou, queue, humeur:h => { visage.material = humeur(id, h); } };
}

// Les six portes du mode seul, posées sur le chemin en 3D : fermées tant que la question attend, ouvertes ensuite.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { PAR_ETAGE } from './regles.js';

const BOIS = ['#4c2f1e', '#5b3a26', '#7d5133'], PALE = ['#8fae98', '#a4c0aa', '#b9d0bd'], VIFS = ['#2f7a45', '#4a9a4e', '#6cb45a'], SOLEIL = '#fff5a9', ORANGE = '#f38f30';
const teinter = (geo, couleur) => { const g = geo.index ? geo.toNonIndexed() : geo, n = g.attributes.position.count, c = new THREE.Color(couleur), a = new Float32Array(n*3); for (let i=0;i<n;i++) a.set([c.r, c.g, c.b], i*3); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); g.deleteAttribute('uv'); g.computeVertexNormals(); return g; };
const a = (geo, x, y, z, rx=0, ry=0, rz=0) => geo.rotateX(rx).rotateY(ry).rotateZ(rz).translate(x, y, z);
const L = 1.05, H = 2.3; // largeur d'un battant, hauteur

function cadre(){
  const p = [];
  for (const s of [-1, 1]) p.push(teinter(a(new THREE.CylinderGeometry(.15, .22, H + .5, 6), 0, (H + .5)/2 - .15, s*(L + .16), 0, s, 0), BOIS[1]));
  p.push(teinter(a(new THREE.CylinderGeometry(.15, .15, L*2 + .8, 6), 0, H + .28, 0, Math.PI/2), BOIS[0]));
  return mergeGeometries(p);
}
function feuilles(teintes){
  const p = [], B = [[0,.95,.62],[-.8,.62,.5],[.8,.62,.5],[-1.35,.2,.38],[1.35,.2,.38]];
  B.forEach(([z, y, r], k) => p.push(teinter(a(new THREE.IcosahedronGeometry(r, 1), 0, H + y, z, k, k*2), teintes[k % 3])));
  return mergeGeometries(p);
}
function fruits(){ return mergeGeometries([[.52,1.1,.2],[.42,.7,-.75],[.44,.55,.85],[.3,.2,1.4],[.3,.25,-1.3],[-.5,1,-.2],[-.42,.6,.8]].map(([x, y, z]) => teinter(new THREE.IcosahedronGeometry(.13, 1).translate(x, H + y, z), ORANGE))); }
// un battant : panneau orange, bordure et barres de bois, demi-soleil pâle côté serrure
function battant(s){
  const p = [teinter(new THREE.BoxGeometry(.1, H, L).translate(0, H/2, s*L/2), ORANGE)];
  for (const y of [.12, H - .12]) p.push(teinter(new THREE.BoxGeometry(.16, .16, L).translate(0, y, s*L/2), BOIS[2]));
  for (const z of [.08, L - .08]) p.push(teinter(new THREE.BoxGeometry(.16, H, .14).translate(0, H/2, s*z), BOIS[2]));
  p.push(teinter(new THREE.CylinderGeometry(.42, .42, .15, 10, 1, false, 0, Math.PI).rotateZ(Math.PI/2).rotateX(s > 0 ? -Math.PI/2 : Math.PI/2).translate(0, H*.55, s*(L - .15)), SOLEIL));
  return mergeGeometries(p);
}

export function creerPortesMonde({ scene, W, TA, tileR, reduced }){
  const mat = new THREE.MeshStandardMaterial({ vertexColors:true, flatShading:true, roughness:.8 }), matOr = new THREE.MeshStandardMaterial({ vertexColors:true, flatShading:true, roughness:.4, emissive:ORANGE, emissiveIntensity:.35 });
  const g = { cadre:cadre(), pale:feuilles(PALE), vif:feuilles(VIFS), fruits:fruits(), gauche:battant(1), droite:battant(-1) };
  const mesh = (geo, parent, m = mat) => { const o = new THREE.Mesh(geo, m); o.castShadow = o.receiveShadow = true; parent.add(o); return o; };
  const racine = new THREE.Group(); racine.visible = false; scene.add(racine);
  const portes = [...Array(6)].map((_, e) => {
    const i = e*PAR_ETAGE + PAR_ETAGE - 1, ici = W.tiles[i].pos, suite = W.tiles[i + 1]?.pos, o = new THREE.Group();
    const ang = TA(i) + (suite ? .31 : .42), r = tileR(i);
    o.position.set(Math.cos(ang)*r, suite ? (ici.y + suite.y)/2 + .05 : ici.y + .1, Math.sin(ang)*r); o.rotation.y = -ang - Math.PI/2; // face au chemin
    const taille = Math.min(1, r/4.6 + .22); o.scale.setScalar(taille); racine.add(o);
    mesh(g.cadre, o); const pale = mesh(g.pale, o), vif = mesh(g.vif, o), f = mesh(g.fruits, o, matOr);
    const gonds = [-1, 1].map(s => { const c = new THREE.Group(); c.position.z = s*L; o.add(c); mesh(s < 0 ? g.gauche : g.droite, c); return c; });
    return { o, pale, vif, f, gonds, u:0, but:0 };
  });
  const poser = p => { const e = p.u < .5 ? 4*p.u**3 : 1 - (-2*p.u + 2)**3/2; p.gonds[0].rotation.y = -e*1.9; p.gonds[1].rotation.y = e*1.9; p.vif.visible = p.f.visible = p.u > .5; p.pale.visible = !p.vif.visible; p.f.scale.setScalar(1); };
  portes.forEach(poser);
  return {
    montrer:v => { racine.visible = v; },
    regler:ouvertes => portes.forEach((p, i) => { p.u = p.but = ouvertes.has(i) ? 1 : 0; poser(p); }),
    ouvrir:i => { portes[i].but = 1; if (reduced.on){ portes[i].u = 1; poser(portes[i]); } },
    position:i => portes[i].o.position,
    update:dt => portes.forEach(p => { if (p.u < p.but){ p.u = Math.min(1, p.u + dt/1.6); poser(p); } })
  };
}

// Le trait des personnages : aplats en trois tons, contour à l'encre, visages peints.
// Chaque morceau est fusionné en un seul maillage à couleurs de sommets, plus un pour le contour : le téléphone dessine peu d'objets.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

export const ENCRE = '#14211d';
const V = p => new THREE.Vector3(...p);

const tons = new THREE.DataTexture(new Uint8Array([120,120,120,255, 205,205,205,255, 255,255,255,255]), 3, 1);
tons.minFilter = tons.magFilter = THREE.NearestFilter; tons.needsUpdate = true;
const APLAT = new THREE.MeshToonMaterial({ vertexColors:true, gradientMap:tons });
// contour : la même forme, un peu plus grande, vue de l'intérieur
const CONTOUR = new THREE.MeshBasicMaterial({ color:ENCRE, side:THREE.BackSide });
CONTOUR.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float trait;')
  .replace('#include <project_vertex>', '#include <project_vertex>\nmvPosition.xyz += normalize(normalMatrix * normal) * trait; gl_Position = projectionMatrix * mvPosition;'); };

// ---------- formes ----------
export const boule = (r, a = 20, b = 14) => new THREE.SphereGeometry(r, a, b);
export const anneau = (r, e, n = 26) => new THREE.TorusGeometry(r, e, 8, n);
// tube à rayon variable : membres, mèches, queues, oreilles
export function tube(pts, rayon, { pas = 14, cotes = 10, plat = 1 } = {}){
  const c = new THREE.CatmullRomCurve3(pts.map(V), false, 'centripetal'), g = new THREE.TubeGeometry(c, pas, 1, cotes, false), P = g.attributes.position, N = g.attributes.normal;
  for (let i = 0; i <= pas; i++){ const q = c.getPointAt(i/pas), r = Math.max(.0008, rayon(i/pas));
    for (let j = 0; j <= cotes; j++){ const k = i*(cotes+1) + j; P.setXYZ(k, q.x + N.getX(k)*r, q.y + N.getY(k)*r, q.z + N.getZ(k)*r*plat); } }
  g.computeVertexNormals();
  for (let i = 0; i <= pas; i++){ const a = i*(cotes+1), b = a + cotes, n = new THREE.Vector3(N.getX(a)+N.getX(b), N.getY(a)+N.getY(b), N.getZ(a)+N.getZ(b)).normalize(); N.setXYZ(a, n.x, n.y, n.z); N.setXYZ(b, n.x, n.y, n.z); } // couture invisible
  return g;
}
// trois points : un arrondi régulier, sans pli au coude
const arc = p => { if (p.length !== 3) return p; const [a, b, c] = p, m = b.map((v, i) => 2*v - (a[i] + c[i])/2); return [0, .17, .34, .5, .66, .83, 1].map(t => a.map((v, i) => (1-t)*(1-t)*v + 2*t*(1-t)*m[i] + t*t*c[i])); };
export const membre = (pts, r0, r1) => tube(arc(pts), u => (r0 + (r1-r0)*u) * Math.sqrt(Math.max(0, 1 - Math.pow(Math.abs(u*2-1), 6))));
export const pointe = (pts, r, plat = 1, k = 1) => tube(pts, u => r * Math.pow(Math.min(1, u*5 + .25), .6) * Math.pow(1-u, k), { plat });
export const amande = (pts, r, plat = 1) => tube(pts, u => r * Math.pow(Math.sin(Math.PI*Math.min(1, u*.93 + .05)), .85), { plat });
export const feuille = () => tube([[0,0,0],[.01,.16,.01],[0,.34,0]], u => .12*Math.pow(Math.sin(Math.PI*Math.pow(Math.min(1, u*.97 + .02), .8)), .9), { plat:.16 });
export const tour = profil => new THREE.LatheGeometry(new THREE.SplineCurve(profil.map(p => new THREE.Vector2(...p))).getPoints(22).map(q => new THREE.Vector2(Math.max(.0005, q.x), q.y)), 26);

// ---------- un morceau : des formes colorées, fusionnées ----------
export function morceau(){
  const formes = [];
  const m = {
    // o : p position, r rotation, q quaternion, s échelle, fin (trait fin), trait:false (sans contour)
    pose(geo, couleur, o = {}){
      const q = o.q || new THREE.Quaternion().setFromEuler(new THREE.Euler(...(o.r || [0,0,0])));
      const s = o.s == null ? [1,1,1] : Array.isArray(o.s) ? o.s : [o.s, o.s, o.s];
      const g = geo.clone().applyMatrix4(new THREE.Matrix4().compose(V(o.p || [0,0,0]), q, V(s))), n = g.attributes.position.count, c = new THREE.Color(couleur), a = new Float32Array(n*3);
      for (let i = 0; i < n; i++) a.set([c.r, c.g, c.b], i*3);
      g.setAttribute('color', new THREE.BufferAttribute(a, 3)); g.setAttribute('trait', new THREE.BufferAttribute(new Float32Array(n).fill(o.trait === false ? 0 : o.fin ? .0085 : .0145), 1)); g.deleteAttribute('uv');
      formes.push({ g, trait:o.trait !== false }); geo.dispose(); return m;
    },
    fondre(){
      const groupe = new THREE.Group(), corps = new THREE.Mesh(mergeGeometries(formes.map(f => f.g)), APLAT); corps.castShadow = true; groupe.add(corps);
      const traits = formes.filter(f => f.trait); if (traits.length) groupe.add(new THREE.Mesh(mergeGeometries(traits.map(f => f.g)), CONTOUR));
      formes.forEach(f => f.g.dispose()); return groupe;
    }
  };
  return m;
}
// un petit objet déjà monté en maillages simples, redessiné dans ce style ; les morceaux nommés (ailes) restent à part pour bouger
export function redessiner(groupe){
  const m = morceau(), fixes = groupe.children.filter(o => o.isMesh && !o.name);
  fixes.forEach(o => { m.pose(o.geometry, '#' + o.material.color.getHexString(), { p:o.position.toArray(), q:o.quaternion, s:o.scale.toArray(), fin:true }); groupe.remove(o); });
  if (fixes.length) groupe.add(m.fondre());
  return groupe;
}
export const jeter = groupe => groupe.traverse(o => { if (o.isMesh) o.geometry.dispose(); });

// ---------- tête et visage ----------
// La même déformation (joues, museau) sert à la tête et au visage peint, qui l'épouse donc toujours.
export function formeTete({ r, s, nez = 0, nezY = -.085, nezL = .105, joue = .1 }, visage = false){
  const g = visage ? new THREE.SphereGeometry(r, 30, 24, Math.PI*.1, Math.PI*.8, Math.PI*.14, Math.PI*.72) : new THREE.SphereGeometry(r, 36, 26, -Math.PI/2), P = g.attributes.position;
  for (let i = 0; i < P.count; i++){ const x = P.getX(i), y = P.getY(i), z = P.getZ(i), k = Math.exp(-((x*x)/(nezL*nezL) + ((y-nezY)**2)/(nezL*nezL*.6))) * Math.max(0, z/r), j = Math.exp(-((y + r*.35)**2)/(r*r*.12)) * joue * Math.abs(x)/r;
    P.setXYZ(i, x*(1+j)*s[0], y*s[1], (z + nez*k)*s[2]); }
  g.computeVertexNormals(); return g;
}
export function maillageVisage(geos){ const m = new THREE.Mesh(geos.length > 1 ? mergeGeometries(geos) : geos[0], null); m.scale.setScalar(1.004); return m; }

// un visage par animal et par humeur, peint une seule fois et partagé entre les personnages
const peints = new Map();
export function visagePeint(cle, dessiner){
  if (!peints.has(cle)){
    const c = document.createElement('canvas'); c.width = c.height = 512; const x = c.getContext('2d'); x.scale(.5, .5); x.lineCap = x.lineJoin = 'round'; dessiner(x);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
    peints.set(cle, new THREE.MeshToonMaterial({ map:t, gradientMap:tons, transparent:true, polygonOffset:true, polygonOffsetFactor:-2, polygonOffsetUnits:-2 }));
  }
  return peints.get(cle);
}
const ligne = (x, l, f, c = ENCRE) => { x.strokeStyle = c; x.lineWidth = l; x.beginPath(); f(); x.stroke(); };
export const tache = (x, c, f) => { x.fillStyle = c; x.beginPath(); f(); x.fill(); };
// repère du dessin : 1024 x 1024 ; d = 1 pour l'œil droit de l'image, -1 pour le gauche
export function oeil(x, cx, cy, l, h, iris, humeur, o = {}){
  x.save(); x.translate(cx, cy); x.scale(o.d || 1, 1); x.rotate(humeur === 'normal' ? o.incline || 0 : 0);
  if (humeur === 'clin') ligne(x, 24, () => { x.moveTo(-l, 4); x.quadraticCurveTo(0, h*.5, l, 0); });
  else if (humeur === 'joie') ligne(x, 28, () => { x.moveTo(-l, h*.35); x.quadraticCurveTo(0, -h*.95, l, h*.35); });
  else if (humeur === 'surprise'){ tache(x, '#fff', () => x.ellipse(0, 0, l*1.08, h*1.12, 0, 0, 7)); ligne(x, 20, () => x.ellipse(0, 0, l*1.08, h*1.12, 0, 0, 7)); tache(x, ENCRE, () => x.arc(0, 0, l*.2, 0, 7)); }
  else {
    x.beginPath(); x.moveTo(-l, -h*.15); x.quadraticCurveTo(-l*.5, -h*1.15, l*.45, -h*.95); x.quadraticCurveTo(l*1.1, -h*.7, l*1.02, h*.1); x.quadraticCurveTo(l*.8, h*.95, 0, h); x.quadraticCurveTo(-l*.8, h*.9, -l, -h*.15); x.closePath();
    x.fillStyle = '#fff'; x.fill(); x.save(); x.clip(); const r = l*.66;
    tache(x, iris[0], () => x.ellipse(0, h*.08, r, h*.86, 0, 0, 7)); tache(x, iris[1], () => x.ellipse(0, h*.5, r*.8, h*.42, 0, 0, 7)); tache(x, ENCRE, () => x.ellipse(0, h*.02, r*.5, h*.48, 0, 0, 7));
    x.fillStyle = 'rgba(20,33,29,.28)'; x.fillRect(-l*1.3, -h*1.2, l*2.6, h*.55);
    tache(x, '#fff', () => x.ellipse(-r*.38*(o.d || 1), -h*.36, r*.33, h*.24, 0, 0, 7)); tache(x, '#fff', () => x.arc(r*.42*(o.d || 1), h*.42, r*.16, 0, 7));
    if (o.paupiere){ x.fillStyle = o.peau; x.fillRect(-l*1.4, -h*1.4, l*2.8, h*(.45 + o.paupiere)); } x.restore();
    ligne(x, 24, () => { if (o.paupiere){ const y = -h*1.4 + h*(.45 + o.paupiere); x.moveTo(-l*1.04, y); x.lineTo(l*1.1, y - 6); } else { x.moveTo(-l*1.04, -h*.12); x.quadraticCurveTo(-l*.5, -h*1.18, l*.45, -h*.98); x.quadraticCurveTo(l*1.1, -h*.74, l*1.22, -h*.3); } });
    ligne(x, 9, () => { x.moveTo(-l*.45, h*.93); x.quadraticCurveTo(l*.3, h*1.08, l*.78, h*.7); });
  }
  if (o.cils && humeur !== 'surprise'){ const y = humeur === 'normal' ? o.paupiere ? -h*1.4 + h*(.45 + o.paupiere) : -h*.5 : h*.12; ligne(x, 15, () => { x.moveTo(l*1.02, y); x.lineTo(l*1.42, y - h*.3); x.moveTo(l*1.08, y + h*.16); x.lineTo(l*1.46, y + h*.02); }); }
  x.restore();
}
export const sourcil = (x, a, c, l = 34) => ligne(x, l, () => { x.moveTo(a[0], a[1]); x.quadraticCurveTo(a[2], a[3], a[4], a[5]); }, c);
export function bouche(x, genre, cx, cy, s = 1){
  x.save(); x.translate(cx, cy); x.scale(s, s);
  if (genre === 'rire'){ const forme = () => { x.moveTo(-78, -14); x.quadraticCurveTo(0, 14, 78, -14); x.quadraticCurveTo(62, 92, 0, 94); x.quadraticCurveTo(-62, 92, -78, -14); x.closePath(); };
    tache(x, '#7a2030', forme); x.save(); x.beginPath(); forme(); x.clip(); tache(x, '#f07f79', () => x.ellipse(0, 92, 46, 34, 0, 0, 7)); tache(x, '#fff', () => { x.moveTo(34, -12); x.lineTo(62, -12); x.lineTo(46, 26); }); x.restore(); ligne(x, 13, forme); }
  if (genre === 'dents'){ tache(x, '#fff', () => x.roundRect(-26, 8, 52, 40, 6)); ligne(x, 9, () => { x.roundRect(-26, 8, 52, 40, 6); x.moveTo(0, 10); x.lineTo(0, 46); }); ligne(x, 13, () => { x.moveTo(-66, -8); x.quadraticCurveTo(0, 26, 66, -8); }); }
  if (genre === 'malin'){ ligne(x, 13, () => { x.moveTo(-60, 12); x.quadraticCurveTo(10, 44, 76, -22); }); const croc = () => { x.moveTo(30, 19); x.lineTo(44, 48); x.lineTo(58, 2); x.closePath(); }; tache(x, '#fff', croc); ligne(x, 9, croc); }
  if (genre === 'moue') ligne(x, 13, () => { x.moveTo(-44, 8); x.quadraticCurveTo(-20, -16, 0, 4); x.quadraticCurveTo(22, 22, 46, 0); });
  if (genre === 'large') ligne(x, 15, () => { x.moveTo(-190, -34); x.quadraticCurveTo(0, 74, 196, -56); x.moveTo(-206, -50); x.lineTo(-178, -20); x.moveTo(180, -76); x.lineTo(210, -38); });
  if (genre === 'oh'){ tache(x, '#7a2030', () => x.ellipse(0, 22, 32, 42, 0, 0, 7)); ligne(x, 13, () => x.ellipse(0, 22, 32, 42, 0, 0, 7)); }
  x.restore();
}

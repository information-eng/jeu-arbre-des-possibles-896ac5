import * as THREE from 'three';
// L'Arbre-Monde — outils partagés des cinématiques « Rencontre »
import { createPawn } from './pions.js';

const ease = t => t<.5 ? 4*t*t*t : 1-Math.pow(-2*t+2,3)/2;
const easeOut = t => 1 - Math.pow(1-t, 3);
const c01 = x => Math.min(1, Math.max(0, x));
const seg = (t, a, b) => c01((t-a)/(b-a));
const back = t => { const s = 1.7; t -= 1; return t*t*((s+1)*t + s) + 1; };
const V = (x,y,z) => new THREE.Vector3(x,y,z);
const std = (c, o={}) => new THREE.MeshStandardMaterial({ color:c, roughness:.6, ...o });
const emi = (c, k=1.5, o={}) => new THREE.MeshStandardMaterial({ color:'#000', emissive:c, emissiveIntensity:k, ...o });
const add = (geo, mat, x, y, z, parent, shadow=true) => { const m = new THREE.Mesh(geo, mat); m.position.set(x,y,z); m.castShadow = shadow; m.receiveShadow = true; parent.add(m); return m; };
const fxStub = { puff(){}, spark(){}, burst(){} };
let GLOW = null;
const glowTex = () => GLOW || (GLOW = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), g = x.createRadialGradient(32,32,0,32,32,32);
  g.addColorStop(0,'rgba(255,255,255,1)'); g.addColorStop(.3,'rgba(255,255,255,.45)'); g.addColorStop(1,'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0,0,64,64); return new THREE.CanvasTexture(c); })());
const isShared = tex => tex === GLOW;
const glow = (color, size, parent, op=.8, fog=true) => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map:glowTex(), color, transparent:true, opacity:op, blending:THREE.AdditiveBlending, depthWrite:false, fog })); s.scale.setScalar(size); parent.add(s); return s; };
function motes(n, box, color, size, rise=.18){
  const g = new THREE.BufferGeometry(), p = new Float32Array(n*3), base = [];
  for (let i=0;i<n;i++){ const v = [box[0]+Math.random()*(box[1]-box[0]), box[2]+Math.random()*(box[3]-box[2]), box[4]+Math.random()*(box[5]-box[4])]; p.set(v, i*3); base.push(v, Math.random()*6); }
  g.setAttribute('position', new THREE.BufferAttribute(p,3));
  const pts = new THREE.Points(g, new THREE.PointsMaterial({ map:glowTex(), color, size, transparent:true, opacity:.8, depthWrite:false, blending:THREE.AdditiveBlending, sizeAttenuation:true }));
  pts.userData.tick = t => { for (let i=0;i<n;i++){ const b = base[i*2], ph = base[i*2+1], h = box[3]-box[2]; p[i*3] = b[0] + Math.sin(t*.4+ph)*.25; p[i*3+1] = box[2] + ((b[1]-box[2] + t*rise) % h); p[i*3+2] = b[2] + Math.cos(t*.3+ph)*.25; } g.attributes.position.needsUpdate = true; };
  return pts;
}
function pawnAt(scene, opts, pos, heading, scale=1){ const P = createPawn(scene, fxStub, { pet:'aucun', seed:Math.random()*6, ...opts }); P.group.position.copy(pos); P.group.scale.setScalar(scale); P.lockFace = true; P.heading = heading; return P; }
const faceTo = (P, q) => { const p = P.group.position; P.heading = Math.atan2(q.x - p.x, q.z - p.z); };
// apparition du joueur : anneau de lumière + petit rebond
function arrival(scene, pos, color){
  const g = new THREE.Group(); g.position.copy(pos); g.visible = false; scene.add(g);
  const ring = add(new THREE.TorusGeometry(.6,.04,8,48), new THREE.MeshBasicMaterial({ color, transparent:true, blending:THREE.AdditiveBlending, depthWrite:false }), 0,.05,0, g, false); ring.rotation.x = Math.PI/2;
  const beam = add(new THREE.CylinderGeometry(.55,.55,3.2,32,1,true), new THREE.MeshBasicMaterial({ color, transparent:true, opacity:0, blending:THREE.AdditiveBlending, depthWrite:false, side:THREE.DoubleSide }), 0,1.6,0, g, false);
  const halo = glow(color, 2.4, g, 0); halo.position.y = .8;
  return u => { ring.scale.setScalar(.2 + u*1.8); ring.material.opacity = 1 - u; beam.material.opacity = Math.sin(Math.PI*c01(u*1.3))*.35; halo.material.opacity = Math.sin(Math.PI*u)*.9; g.visible = u < 1; };
}
// le joueur apparaît près du/de la professionnel·le, ils se saluent
function meet(S, ctx, pro, spot, color, at=7){
  const player = pawnAt(S, { ...ctx.player, pet:'aucun' }, spot, 0); player.group.visible = false;
  const arrive = arrival(S, spot, color); let met = false;
  return { player, tick(t){
    if (t > at){ const a = seg(t, at, at+.9); player.group.visible = a > .3; player.group.scale.setScalar(back(c01((a-.3)/.7))); arrive(a); faceTo(player, pro.group.position); }
    if (t > at+.7 && !met){ met = true; faceTo(pro, spot); pro.emote('joie', 2.4); setTimeout(() => player.emote('joie', 2), 350); }
  } };
}
// tube qui se dessine progressivement (craie, rubans, arcs…)
function drawTube(curve, r, segs, mat, parent, radial=6){
  const geo = new THREE.TubeGeometry(curve, segs, r, radial), m = add(geo, mat, 0,0,0, parent, false); geo.setDrawRange(0, 0);
  return { mesh:m, set(k){ geo.setDrawRange(0, Math.floor(c01(k)*segs)*radial*6); } };
}
// ciel en dégradé (sphère inversée)
function skyDome(S, top, mid, bot, r=60){
  const g = new THREE.SphereGeometry(r, 32, 20), p = g.attributes.position, col = [], A = new THREE.Color(top), B = new THREE.Color(mid), C = new THREE.Color(bot), c = new THREE.Color();
  for (let i=0;i<p.count;i++){ const y = p.getY(i)/r; c.copy(y > 0 ? B.clone().lerp(A, Math.pow(y,.55)) : B.clone().lerp(C, Math.min(1,-y*3))); col.push(c.r, c.g, c.b); }
  g.setAttribute('color', new THREE.Float32BufferAttribute(col,3));
  const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors:true, side:THREE.BackSide, fog:false, depthWrite:false })); m.renderOrder = -1; S.add(m); return m;
}
function sunLight(S, color, k, pos, target=V(0,0,0), size=7){
  const l = new THREE.DirectionalLight(color, k); l.position.copy(pos); l.target.position.copy(target); l.castShadow = true;
  Object.assign(l.shadow.camera, { left:-size, right:size, top:size, bottom:-size }); l.shadow.mapSize.set(1024,1024); S.add(l, l.target); return l;
}
function floor(S, color, o={}, size=40){ const f = add(new THREE.PlaneGeometry(size,size), std(color, o), 0,0,0, S, false); f.rotation.x = -Math.PI/2; return f; }

export { ease, easeOut, c01, seg, back, V, std, emi, add, glowTex, isShared, glow, motes, pawnAt, faceTo, arrival, meet, drawTube, skyDome, sunLight, floor };

import * as THREE from 'three';
// L'Arbre-Monde — étape 2 : personnages 3D personnalisables, familiers, effets de saut
import { resolve, M_WORLD } from './collide.js';
import { creerMiBete } from './mi-betes.js';
import { jeter, redessiner } from './trait-manga.js';

// les identifiants datent des anciens pions-arbres : ils sont déjà dans les parties enregistrées
// Chaque animal existe en deux versions. La féminine est notée dans l'identifiant (« erable-f ») :
// les parties déjà enregistrées et le format de sauvegarde restent les mêmes.
const AVATARS = [
  {id:'erable', name:'Renard', nomF:'Renarde'}, {id:'chene', name:'Cerf', nomF:'Biche'}, {id:'hetre', name:'Hibou', nomF:'Chouette'},
  {id:'gland', name:'Écureuil'}, {id:'saule', name:'Grenouille'}, {id:'platane', name:'Raton laveur'}
];
const estFeminin = avatar => String(avatar).endsWith('-f'), animalDe = avatar => String(avatar).replace(/-f$/, '');
const avatarDe = (animal, feminin) => animalDe(animal) + (feminin ? '-f' : '');
const COLORS = [
  {id:'pumpkin', name:'Orange', hex:'#F38F30'}, {id:'peach', name:'Jaune pâle', hex:'#FFF5A9'}, {id:'viridian', name:'Vert', hex:'#007052'}, {id:'tea', name:'Vert tendre', hex:'#DFEABB'},
  {id:'ucla', name:'Bleu', hex:'#00628F'}, {id:'uranian', name:'Bleu ciel', hex:'#B5DEF8'}, {id:'indigo', name:'Violet', hex:'#8081BC'}, {id:'periwinkle', name:'Lilas', hex:'#DAE0F3'}
];
const ACCESSORIES = [
  {id:'aucun', name:'Aucun'}, {id:'lunettes', name:'Lunettes'}, {id:'casque', name:'Casque audio'},
  {id:'echarpe', name:'Écharpe'}, {id:'fleurs', name:'Couronne de fleurs'}, {id:'sac', name:'Sac à dos'}
];
const PETS = [ {id:'aucun', name:'Aucun'}, {id:'renard', name:'Renard'}, {id:'hibou', name:'Hibou'}, {id:'luciole', name:'Luciole'}, {id:'lapin', name:'Lapin'} ];

const S = (r, w=20, h=14) => new THREE.SphereGeometry(r, w, h);
const std = (c, o={}) => new THREE.MeshStandardMaterial({ color:c, roughness:.6, ...o });
const WHITE = std('#ffffff',{roughness:.25}), BLACK = std('#161616',{roughness:.2});
function mesh(geo, mat, x=0, y=0, z=0, parent){ const m = new THREE.Mesh(geo, mat); m.position.set(x,y,z); m.castShadow = true; if (parent) parent.add(m); return m; }

let glowTex = null;
function getGlow(){ if (glowTex) return glowTex; const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), g = x.createRadialGradient(32,32,0,32,32,32);
  g.addColorStop(0,'rgba(255,255,255,1)'); g.addColorStop(.3,'rgba(255,255,255,.5)'); g.addColorStop(1,'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0,0,64,64);
  glowTex = new THREE.CanvasTexture(c); return glowTex; }

function buildPet(id){
  const g = new THREE.Group(); g.userData.fly = false;
  if (id === 'renard'){ const o = std('#e8773a'), w = std('#fff6ea'); const b = mesh(S(.16), o, 0,.17,0, g); b.scale.set(1,.85,1.3);
    mesh(S(.12), o, 0,.3,.17, g); mesh(new THREE.ConeGeometry(.05,.14,10), w, 0,.28,.3, g).rotation.x = Math.PI/2;
    [-1,1].forEach(s => { mesh(new THREE.ConeGeometry(.045,.12,8), o, s*.07,.43,.15, g); mesh(S(.022,8,6), BLACK, s*.05,.33,.27, g); });
    const t = mesh(new THREE.ConeGeometry(.07,.32,10), o, 0,.24,-.28, g); t.rotation.x = -Math.PI/2 - .5; mesh(S(.05,8,6), w, 0,.34,-.42, g); }
  if (id === 'lapin'){ const w = std('#fbf7f0'), p = std('#f4b7c0'); mesh(S(.16), w, 0,.16,0, g); mesh(S(.12), w, 0,.32,.1, g);
    [-1,1].forEach(s => { const e = mesh(new THREE.CapsuleGeometry(.03,.18,4,8), w, s*.05,.52,.08, g); e.rotation.z = -s*.15; mesh(S(.02,8,6), BLACK, s*.05,.35,.2, g); });
    mesh(S(.025,8,6), p, 0,.31,.215, g); mesh(S(.05,8,6), w, 0,.16,-.17, g); }
  if (id === 'hibou'){ g.userData.fly = true; const b = std('#9a7250'), c = std('#f2e3c6'); const bd = mesh(S(.15), b, 0,0,0, g); bd.scale.set(1,1.2,.95); mesh(S(.1), c, 0,-.03,.07, g).scale.set(1,1.1,.6);
    [-1,1].forEach(s => { mesh(S(.05,10,8), WHITE, s*.06,.08,.12, g); mesh(S(.028,8,6), BLACK, s*.06,.08,.165, g); mesh(new THREE.ConeGeometry(.03,.08,6), b, s*.08,.2,0, g);
      const wg = mesh(S(.09,10,8), b, s*.15,-.01,0, g); wg.scale.set(.35,1,.8); wg.name = s<0?'wl':'wr'; });
    mesh(new THREE.ConeGeometry(.02,.05,6), std('#F38F30'), 0,.03,.16, g).rotation.x = Math.PI/2; }
  if (id === 'luciole'){ g.userData.fly = true; mesh(S(.07), std('#FFF5A9',{emissive:'#FFD24a',emissiveIntensity:3}), 0,0,0, g);
    const s = new THREE.Sprite(new THREE.SpriteMaterial({map:getGlow(), color:'#FFD24a', transparent:true, blending:THREE.AdditiveBlending, depthWrite:false})); s.scale.setScalar(.9); g.add(s);
    [-1,1].forEach(k => { const wg = mesh(new THREE.PlaneGeometry(.12,.08), std('#ffffff',{transparent:true,opacity:.6,side:THREE.DoubleSide}), k*.07,.05,0, g); wg.name = k<0?'wl':'wr'; }); }
  return id === 'luciole' ? g : redessiner(g);
}

function emoIcon(kind){ const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d');
  x.fillStyle = '#FFFDF6'; x.strokeStyle = '#1A1A1A'; x.lineWidth = 6; x.beginPath(); x.arc(64,58,48,0,Math.PI*2); x.fill(); x.stroke();
  x.beginPath(); x.moveTo(40,96); x.lineTo(30,122); x.lineTo(62,104); x.fill(); x.stroke(); x.fillStyle = '#FFFDF6'; x.fillRect(38,92,26,10);
  if (kind === 'joie'){ x.fillStyle = '#F38F30'; x.beginPath(); for (let k=0;k<10;k++){ const a = k/10*Math.PI*2 - Math.PI/2, r = k%2 ? 14 : 32; x.lineTo(64+Math.cos(a)*r, 58+Math.sin(a)*r); } x.closePath(); x.fill(); }
  else { x.fillStyle = '#056391'; x.font = "900 72px 'Noto Serif KR', Georgia, serif"; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('!', 64, 62); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; }
function stripeTex(hex){ const c = document.createElement('canvas'); c.width = 256; c.height = 16; const x = c.getContext('2d');
  for (let k=0;k<8;k++){ x.fillStyle = k%2 ? '#FFFDF6' : hex; x.fillRect(k*32,0,32,16); } const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; }
function nameTex(name, hex){ const c = document.createElement('canvas'); c.width = 512; c.height = 128; const x = c.getContext('2d');
  x.font = "700 56px 'Noto Sans KR', sans-serif"; const w = Math.min(500, x.measureText(name).width + 70);
  x.fillStyle = 'rgba(26,26,26,.88)'; x.beginPath(); x.roundRect((512-w)/2, 20, w, 88, 44); x.fill();
  x.fillStyle = hex; x.beginPath(); x.arc((512-w)/2+40, 64, 14, 0, Math.PI*2); x.fill();
  x.fillStyle = '#F7F4EC'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(name, 256+14, 66);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; }

function createPawn(scene, fx, opts){
  const P = { opts:{...opts}, group:new THREE.Group(), body:new THREE.Group(), pet:null, heading:0, hopping:false, active:false };
  P.group.add(P.body); scene.add(P.group);
  const shadow = new THREE.Mesh(new THREE.CircleGeometry(.42, 24), new THREE.MeshBasicMaterial({color:'#000', transparent:true, opacity:.22, depthWrite:false}));
  shadow.rotation.x = -Math.PI/2; shadow.position.y = .01; P.group.add(shadow);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(.55,.035,8,48), new THREE.MeshStandardMaterial({color:'#fff', emissive:'#fff', emissiveIntensity:2})); ring.rotation.x = Math.PI/2; ring.position.y = .03; ring.visible = false; P.group.add(ring);
  const label = new THREE.Sprite(new THREE.SpriteMaterial({transparent:true, depthTest:false})); label.scale.set(1.6,.4,1); label.position.y = 2.12; label.renderOrder = 20; label.visible = false; P.group.add(label);
  let perso = null, blinkT = 2 + Math.random()*3;
  const bubble = new THREE.Sprite(new THREE.SpriteMaterial({transparent:true, depthTest:false})); bubble.position.set(.72,1.7,0); bubble.renderOrder = 21; bubble.visible = false; P.group.add(bubble);
  const emoTex = { joie: emoIcon('joie'), surprise: emoIcon('surprise') };
  P.emote = (kind, dur=1.8) => { if (!kind) return; P.emo = { kind, t:dur, max:dur }; bubble.material.map = emoTex[kind]; bubble.material.needsUpdate = true; bubble.visible = true;
    if (kind === 'surprise'){ P.body.position.y = .25; } };
  const chutes = [];
  P.parachute = (to, dur=3.2, reduced=false) => new Promise(res => {
    if (reduced) dur = 1.4;
    const from = to.clone().add(new THREE.Vector3((Math.random()-.5)*6, 18, (Math.random()-.5)*6));
    const chute = new THREE.Group(); P.group.add(chute); chute.position.y = 2.5;
    const canopy = new THREE.Mesh(new THREE.SphereGeometry(1, 16, 8, 0, Math.PI*2, 0, Math.PI/2), new THREE.MeshStandardMaterial({ map:stripeTex(P.color), side:THREE.DoubleSide, roughness:.6, transparent:true }));
    canopy.scale.set(1.3,.7,1.3); canopy.castShadow = true; chute.add(canopy);
    const lineM = new THREE.MeshBasicMaterial({ color:'#6b5a44', transparent:true });
    for (let k=0;k<4;k++){ const a = k/4*Math.PI*2 + Math.PI/4, top = new THREE.Vector3(Math.cos(a)*1.2, 0, Math.sin(a)*1.2), bot = new THREE.Vector3(0,-1.6,0), mid = top.clone().add(bot).multiplyScalar(.5);
      const l = new THREE.Mesh(new THREE.CylinderGeometry(.012,.012, top.distanceTo(bot), 4), lineM); l.position.copy(mid); l.lookAt(bot.clone().add(new THREE.Vector3(0,0,0))); l.rotateX(Math.PI/2); l.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0), top.clone().sub(bot).normalize()); chute.add(l); }
    P.group.visible = true; P.group.position.copy(from); P.hopping = true; let t = 0, detached = false;
    P._hop = dt => { t = Math.min(1, t + dt/dur); const e = 1 - Math.pow(1-t, 2.2);
      P.group.position.lerpVectors(from, to, e); P.group.rotation.z = Math.sin(t*9)*.18*(1-t); P.group.rotation.x = Math.cos(t*7)*.12*(1-t);
      if (!detached && t > .9){ detached = true; const wp = new THREE.Vector3(); chute.getWorldPosition(wp); P.group.remove(chute); P.group.parent.add(chute); chute.position.copy(wp); chute.scale.setScalar(P.group.scale.x); chutes.push({ g:chute, life:1.4, mats:[canopy.material, lineM] }); }
      if (t >= 1){ P._hop = null; P.hopping = false; P.group.rotation.set(0,0,0); P.body.scale.set(1.18,.8,1.18); P.land = .2; fx.puff(to, 9); P.emote('joie', 1.4); res(); } };
  });
  P.build = () => {
    if (perso){ P.body.remove(perso.groupe); jeter(perso.groupe); }
    const o = P.opts, col = (COLORS.find(c => c.id === o.colorId) || COLORS[0]).hex;
    perso = creerMiBete({ avatar:o.avatar, accessory:o.accessory, couleur:col }); P.body.add(perso.groupe);
    ring.material.color.set(col); ring.material.emissive.set(col);
    if (label.material.map) label.material.map.dispose(); label.material.map = nameTex(o.name || 'Joueur', col); label.material.needsUpdate = true;
    if (P.pet){ scene.remove(P.pet); jeter(P.pet); P.pet = null; }
    if (o.pet && o.pet !== 'aucun'){ P.pet = buildPet(o.pet); P.pet.position.copy(P.group.position); scene.add(P.pet); }
    P.color = col;
  };
  P.set = o => { Object.assign(P.opts, o); P.build(); };
  P.setActive = v => { P.active = v; ring.visible = v; label.visible = v; };
  P.place = pos => { P.group.position.copy(pos); if (P.pet) P.pet.position.copy(pos).add(new THREE.Vector3(.6,0,.4)); };
  P.face = (target) => { P.heading = Math.atan2(target.x - P.group.position.x, target.z - P.group.position.z); };
  P.hop = (to, dur=.44, reduced=false) => new Promise(res => {
    const from = P.group.position.clone(), d = from.distanceTo(to), h = .9 + d*.18 + Math.max(0, to.y-from.y);
    P.heading = Math.atan2(to.x-from.x, to.z-from.z); P.hopping = true; let t = 0; if (reduced) dur *= .6;
    fx.puff(from, 4);
    P._hop = dt => { t = Math.min(1, t + dt/dur); const e = t;
      P.group.position.lerpVectors(from, to, e); P.group.position.y += Math.sin(Math.PI*e)*h;
      const sq = e < .15 ? 1 - e/.15*.0 : 1; P.body.scale.set(1 - Math.sin(Math.PI*e)*.08, 1 + Math.sin(Math.PI*e)*.14*sq, 1 - Math.sin(Math.PI*e)*.08);
      if (!reduced && Math.random() < .6) fx.spark(P.group.position.clone().add(new THREE.Vector3(0,.5,0)), P.color);
      if (t >= 1){ P._hop = null; P.hopping = false; P.body.scale.set(1.14,.82,1.14); P.land = .18; fx.puff(to, 7); res(); } };
  });
  let rot = 0;
  P.update = (t, dt, cam) => {
    for (let k = chutes.length-1; k >= 0; k--){ const c = chutes[k]; c.life -= dt; c.g.position.y += dt*1.2; c.g.position.x += dt*.6; c.g.rotation.z += dt*.4; c.mats.forEach(m => m.opacity = Math.max(0, c.life/1.4)); if (c.life <= 0){ c.g.parent.remove(c.g); chutes.splice(k,1); } }
    if (P._hop) P._hop(dt);
    else if (P.land > 0){ P.land -= dt; const k = Math.max(0, P.land/.18); P.body.scale.set(1+.14*k, 1-.18*k, 1+.14*k); }
    else { const br = Math.sin(t*2.2 + P.opts.seed)*.025; P.body.scale.set(1-br*.5, 1+br, 1-br*.5); P.body.rotation.z = Math.sin(t*1.1 + P.opts.seed)*.04; }
    if (!P.hopping && cam && !P.lockFace){ P.heading = Math.atan2(cam.position.x - P.group.position.x, cam.position.z - P.group.position.z) + Math.sin(t*.4 + P.opts.seed)*.35; }
    let d = P.heading - rot; d = Math.atan2(Math.sin(d), Math.cos(d)); rot += d*Math.min(1, dt*8); P.body.rotation.y = rot;
    const emo = P.emo && P.emo.t > 0 ? P.emo.kind : null;
    if (P.emo){ P.emo.t -= dt; const k = 1 - Math.max(0, P.emo.t)/P.emo.max; bubble.scale.setScalar(.55*Math.min(1, k*6)*(1 + .06*Math.sin(t*8)));
      if (emo === 'joie' && !P.hopping){ P.body.position.y = Math.abs(Math.sin(t*9))*.14; if (Math.random() < .12) fx.spark(P.group.position.clone().add(new THREE.Vector3((Math.random()-.5)*.8, .9, (Math.random()-.5)*.8)), '#FFD58A'); }
      if (emo === 'surprise'){ P.body.position.y *= .9; P.body.rotation.x = -.18; }
      if (P.emo.t <= 0){ P.emo = null; bubble.visible = false; P.body.position.y = 0; P.body.rotation.x = 0; } }
    blinkT -= dt; if (blinkT < 0) blinkT = 2 + Math.random()*4;
    perso.humeur(emo || (blinkT < .12 ? 'clin' : 'normal'));
    // la tête et la queue vivent un peu ; plus fort quand le personnage est content
    const vif = emo === 'joie' ? 2.6 : 1, ph = P.opts.seed || 0;
    perso.cou.rotation.set(emo === 'surprise' ? -.12 : Math.sin(t*1.3 + ph)*.03, Math.sin(t*.55 + ph)*.12, Math.sin(t*.9 + ph)*.05*vif);
    if (perso.queue) perso.queue.rotation.set(P.hopping ? .35 : 0, Math.sin(t*(emo === 'joie' ? 11 : 1.8) + ph)*.16, 0);
    ring.scale.setScalar(1 + .06*Math.sin(t*3)); ring.position.y = P.group.position.y > -50 ? .03 : 0;
    shadow.material.opacity = P.hopping ? .12 : .22;
    if (P.pet){ const pp = P.pet, fly = pp.userData.fly, off = new THREE.Vector3(Math.sin(rot + 2.3)*.75, fly ? 1.2 + Math.sin(t*2)*.12 : 0, Math.cos(rot + 2.3)*.75);
      if (P.opts.pet === 'luciole') off.set(Math.cos(t*1.6)*.7, 1.3 + Math.sin(t*2.3)*.2, Math.sin(t*1.6)*.7);
      const tgt = P.group.position.clone().add(off); if (!fly && P.hopping) tgt.y = P.group.position.y;
      const dist = pp.position.distanceTo(tgt); pp.position.lerp(tgt, Math.min(1, dt*(P.hopping ? 7 : 3))); resolve(pp.position, .28, M_WORLD, { lift:0 });
      if (!fly && dist > .08) pp.position.y += Math.abs(Math.sin(t*12))*.12;
      pp.rotation.y = Math.atan2((cam?cam.position.x:0) - pp.position.x, (cam?cam.position.z:0) - pp.position.z);
      const wl = pp.getObjectByName('wl'), wr = pp.getObjectByName('wr'); if (wl){ const f = Math.sin(t*(P.opts.pet==='luciole'?30:10))*.6; wl.rotation.z = f; wr.rotation.z = -f; } }
  };
  P.build();
  return P;
}

// petits effets : poussière d'atterrissage + étincelles de traînée
function createFX(scene){
  const puffTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), g = x.createRadialGradient(32,32,0,32,32,32);
    g.addColorStop(0,'rgba(255,255,255,.9)'); g.addColorStop(1,'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0,0,64,64); return new THREE.CanvasTexture(c); })();
  const pool = [];
  for (let k=0;k<90;k++){ const s = new THREE.Sprite(new THREE.SpriteMaterial({map:puffTex, transparent:true, depthWrite:false, opacity:0})); s.visible = false; scene.add(s); pool.push({s, life:0, max:1, v:new THREE.Vector3(), grow:0, add:false}); }
  const sparkPool = [];
  for (let k=0;k<70;k++){ const s = new THREE.Sprite(new THREE.SpriteMaterial({map:getGlow(), transparent:true, depthWrite:false, blending:THREE.AdditiveBlending, opacity:0})); s.visible = false; scene.add(s); sparkPool.push({s, life:0, max:1, v:new THREE.Vector3(), grow:0}); }
  const take = arr => arr.find(p => p.life <= 0) || arr[0];
  return {
    puff(pos, n=6){ for (let k=0;k<n;k++){ const p = take(pool), a = Math.random()*Math.PI*2; p.s.position.copy(pos).add(new THREE.Vector3(Math.cos(a)*.3, .1, Math.sin(a)*.3));
      p.v.set(Math.cos(a)*1.2, .5 + Math.random()*.4, Math.sin(a)*1.2); p.life = p.max = .55 + Math.random()*.3; p.grow = 1.2; p.s.scale.setScalar(.35); p.s.material.color.set('#efe4cc'); p.s.visible = true; } },
    spark(pos, color){ const p = take(sparkPool); p.s.position.copy(pos).add(new THREE.Vector3((Math.random()-.5)*.3, (Math.random()-.5)*.3, (Math.random()-.5)*.3)); p.v.set(0, .3, 0); p.life = p.max = .5; p.grow = -.3; p.s.scale.setScalar(.3); p.s.material.color.set(color); p.s.visible = true; },
    burst(pos, color, n=24){ for (let k=0;k<n;k++){ const p = take(sparkPool), a = Math.random()*Math.PI*2, e = Math.random()*1.2; p.s.position.copy(pos); p.v.set(Math.cos(a)*Math.cos(e)*3, Math.sin(e)*3+1, Math.sin(a)*Math.cos(e)*3); p.life = p.max = .8 + Math.random()*.4; p.grow = -.2; p.s.scale.setScalar(.35); p.s.material.color.set(color); p.s.visible = true; } },
    update(dt){ [...pool, ...sparkPool].forEach(p => { if (p.life <= 0) return; p.life -= dt; const k = Math.max(0, p.life/p.max);
      p.s.position.addScaledVector(p.v, dt); p.v.multiplyScalar(1 - dt*2.5); p.s.scale.addScalar(p.grow*dt); p.s.material.opacity = k*.8; if (p.life <= 0) p.s.visible = false; }); }
  };
}

export { AVATARS, estFeminin, animalDe, avatarDe, COLORS, ACCESSORIES, PETS, createPawn, createFX };

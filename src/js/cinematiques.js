import * as THREE from 'three';
import { jeter } from './trait-manga.js';
import { avatarDe } from './pions.js';
import { UNIVERS } from '../data/etages.js';
// L'Arbre-Monde — étape 4 : cinématiques « Rencontre » (10 secteurs)
import { ease, c01, seg, back, V, std, add, glow, motes, pawnAt, faceTo, arrival, isShared } from './cine-kit.js';
import { buildNature, buildScience, buildCraft, buildArts } from './cine-secteurs-a.js';
import { buildTeach, buildTaste, buildTravel, buildCivic } from './cine-secteurs-b.js';

const SECTORS = {
  numerique:{ label:UNIVERS.numerique, lieu:'Un studio de création, la nuit', color:'#58c8ff', jobs:[2,20,28,44], sample:2 },
  sante:{ label:UNIVERS.sante, lieu:'Une salle de soin, lumière du matin', color:'#F38F30', jobs:[3,9,15,18,21,23,31,35,46,48], sample:3 },
  vivant:{ label:UNIVERS.vivant, lieu:'Une prairie aux ruches, à l\'aube', color:'#9fd36b', jobs:[1,10,32,42,49], sample:49 },
  sciences:{ label:UNIVERS.sciences, lieu:'Un observatoire, sous les étoiles', color:'#B5DEF8', jobs:[5,13,16,24,40], sample:13 },
  batir:{ label:UNIVERS.batir, lieu:'Un atelier de charpente, poussière dorée', color:'#F3B030', jobs:[4,7,14,19,41,43], sample:4 },
  arts:{ label:UNIVERS.arts, lieu:'Une scène de théâtre, avant le lever de rideau', color:'#d38cff', jobs:[11,17,37,47,50], sample:17 },
  transmettre:{ label:UNIVERS.transmettre, lieu:'Une salle de classe, fin d\'après-midi', color:'#FFF5A9', jobs:[6,26,29,30], sample:6 },
  gout:{ label:UNIVERS.gout, lieu:'Un fournil, avant l\'aube', color:'#ffb86b', jobs:[8,25], sample:25 },
  voyage:{ label:UNIVERS.voyage, lieu:'Un quai de gare, au crépuscule', color:'#8fa8ff', jobs:[27,33,38,39], sample:33 },
  societe:{ label:UNIVERS.societe, lieu:'La maison commune, un soir', color:'#4fc49a', jobs:[12,22,34,36,45], sample:36 }
};
const sectorOf = num => Object.keys(SECTORS).find(k => SECTORS[k].jobs.includes(num)) || null;

// ---------------- Numérique : studio de création, la nuit ----------------
function buildTech(S, ctx){
  S.background = new THREE.Color('#0b0e1f'); S.fog = new THREE.Fog('#0b0e1f', 9, 26); S.environmentIntensity = .22;
  S.add(new THREE.HemisphereLight('#7d86ff', '#0a0b14', .55));
  const floor = add(new THREE.PlaneGeometry(40,40), std('#12152a',{ roughness:.32, metalness:.5 }), 0,0,0, S, false); floor.rotation.x = -Math.PI/2;
  const grid = new THREE.GridHelper(30, 40, '#58c8ff', '#1f2a5c'); grid.position.y = .004; grid.material.transparent = true; grid.material.opacity = .35; S.add(grid);
  const codeTex = (() => { const c = document.createElement('canvas'); c.width = 512; c.height = 1024; const x = c.getContext('2d'); x.fillStyle = '#081030'; x.fillRect(0,0,512,1024);
    const pal = ['#58c8ff','#8081BD','#FFD58A','#DFEABB','#F38F30','#B5DEF8']; let ind = 0;
    for (let y=16;y<1024;y+=22){ if (Math.random()<.12) { ind = Math.max(0, ind + (Math.random()<.5?-1:1)); continue; } let xx = 20 + ind*28; const n = 1 + (Math.random()*4|0);
      for (let k=0;k<n;k++){ const w = 20 + Math.random()*90; x.fillStyle = pal[(Math.random()*pal.length)|0]; x.globalAlpha = .75 + Math.random()*.25; x.fillRect(xx, y, w, 9); xx += w + 12; } }
    const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; return t; })();
  const wallTex = codeTex.clone(); wallTex.repeat.set(4, 1.2); wallTex.needsUpdate = true;
  const wall = add(new THREE.PlaneGeometry(16, 7), new THREE.MeshStandardMaterial({ color:'#000', emissive:'#fff', emissiveMap:wallTex, emissiveIntensity:.32 }), 0,3.3,-5.5, S, false);
  const deskM = std('#2a2f55',{ roughness:.4, metalness:.3 }), darkM = std('#15182c',{ roughness:.5, metalness:.4 });
  add(new THREE.BoxGeometry(2.8,.08,.95), deskM, 0,.64,-1.3, S); [-1.25,1.25].forEach(x => add(new THREE.BoxGeometry(.08,.62,.8), darkM, x,.31,-1.3, S));
  add(new THREE.BoxGeometry(.9,.04,.28), darkM, 0,.7,-1.05, S); add(new THREE.BoxGeometry(.84,.01,.22), new THREE.MeshStandardMaterial({ color:'#000', emissive:'#8081BD', emissiveIntensity:1.6 }), 0,.725,-1.05, S, false);
  add(new THREE.CylinderGeometry(.07,.06,.16,16), std('#F38F30'), .95,.76,-1.1, S);
  const screenM = new THREE.MeshStandardMaterial({ color:'#000', emissive:'#fff', emissiveMap:codeTex, emissiveIntensity:1.5 });
  [[-1.25,.42],[0,0],[1.25,-.42]].forEach(([x,ry]) => { const g = new THREE.Group(); g.position.set(x, 1.35, -1.62 + Math.abs(x)*.18); g.rotation.y = ry; S.add(g);
    add(new THREE.BoxGeometry(1.22,.76,.05), darkM, 0,0,0, g); add(new THREE.PlaneGeometry(1.14,.68), screenM, 0,0,.03, g, false); add(new THREE.BoxGeometry(.06,.5,.06), darkM, 0,-.5,-.02, g); });
  const scrL = new THREE.PointLight('#58c8ff', 14, 7, 1.6); scrL.position.set(0,1.4,-.9); S.add(scrL);
  const rim = new THREE.PointLight('#b36bff', 26, 12, 1.6); rim.position.set(-3.2,2.6,1.2); S.add(rim);
  const key = new THREE.SpotLight('#FFD58A', 40, 12, .6, .5, 1.4); key.position.set(2.4,4,2.2); key.target.position.set(0,.6,-.8); key.castShadow = true; key.shadow.mapSize.set(1024,1024); S.add(key, key.target);
  [-4.5,4.5].forEach(x => add(new THREE.BoxGeometry(.05,.05,12), new THREE.MeshStandardMaterial({ color:'#000', emissive:x<0?'#8081BD':'#58c8ff', emissiveIntensity:3 }), x,.03,-.5, S, false));
  const dots = motes(260, [-6,6,0,5,-5,3], '#58c8ff', .07); S.add(dots);
  // hologramme : un petit personnage de jeu en pixels qui s'assemble au-dessus du bureau
  const PIX = ['....GG....','...GLLG...','....GG....','..YYYYYY..','.YYYYYYYY.','YYWKYYWKYY','YYKKYYKKYY','YYPYYYYPYY','.YYYKKYYY.','..YYYYYY..'];
  const PC = { G:'#4f9a3f', L:'#8fd46a', Y:'#FFF5A9', W:'#ffffff', K:'#1a1a1a', P:'#f4a0a0' }, pm = {};
  const holo = new THREE.Group(); holo.position.set(0, 2.05, -1.25); S.add(holo); const cubes = [], cg = new THREE.BoxGeometry(.085,.085,.085);
  PIX.forEach((row, r) => [...row].forEach((ch, c) => { if (ch === '.') return; const m = pm[ch] || (pm[ch] = new THREE.MeshStandardMaterial({ color:PC[ch], emissive:PC[ch], emissiveIntensity:ch==='K'?.1:.9, transparent:true }));
    const mesh = new THREE.Mesh(cg, m); holo.add(mesh); const to = V((c-4.5)*.095, (4.5-r)*.095, 0), from = V((Math.random()-.5)*5, (Math.random()-.2)*3, (Math.random()-.5)*3 + 1.2);
    cubes.push({ mesh, from, to, d:Math.random()*.9, spin:V(Math.random()*6, Math.random()*6, 0) }); mesh.position.copy(from); }));
  const holoGlow = glow('#58c8ff', 2.2, holo, 0), holoBase = add(new THREE.CylinderGeometry(.5,.12,.9,24,1,true), new THREE.MeshBasicMaterial({ color:'#58c8ff', transparent:true, opacity:0, blending:THREE.AdditiveBlending, depthWrite:false, side:THREE.DoubleSide }), 0,1.35,-1.25, S, false);
  const pro = pawnAt(S, { avatar:avatarDe('platane', ctx.femme), colorId:'indigo', accessory:'casque', name:'' }, V(0,0,-.35), Math.PI);
  const spot = V(1.35,0,.25), player = pawnAt(S, { ...ctx.player, pet:'aucun' }, spot, 0); player.group.visible = false; faceTo(player, pro.group.position);
  const arrive = arrival(S, spot, '#58c8ff');
  const shots = [
    { d:3.4, a:[V(6,4.4,7), V(0,1.4,-2)], b:[V(3.6,2.6,4.3), V(0,1.35,-1.8)] },
    { d:3.4, a:[V(-1.7,1.85,1.35), V(0,1.85,-1.3)], b:[V(-.7,2.2,.95), V(0,2.05,-1.25)] },
    { d:3.9, a:[V(.7,1.55,3.7), V(.65,.95,-.3)], b:[V(.55,1.3,2.9), V(.65,.9,-.35)] }
  ];
  let met = false;
  return { shots, pawns:[pro, player], update(t, dt){
    codeTex.offset.y -= dt*.06; wallTex.offset.y -= dt*.02; dots.userData.tick(t);
    scrL.intensity = 13 + Math.sin(t*9)*1.2 + Math.sin(t*23)*.6;
    const u = seg(t, 3.5, 6.1);
    cubes.forEach(c => { const k = ease(c01((u - c.d*.35)/.62)); c.mesh.position.lerpVectors(c.from, c.to, k); c.mesh.rotation.set(c.spin.x*(1-k), c.spin.y*(1-k), 0); c.mesh.material.opacity = .25 + .75*k; });
    holoBase.material.opacity = .14*u*(t < 9.6 ? 1 : 0); holoGlow.material.opacity = .5*u;
    const hop = seg(t, 6.3, 7.6); holo.position.set(.65*ease(hop), 2.05 - .5*ease(hop) + Math.abs(Math.sin(t*3))*.12*u, -1.25 + 1.05*ease(hop)); holo.rotation.y = Math.sin(t*.9)*.35;
    if (t > 7) { const a = seg(t, 7, 7.9); player.group.visible = a > .3; player.group.scale.setScalar(back(c01((a-.3)/.7))); arrive(a); }
    if (t > 7.7 && !met){ met = true; faceTo(pro, spot); pro.emote('joie', 2.4); setTimeout(() => player.emote('joie', 2), 350); }
  } };
}

// ---------------- Soin : salle de soin, lumière du matin ----------------
function buildCare(S, ctx){
  S.background = new THREE.Color('#f3e7d3'); S.fog = new THREE.Fog('#f3e7d3', 12, 30); S.environmentIntensity = .55;
  S.add(new THREE.HemisphereLight('#fff6e6', '#b99a74', 1.1));
  const floor = add(new THREE.PlaneGeometry(40,40), std('#e3cda8',{ roughness:.75 }), 0,0,0, S, false); floor.rotation.x = -Math.PI/2;
  const wallM = std('#F7F4EC',{ roughness:.95 });
  const wall = add(new THREE.PlaneGeometry(20,9), wallM, 0,4.5,-4, S, false); wall.castShadow = false;
  const side = add(new THREE.PlaneGeometry(14,9), wallM, -5.5,4.5,1, S, false); side.rotation.y = Math.PI/2;
  add(new THREE.BoxGeometry(20,.5,.06), std('#DFEABB'), 0,.25,-3.96, S, false);
  // fenêtre ronde + rais de lumière
  const win = V(-2.6,2.7,-3.97); add(new THREE.CircleGeometry(1.15,48), new THREE.MeshStandardMaterial({ color:'#fff', emissive:'#fff3d6', emissiveIntensity:1.8 }), win.x,win.y,win.z, S, false);
  const wood = std('#b9875a',{ roughness:.7 }); const fr = add(new THREE.TorusGeometry(1.15,.08,10,48), wood, win.x,win.y,win.z+.02, S, false);
  add(new THREE.BoxGeometry(2.3,.06,.05), wood, win.x,win.y,win.z+.03, S, false); add(new THREE.BoxGeometry(.06,2.3,.05), wood, win.x,win.y,win.z+.03, S, false);
  const shaft = new THREE.MeshBasicMaterial({ color:'#fff1c9', transparent:true, opacity:.1, blending:THREE.AdditiveBlending, depthWrite:false, side:THREE.DoubleSide });
  [[0,0],[.3,.15],[-.25,.1]].forEach(([dx,dz]) => { const a = win.clone(), b = V(-.9+dx*2, 0, .2+dz*3), len = a.distanceTo(b); const m = add(new THREE.CylinderGeometry(1.05,1.6,len,24,1,true), shaft, 0,0,0, S, false);
    m.position.copy(a).lerp(b,.5); m.quaternion.setFromUnitVectors(V(0,1,0), a.clone().sub(b).normalize()); });
  const sun = new THREE.DirectionalLight('#ffe2b0', 2.6); sun.position.set(-5,8,-9); sun.target.position.set(0,0,0); sun.castShadow = true; Object.assign(sun.shadow.camera, { left:-7, right:7, top:7, bottom:-7 }); sun.shadow.mapSize.set(1024,1024); S.add(sun, sun.target);
  const fill = new THREE.PointLight('#fff4e0', 14, 14, 1.6); fill.position.set(3,3.4,3); S.add(fill);
  // lit + petit patient
  add(new THREE.BoxGeometry(2.4,.42,1.3), wood, -.4,.33,-1.9, S); add(new THREE.BoxGeometry(2.3,.24,1.22), std('#DAE0F3',{ roughness:.85 }), -.4,.66,-1.9, S);
  add(new THREE.BoxGeometry(1.2,.1,1.26), std('#B5DEF8',{ roughness:.9 }), .1,.8,-1.9, S); const pil = add(new THREE.SphereGeometry(.4,20,12), std('#FFFDF6',{ roughness:.9 }), -1.25,.86,-1.9, S); pil.scale.set(.7,.35,1.2);
  add(new THREE.BoxGeometry(.1,1.1,1.3), wood, -1.62,.8,-1.9, S);
  const patient = pawnAt(S, { avatar:'gland', colorId:'peach', accessory:'echarpe', name:'' }, V(-.55,.5,-1.8), .45, .72);
  const heart = glow('#F38F30', .3, patient.body, .9); heart.position.set(0,.66,.24);
  // soignant·e : stéthoscope
  const pro = pawnAt(S, { avatar:avatarDe('saule', ctx.femme), colorId:'viridian', accessory:'aucun', name:'' }, V(1.0,0,-1.05), 0);
  faceTo(pro, patient.group.position);
  const steelM = std('#2E2E2E',{ roughness:.35, metalness:.5 }), chromeM = std('#d8dde3',{ roughness:.2, metalness:.9 });
  const tube = add(new THREE.TorusGeometry(.155,.018,8,28,Math.PI*1.15), steelM, 0,.86,.0, pro.body, false); tube.rotation.set(Math.PI/2, 0, -Math.PI*.075);
  [-1,1].forEach(s => add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V(s*.14,.86,.07), V(s*.09,.74,.2), V(0,.62,.2)]), 12, .016, 6), steelM, 0,0,0, pro.body, false));
  const disc = add(new THREE.CylinderGeometry(.05,.05,.03,20), chromeM, 0,.61,.2, pro.body, false); disc.rotation.x = Math.PI/2;
  // décor : plantes, meuble, bocaux
  const pot = std('#c96f3b',{ roughness:.8 }), leaf = std('#4f8f3f',{ roughness:.8, flatShading:true }), leaf2 = std('#6aa24a',{ roughness:.8, flatShading:true });
  [[3.6,-3.2,1.2],[-4.6,-2.6,1]].forEach(([x,z,s]) => { add(new THREE.CylinderGeometry(.35*s,.26*s,.6*s,20), pot, x,.3*s,z, S); for (let k=0;k<6;k++) { const m = add(new THREE.IcosahedronGeometry(.35*s,1), k%2?leaf:leaf2, x+Math.cos(k)*.3*s, (.8+k*.16)*s, z+Math.sin(k*1.7)*.25*s, S); m.scale.set(1,.7,1); } });
  add(new THREE.BoxGeometry(1.6,1.2,.6), std('#FFFDF6',{ roughness:.8 }), 2.4,.6,-3.6, S);
  [['#B5DEF8',2],['#DFEABB',2.35],['#FFF5A9',2.7]].forEach(([c,x]) => add(new THREE.CylinderGeometry(.1,.1,.26,16), std(c,{ roughness:.3, transparent:true, opacity:.85 }), x,1.33,-3.55, S));
  // ligne de battement de cœur : se dessine, puis un pouls la parcourt
  const pts = []; for (let x=-.4;x<=5.2;x+=.035){ const p = ((x+.4) % 1.9)/1.9; let y = 0;
    const G = (m, w) => { const v = (p-m)/w; return Math.exp(-v*v); }; y += .06*G(.2,.04) - .08*G(.44,.015) + .55*G(.49,.018) - .18*G(.54,.016) + .1*G(.75,.05); pts.push(V(x, 3.3 + y, -3.3)); }
  const curve = new THREE.CatmullRomCurve3(pts), SEGS = 700, ecgGeo = new THREE.TubeGeometry(curve, SEGS, .028, 6), ecg = add(ecgGeo, new THREE.MeshStandardMaterial({ color:'#F38F30', emissive:'#F38F30', emissiveIntensity:1.6 }), 0,0,0, S, false);
  const pulse = glow('#FFD58A', .8, S, 0);
  const dust = motes(220, [-4,3,0,4.5,-3.5,2.5], '#FFE38A', .06); S.add(dust);
  // pousse qui germe entre les deux personnages
  const spot = V(2.55,0,.5), player = pawnAt(S, { ...ctx.player, pet:'aucun' }, spot, 0); player.group.visible = false;
  const sprout = new THREE.Group(); sprout.position.set(1.75,0,-.1); S.add(sprout);
  add(new THREE.CylinderGeometry(.16,.12,.26,20), pot, 0,.13,0, sprout); add(new THREE.CylinderGeometry(.15,.15,.02,20), std('#6b4a2e'), 0,.26,0, sprout, false);
  const stem = add(new THREE.CylinderGeometry(.018,.026,.42,8).translate(0,.21,0), leaf2, 0,.26,0, sprout); stem.scale.y = 0;
  const leaves = [-1,1].map(s => { const l = add(new THREE.SphereGeometry(.12,14,10), leaf2, s*.1,.66,0, sprout); l.scale.setScalar(0); l.userData.s = s; return l; });
  const sproutGlow = glow('#FFD58A', 1.4, sprout, 0); sproutGlow.position.y = .6;
  const arrive = arrival(S, spot, '#FFD58A');
  const shots = [
    { d:3.4, a:[V(5.6,3.5,6.6), V(-.2,1.7,-2.2)], b:[V(4.3,2.8,5.3), V(-.2,1.6,-2)] },
    { d:3.4, a:[V(-2.4,1.45,.9), V(.15,.95,-1.6)], b:[V(-1.75,1.25,.45), V(.25,.95,-1.5)] },
    { d:3.9, a:[V(1.4,1.5,4.3), V(1.75,.8,-.3)], b:[V(1.6,1.2,3.4), V(1.75,.75,-.35)] }
  ];
  let met = false, happy = false;
  return { shots, pawns:[pro, patient, player], update(t, dt){
    dust.userData.tick(t);
    const draw = ease(seg(t, .3, 3.2)); ecgGeo.setDrawRange(0, Math.floor(draw*SEGS)*36);
    const beat = Math.exp(-((t*1.2) % 1)*7);
    heart.scale.setScalar(.22 + .2*beat); heart.material.opacity = .5 + .5*beat;
    if (draw >= 1){ const u = (t*.32) % 1; curve.getPointAt(u, pulse.position); pulse.material.opacity = .9; pulse.scale.setScalar(.6 + .5*beat); } else if (draw > 0){ curve.getPointAt(draw, pulse.position); pulse.material.opacity = .9; }
    ecg.material.emissiveIntensity = 1.4 + beat*.8;
    if (t > 5.4 && !happy){ happy = true; patient.emote('joie', 2.2); }
    if (t > 6.9){ const a = seg(t, 6.9, 7.8); player.group.visible = a > .3; player.group.scale.setScalar(back(c01((a-.3)/.7))); arrive(a); faceTo(player, pro.group.position); }
    if (t > 7.6 && !met){ met = true; faceTo(pro, spot); pro.emote('joie', 2.4); setTimeout(() => player.emote('joie', 2), 350); }
    const g = seg(t, 7.8, 9.4); stem.scale.y = ease(g); leaves.forEach(l => { const k = back(seg(t, 8.6, 9.5)); l.scale.set(k*1.1, k*.35, k*.7); l.rotation.z = -l.userData.s*.5; l.position.y = .26 + .4*ease(g); });
    sproutGlow.material.opacity = Math.sin(Math.PI*seg(t, 8.4, 10.4))*.8;
  } };
}

const BUILDERS = { numerique:buildTech, sante:buildCare, vivant:buildNature, sciences:buildScience, batir:buildCraft, arts:buildArts, transmettre:buildTeach, gout:buildTaste, voyage:buildTravel, societe:buildCivic };
const CSS = `
#cine{position:absolute;inset:0;z-index:60;pointer-events:none;display:none}
#cine.on{display:block;pointer-events:auto}
.cn-bar{position:absolute;left:0;right:0;height:0;background:#050807;transition:height .7s cubic-bezier(.2,.8,.2,1)}
.cn-bar.top{top:0}.cn-bar.bot{bottom:0}
#cine.bars .cn-bar{height:11cqh}
.cn-cap{position:absolute;left:5cqw;bottom:2.2cqh;display:flex;flex-direction:column;gap:.6cqh;color:#F7F4EC;max-width:60cqw}
.cn-kick{font-size:1.6cqh;font-weight:700;letter-spacing:.24em;text-transform:uppercase;color:var(--sc);opacity:0;transform:translateY(1cqh);transition:opacity .6s,transform .6s}
.cn-lieu{font-size:2.1cqh;color:#cfc9b8;opacity:0;transition:opacity .6s}
.cn-who{display:flex;flex-direction:column;gap:.3cqh;opacity:0;transform:translateY(1.4cqh);transition:opacity .7s,transform .7s}
.cn-who b{font-family:'Noto Serif KR',Georgia,serif;font-weight:900;font-size:3.6cqh;letter-spacing:-.02em;line-height:1.05}
.cn-who span{font-size:1.9cqh;color:#e9e3d3;text-wrap:pretty}
#cine.k .cn-kick{opacity:1;transform:none}#cine.k .cn-lieu{opacity:1}
#cine.w .cn-lieu{opacity:0}#cine.w .cn-who{opacity:1;transform:none}
.cn-cap .cn-row{position:relative;min-height:6.4cqh}
.cn-cap .cn-row>*{position:absolute;left:0;bottom:0;white-space:nowrap}
.cn-skip{position:absolute;right:3cqw;top:2.6cqh;font:inherit;font-size:1.7cqh;font-weight:700;color:#F7F4EC;background:rgba(255,255,255,.1);border:1px solid rgba(255,255,255,.28);border-radius:999px;min-height:44px;padding:0 2.2cqh;cursor:pointer;display:flex;align-items:center;gap:1cqh;opacity:0;transition:opacity .5s .4s,background .2s}
#cine.bars .cn-skip{opacity:1}.cn-skip:hover{background:rgba(255,255,255,.2)}
.cn-skip kbd{font:inherit;font-size:1.3cqh;opacity:.7;border:1px solid rgba(255,255,255,.4);border-radius:4px;padding:0 .6cqh}
.cn-tag{position:absolute;left:5cqw;top:3.6cqh;font-size:1.5cqh;font-weight:700;letter-spacing:.2em;text-transform:uppercase;color:#8c8778;opacity:0;transition:opacity .5s .4s}
#cine.bars .cn-tag{opacity:1}
.cn-fade{position:absolute;inset:0;background:#050807;opacity:0;transition:opacity .45s;pointer-events:none}
#cine.dark .cn-fade{opacity:1}
`;

function createCinema({ renderer, stage, reduced, setRender }){
  const st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);
  const root = document.createElement('div'); root.id = 'cine';
  root.innerHTML = `<div class="cn-bar top"></div><div class="cn-bar bot"></div><span class="cn-tag">Rencontre</span>
    <div class="cn-cap"><span class="cn-kick"></span><div class="cn-row"><span class="cn-lieu"></span><span class="cn-who"><b></b><span></span></span></div></div>
    <button class="cn-skip">Passer <kbd>Échap</kbd></button><div class="cn-fade"></div>`;
  stage.appendChild(root);
  let env = null, playing = false, skip = null;
  root.querySelector('.cn-skip').onclick = () => skip && skip();
  addEventListener('keydown', e => { if (playing && (e.key === 'Escape' || e.key === 'Enter')){ e.preventDefault(); skip && skip(); } });
  const wait = ms => new Promise(r => setTimeout(r, ms));
  const cap = s => s ? s[0].toUpperCase() + s.slice(1) : '';

  async function play(key, card, playerOpts){
    const B = BUILDERS[key], S0 = SECTORS[key]; if (!B || playing) return; playing = true;
    root.style.setProperty('--sc', S0.color);
    root.querySelector('.cn-kick').textContent = 'Rencontre · ' + S0.label; root.querySelector('.cn-lieu').textContent = S0.lieu;
    root.querySelector('.cn-who b').textContent = card.identity; root.querySelector('.cn-who span').textContent = cap(String(card.job).split('.')[0]) + '.';
    root.className = 'on'; void root.offsetWidth; root.classList.add('dark'); await wait(470); document.body.classList.add('cine-on');
    if (!env){ const pm = new THREE.PMREMGenerator(renderer); const es = new THREE.Scene(), g = new THREE.SphereGeometry(10, 32, 16), col = [], p = g.attributes.position, A = new THREE.Color('#ffffff'), Bc = new THREE.Color('#9aa3b5'), C = new THREE.Color('#3a3530'), tc = new THREE.Color();
      for (let i=0;i<p.count;i++){ const y = p.getY(i)/10; tc.copy(y > 0 ? Bc.clone().lerp(A, Math.pow(y,.6)) : Bc.clone().lerp(C, Math.min(1,-y*2))); col.push(tc.r, tc.g, tc.b); }
      g.setAttribute('color', new THREE.Float32BufferAttribute(col,3)); es.add(new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors:true, side:THREE.BackSide }))); env = pm.fromScene(es, .04).texture; pm.dispose(); }
    const S = new THREE.Scene(); S.environment = env;
    const cam = new THREE.PerspectiveCamera(34, 16/9, .1, 80), sz = new THREE.Vector2();
    const set = B(S, { player:playerOpts, femme:card.femme }), total = set.shots.reduce((a, s) => a + s.d, 0);
    let t = 0, done = false; skip = () => { done = true; };
    const tmpP = V(0,0,0), tmpT = V(0,0,0);
    setRender(window.__cineFn = dt => {
      t += dt; let acc = 0, sh = set.shots[set.shots.length-1], u = 1;
      for (const s of set.shots){ if (t < acc + s.d){ sh = s; u = (t - acc)/s.d; break; } acc += s.d; }
      const k = ease(c01(u)); tmpP.lerpVectors(sh.a[0], sh.b[0], k); tmpT.lerpVectors(sh.a[1], sh.b[1], k);
      if (!reduced.on){ tmpP.x += Math.sin(t*1.3)*.025; tmpP.y += Math.sin(t*1.7+1)*.018; }
      cam.position.copy(tmpP); cam.lookAt(tmpT);
      renderer.getSize(sz); if (Math.abs(cam.aspect - sz.x/sz.y) > 1e-3){ cam.aspect = sz.x/sz.y; cam.fov = cam.aspect >= 1 ? 34 : 56; cam.updateProjectionMatrix(); }
      set.update(t, dt); set.pawns.forEach(P => P.update(t, dt, cam));
      renderer.render(S, cam);
      if (t >= total) done = true;
    });
    window.__cineSeek = T => { while (t < T - 1e-3) window.__cineFn(Math.min(1/30, T - t)); };
    root.classList.add('bars'); root.classList.remove('dark');
    setTimeout(() => root.classList.add('k'), 600);
    const whoAt = set.shots[0].d + set.shots[1].d + .25;
    while (!done){ await wait(60); if (t >= whoAt) root.classList.add('w'); }
    root.classList.add('dark'); await wait(470);
    setRender(null); set.pawns.forEach(P => { S.remove(P.group); jeter(P.body); }); S.traverse(o => { if (o.geometry) o.geometry.dispose(); [].concat(o.material || []).forEach(m => { if (m.map && !isShared(m.map)) m.map.dispose(); if (m.emissiveMap) m.emissiveMap.dispose(); m.dispose(); }); });
    root.classList.remove('bars', 'k', 'w'); document.body.classList.remove('cine-on'); await wait(60); root.classList.remove('dark'); await wait(460);
    root.className = ''; playing = false; skip = null;
  }
  return { play, maybe: (card, p) => { const k = sectorOf(card.num); return k ? play(k, card, p) : Promise.resolve(); }, get playing(){ return playing; } };
}

export { SECTORS, sectorOf, createCinema };

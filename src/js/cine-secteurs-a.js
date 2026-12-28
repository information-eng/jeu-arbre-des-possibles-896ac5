import * as THREE from 'three';
// L'Arbre-Monde — cinématiques « Rencontre » : nature, sciences, construire, création
import { glowTex, ease, easeOut, c01, seg, back, V, std, emi, add, glow, motes, pawnAt, faceTo, meet, drawTube, skyDome, sunLight, floor } from './cine-kit.js';
import { avatarDe } from './pions.js';

const MEET3 = (x, z) => [{ d:3.9, a:[V(x+.6,2.1,z+6), V(x,1.05,z-.1)], b:[V(x+.35,1.75,z+4.9), V(x,1,z-.15)] }];

// ---------------- Nature : prairie aux ruches, à l'aube ----------------
function buildNature(S, ctx){
  S.background = new THREE.Color('#f6dcc0'); S.fog = new THREE.Fog('#f6dcc0', 12, 40); S.environmentIntensity = .5;
  skyDome(S, '#bcd9ef', '#fbe1bf', '#9cc46c');
  S.add(new THREE.HemisphereLight('#fff1d8', '#6f8f4a', 1));
  sunLight(S, '#ffd49a', 2.6, V(7,5,-9)); const sunDisc = glow('#ffcf80', 12, S, .95, false); sunDisc.position.set(9,4,-26);
  floor(S, '#8dbb5c', { roughness:.95 }, 80);
  [['#7aa857',-14,-22,11],['#9cc46c',6,-26,14],['#86b25f',22,-20,10],['#a9cd78',-26,-14,9]].forEach(([c,x,z,r]) => { const h = add(new THREE.SphereGeometry(r,32,16), std(c,{ roughness:1 }), x,-r*.62,z, S, false); h.scale.y = .6; });
  const grass = new THREE.InstancedMesh(new THREE.ConeGeometry(.05,.34,4), std('#6f9e45',{ roughness:.9 }), 1100), o = new THREE.Object3D();
  for (let i=0;i<1100;i++){ o.position.set((Math.random()-.5)*18, .15, -7 + Math.random()*11); o.rotation.set((Math.random()-.5)*.5, 0, (Math.random()-.5)*.5); o.scale.setScalar(.6+Math.random()*.9); o.updateMatrix(); grass.setMatrixAt(i, o.matrix); } S.add(grass);
  const wood = std('#b9875a',{ roughness:.7 }), hiveCols = [std('#f3d58a',{ roughness:.7 }), std('#e9c46a',{ roughness:.7 })], hives = [V(-1.5,0,-2.3), V(.35,0,-2.9), V(2.2,0,-2.4)];
  hives.forEach((h, k) => { const g = new THREE.Group(); g.position.copy(h); g.rotation.y = (k-1)*.25; g.scale.setScalar(1.45); S.add(g);
    add(new THREE.BoxGeometry(.72,.14,.62), wood, 0,.07,0, g); for (let j=0;j<3;j++) add(new THREE.BoxGeometry(.62,.3,.52), hiveCols[j%2], 0,.3+j*.31,0, g);
    add(new THREE.BoxGeometry(.78,.08,.68), wood, 0,1.12,0, g); add(new THREE.BoxGeometry(.22,.035,.02), std('#3a2a1c'), 0,.2,.265, g, false); });
  const petals = ['#FFF5A9','#F38F30','#DAE0F3','#f4a0a0','#ffffff','#B5DEF8'], stemM = std('#4f8f3f'), headG = new THREE.IcosahedronGeometry(.075,1), flowers = [];
  for (let i=0;i<90;i++){ const a = Math.random()*Math.PI*2, r = 1 + Math.random()*4.2, x = .35 + Math.cos(a)*r, z = -2 + Math.sin(a)*r*.7; if (z > 1.6) continue;
    const g = new THREE.Group(); g.position.set(x,0,z); S.add(g); const h = .2 + Math.random()*.25;
    add(new THREE.CylinderGeometry(.012,.014,h,5).translate(0,h/2,0), stemM, 0,0,0, g, false); const head = add(headG, std(petals[i%petals.length],{ roughness:.7, emissive:petals[i%petals.length], emissiveIntensity:.08 }), 0,h,0, g, false);
    head.scale.set(1,.55,1); g.scale.setScalar(0); flowers.push({ g, d:r/5.2 }); }
  const beeM = std('#ffc930',{ emissive:'#ffb000', emissiveIntensity:.5, roughness:.4 }), bandM = std('#2a2118'), wingM = new THREE.MeshStandardMaterial({ color:'#fff', transparent:true, opacity:.6, roughness:.2 }), bees = [];
  for (let i=0;i<34;i++){ const b = new THREE.Group(); S.add(b); const body = add(new THREE.SphereGeometry(.045,10,8), beeM, 0,0,0, b, false); body.scale.set(1,.85,1.35);
    add(new THREE.TorusGeometry(.043,.009,4,12), bandM, 0,0,0, b, false); const w = [-1,1].map(s => { const m = add(new THREE.SphereGeometry(.032,8,6), wingM, s*.035,.035,0, b, false); m.scale.set(1.3,.2,.8); return m; });
    bees.push({ b, w, h:hives[i%3], ph:Math.random()*6.28, sp:1.2+Math.random()*1.3, r:.35+Math.random()*.5, dir:Math.random()<.5?-1:1 }); }
  const honey = glow('#FFD58A', 0, S, .9); honey.position.set(.35,2.1,-2.9);
  const pollen = motes(200, [-6,6,0,3.5,-6,2], '#FFE38A', .06, .1); S.add(pollen);
  const pro = pawnAt(S, { avatar:avatarDe('chene', ctx.femme), colorId:'tea', accessory:'fleurs', name:'' }, V(.3,0,-1.05), 0);
  const m = meet(S, ctx, pro, V(1.65,0,-.45), '#9fd36b');
  const shots = [
    { d:3.4, a:[V(6.5,3.2,7.5), V(.3,1,-2.2)], b:[V(4.4,2.2,5.2), V(.3,.9,-2)] },
    { d:3.4, a:[V(-4.4,2.7,2.3), V(0,1.2,-2.6)], b:[V(-3.4,2.2,1.3), V(.2,1.3,-2.6)] },
    ...MEET3(1, -.75)
  ];
  return { shots, pawns:[pro, m.player], update(t){
    pollen.userData.tick(t);
    flowers.forEach(f => f.g.scale.setScalar(back(seg(t, 3.3 + f.d*2.2, 4.1 + f.d*2.2))));
    const out = ease(seg(t, 3.4, 5.6));
    bees.forEach((e, i) => { const a = e.ph + t*e.sp*e.dir, r = e.r + out*(1.2 + (i%5)*.45);
      e.b.position.set(e.h.x + Math.cos(a)*r, 1.3 + Math.sin(t*2.3+e.ph)*.18 + out*Math.sin(a*2)*.25, e.h.z + Math.sin(a)*r*.75); e.b.rotation.y = -a*e.dir + (e.dir>0?Math.PI:0);
      e.w.forEach((w, k) => w.rotation.z = (k?1:-1)*(.3 + Math.sin(t*60+i)*.5)); });
    const hb = seg(t, 5, 6.2); honey.scale.setScalar(3.2*hb + Math.sin(t*3)*.2*hb); honey.material.opacity = .7*hb;
    m.tick(t);
  } };
}

// ---------------- Sciences : observatoire sous les étoiles ----------------
function buildScience(S, ctx){
  S.background = new THREE.Color('#0a1030'); S.fog = new THREE.Fog('#0a1030', 9, 26); S.environmentIntensity = .25;
  skyDome(S, '#050a24', '#1d2a66', '#0a1030');
  S.add(new THREE.HemisphereLight('#6d7cff', '#0a0b14', .55));
  const n = 900, sp = new Float32Array(n*3); for (let i=0;i<n;i++){ const u = Math.random()*Math.PI*2, v = Math.acos(Math.random()*.95), r = 45; sp.set([Math.sin(v)*Math.cos(u)*r, Math.cos(v)*r - 4, Math.sin(v)*Math.sin(u)*r], i*3); }
  const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.BufferAttribute(sp,3));
  const stars = new THREE.Points(sg, new THREE.PointsMaterial({ map:glowTex(), color:'#fff', size:.35, transparent:true, depthWrite:false, blending:THREE.AdditiveBlending, fog:false })); S.add(stars);
  add(new THREE.CylinderGeometry(6.5,6.5,.2,64), std('#1c2248',{ roughness:.35, metalness:.5 }), 0,-.1,0, S, false);
  add(new THREE.TorusGeometry(6.4,.05,6,96), emi('#58c8ff', 1.2), 0,.01,0, S, false).rotation.x = Math.PI/2;
  const ribM = std('#2b3366',{ metalness:.6, roughness:.4 });
  for (let k=0;k<6;k++){ const r = add(new THREE.TorusGeometry(7,.07,6,64,Math.PI), ribM, 0,0,0, S, false); r.rotation.y = k*Math.PI/6 + .26; }
  const steel = std('#DAE0F3',{ metalness:.7, roughness:.3 }), dark = std('#20264a',{ metalness:.4 });
  const tel = new THREE.Group(); tel.position.set(-1.3,0,-1.7); S.add(tel);
  [0,2.1,4.2].forEach(a => { const l = add(new THREE.CylinderGeometry(.03,.04,1.1,8), dark, Math.cos(a)*.3,.5,Math.sin(a)*.3, tel); l.rotation.set(Math.sin(a)*.28, 0, -Math.cos(a)*.28); });
  add(new THREE.SphereGeometry(.1,16,12), dark, 0,1.05,0, tel); const tube = new THREE.Group(); tube.position.y = 1.05; tube.rotation.set(-.75, .35, 0); tel.add(tube);
  add(new THREE.CylinderGeometry(.14,.19,1.7,24).translate(0,.45,0), steel, 0,0,0, tube); add(new THREE.CylinderGeometry(.2,.2,.08,24), dark, 0,1.3,0, tube);
  const lens = glow('#b5deff', .5, tube, .7); lens.position.y = 1.36;
  const key = new THREE.SpotLight('#b5deff', 34, 12, .6, .5, 1.4); key.position.set(2.4,4,2.4); key.target.position.set(0,.6,-1); key.castShadow = true; key.shadow.mapSize.set(1024,1024); S.add(key, key.target);
  const rim = new THREE.PointLight('#b36bff', 22, 12, 1.6); rim.position.set(-3.2,2.4,1); S.add(rim);
  const lamp = new THREE.PointLight('#FFD58A', 8, 5, 1.6); lamp.position.set(1.4,.6,-1.2); S.add(lamp); add(new THREE.BoxGeometry(.9,.6,.5), dark, 1.6,.3,-1.9, S); glow('#FFD58A', .6, S, .7).position.set(1.6,.72,-1.9);
  // constellation : un arbre qui se dessine dans le ciel
  const Z = -10, C = [[0,3.2],[0,4.6],[-1.3,5.6],[-2.1,6.8],[1.2,5.5],[2.3,6.5],[0,6],[-.7,7.4],[.8,7.5],[0,8.1]];
  const E = [[0,1],[1,2],[2,3],[1,4],[4,5],[1,6],[6,7],[6,8],[6,9]];
  const lineM = new THREE.LineBasicMaterial({ color:'#b5deff', transparent:true, opacity:.85, fog:false, blending:THREE.AdditiveBlending });
  const links = E.map(([a,b]) => { const g = new THREE.BufferGeometry().setFromPoints([V(C[a][0],C[a][1],Z), V(C[b][0],C[b][1],Z)]); const l = new THREE.Line(g, lineM); S.add(l); return { g, a, b, l }; });
  const starSp = C.map(([x,y]) => { const s = glow('#e8f4ff', 0, S, 1, false); s.position.set(x,y,Z); return s; });
  const tmp = V(0,0,0), comet = glow('#fff6d6', 1.4, S, 0, false), tail = glow('#9fd9ff', 3, S, 0, false);
  const pro = pawnAt(S, { avatar:avatarDe('hetre', ctx.femme), colorId:'uranian', accessory:'lunettes', name:'' }, V(0,0,-.8), Math.PI);
  const m = meet(S, ctx, pro, V(1.35,0,-.2), '#B5DEF8');
  const shots = [
    { d:3.4, a:[V(4.4,2.6,4.6), V(0,1.5,-2)], b:[V(3.2,2.1,3.4), V(0,1.9,-3)] },
    { d:3.4, a:[V(.9,1.2,2.4), V(0,5.2,-10)], b:[V(.5,1.1,1.5), V(0,5.7,-10)] },
    ...MEET3(.65, -.5)
  ];
  return { shots, pawns:[pro, m.player], update(t){
    stars.rotation.y = t*.004;
    const u = seg(t, 3.5, 6.3);
    links.forEach((L, i) => { const k = c01(u*E.length - i); const a = C[L.a], b = C[L.b]; L.g.setFromPoints([V(a[0],a[1],Z), V(a[0]+(b[0]-a[0])*k, a[1]+(b[1]-a[1])*k, Z)]); L.l.visible = k > 0; });
    starSp.forEach((s, i) => { const k = back(seg(u*E.length, i-1, i)); s.scale.setScalar(.9*k + Math.sin(t*3+i)*.08*k); });
    const cu = seg(t, 5.8, 7.6); tmp.set(-9 + cu*18, 9.5 - cu*3, -12); comet.position.copy(tmp); tail.position.copy(tmp).add(V(-.9,.3,0)); comet.material.opacity = tail.material.opacity = Math.sin(Math.PI*cu)*.9;
    lens.material.opacity = .5 + .3*Math.sin(t*2);
    m.tick(t);
  } };
}

// ---------------- Construire : atelier de charpente ----------------
function buildCraft(S, ctx){
  S.background = new THREE.Color('#2a1d14'); S.fog = new THREE.Fog('#2a1d14', 9, 24); S.environmentIntensity = .35;
  S.add(new THREE.HemisphereLight('#ffd9a8', '#3a2a1c', .7));
  floor(S, '#8a6040', { roughness:.8 });
  add(new THREE.PlaneGeometry(20,8), std('#5b3e28',{ roughness:.9 }), 0,4,-4, S, false);
  for (let k=0;k<14;k++) add(new THREE.BoxGeometry(.04,8,.03), std('#4a3220'), -9+k*1.4,4,-3.98, S, false);
  const winM = emi('#ffe0a8', 1.6); add(new THREE.PlaneGeometry(1.6,1.8), winM, -3,2.6,-3.97, S, false);
  const shaftM = new THREE.MeshBasicMaterial({ color:'#ffe2ad', transparent:true, opacity:.09, blending:THREE.AdditiveBlending, depthWrite:false, side:THREE.DoubleSide });
  { const a = V(-3,2.6,-3.9), b = V(-1.4,0,-.8), s = add(new THREE.CylinderGeometry(.9,1.5,a.distanceTo(b),4,1,true), shaftM, 0,0,0, S, false); s.position.copy(a).lerp(b,.5); s.quaternion.setFromUnitVectors(V(0,1,0), a.clone().sub(b).normalize()); }
  const benchM = std('#a8743f',{ roughness:.7 }), darkW = std('#6b4a2e');
  add(new THREE.BoxGeometry(3,.12,1.1), benchM, 0,.7,-1.6, S); [[-1.35,-1.15],[1.35,-1.15],[-1.35,-2.05],[1.35,-2.05]].forEach(([x,z]) => add(new THREE.BoxGeometry(.1,.66,.1), darkW, x,.33,z, S));
  add(new THREE.BoxGeometry(.05,.05,.32), std('#2E2E2E',{ metalness:.6 }), 1.1,.8,-1.25, S).rotation.y = .5; add(new THREE.CylinderGeometry(.025,.025,.34,8), benchM, 1.0,.79,-1.35, S).rotation.set(0,0,Math.PI/2);
  add(new THREE.BoxGeometry(.9,.04,.12), std('#FFF5A9'), -1,.78,-1.3, S).rotation.y = -.2;
  [[-2.6,-3.2],[-2.3,-3.3],[2.7,-3.1]].forEach(([x,z], k) => add(new THREE.BoxGeometry(.18,2.6-k*.4,.18), benchM, x,1.3-k*.2,z, S).rotation.z = .12*(k-1));
  const shade = add(new THREE.ConeGeometry(.35,.3,24,1,true), std('#2E2E2E',{ side:THREE.DoubleSide, metalness:.4 }), 0,3.1,-1.5, S, false); add(new THREE.CylinderGeometry(.01,.01,2,4), std('#222'), 0,4.2,-1.5, S, false);
  glow('#FFD58A', 1, S, .9).position.set(0,2.95,-1.5);
  const key = new THREE.SpotLight('#ffd49a', 46, 10, .75, .5, 1.4); key.position.set(0,2.95,-1.5); key.target.position.set(0,.7,-1.4); key.castShadow = true; key.shadow.mapSize.set(1024,1024); S.add(key, key.target);
  const rim = new THREE.PointLight('#F38F30', 16, 10, 1.6); rim.position.set(3,2,1.5); S.add(rim);
  // la maquette de charpente qui s'assemble toute seule
  const beamM = std('#e0b27a',{ roughness:.6 }), frame = new THREE.Group(); frame.position.set(0,.76,-1.6); S.add(frame);
  const W = .5, D = .35, H = .5, beams = [], bx = (sx, sy, sz, x, y, z, rz=0, rx=0) => beams.push({ sx, sy, sz, to:V(x,y,z), rot:new THREE.Euler(rx,0,rz) });
  bx(2*W,.05,.05, 0,.025,-D); bx(2*W,.05,.05, 0,.025,D); bx(.05,.05,2*D, -W,.025,0); bx(.05,.05,2*D, W,.025,0);
  [[-W,-D],[W,-D],[-W,D],[W,D],[0,-D],[0,D]].forEach(([x,z]) => bx(.05,H,.05, x,H/2,z));
  bx(2*W,.05,.05, 0,H,-D); bx(2*W,.05,.05, 0,H,D); bx(.05,.05,2*D, -W,H,0); bx(.05,.05,2*D, W,H,0);
  const rl = Math.hypot(W, .36); [-D, 0, D].forEach(z => { bx(rl,.05,.05, -W/2,H+.18,z, Math.atan2(.36,W)); bx(rl,.05,.05, W/2,H+.18,z, -Math.atan2(.36,W)); });
  bx(.05,.05,2*D+.16, 0,H+.36,0); bx(.04,.3,.04, -W/2,H/2,D, .9); bx(.04,.3,.04, W/2,H/2,-D, -.9);
  beams.forEach((b, i) => { b.m = add(new THREE.BoxGeometry(b.sx,b.sy,b.sz), beamM, 0,0,0, frame); b.from = V((Math.random()-.5)*3, 1.2+Math.random()*1.2, (Math.random()-.2)*2); b.spin = V(Math.random()*8, Math.random()*8, Math.random()*8); b.d = i/beams.length; b.m.position.copy(b.from); b.m.visible = false; });
  const done = glow('#FFD58A', 0, frame, .8); done.position.y = .5;
  const dust = motes(240, [-4,3,0,3.5,-3.5,2], '#FFD58A', .05, .08); S.add(dust);
  const pro = pawnAt(S, { avatar:avatarDe('hetre', ctx.femme), colorId:'pumpkin', accessory:'sac', name:'' }, V(-.1,0,-.45), Math.PI);
  const m = meet(S, ctx, pro, V(1.3,0,.25), '#F3B030');
  const shots = [
    { d:3.4, a:[V(5.6,3.8,6.6), V(0,1.3,-2)], b:[V(3.5,2.5,4.3), V(0,1.2,-1.8)] },
    { d:3.4, a:[V(-1.7,1.55,.3), V(0,1.0,-1.6)], b:[V(-1.05,1.4,-.2), V(0,1.05,-1.6)] },
    ...MEET3(.6, -.1)
  ];
  return { shots, pawns:[pro, m.player], update(t){
    dust.userData.tick(t);
    const u = seg(t, 3.3, 6.3);
    beams.forEach(b => { const k = ease(c01((u - b.d*.62)/.38)); b.m.visible = u > b.d*.62 - .02; b.m.position.lerpVectors(b.from, b.to, k); b.m.rotation.set(b.rot.x + b.spin.x*(1-k), b.spin.y*(1-k), b.rot.z + b.spin.z*(1-k)); });
    const g = seg(t, 6.1, 7.2); done.scale.setScalar(2.4*Math.sin(Math.PI*g)); frame.rotation.y = Math.sin(t*.5)*.25;
    key.intensity = 44 + Math.sin(t*1.3)*2;
    m.tick(t);
  } };
}

// ---------------- Création : scène de théâtre ----------------
function buildArts(S, ctx){
  S.background = new THREE.Color('#140a1c'); S.fog = new THREE.Fog('#140a1c', 10, 26); S.environmentIntensity = .25;
  S.add(new THREE.HemisphereLight('#ff9ec6', '#120814', .35));
  add(new THREE.PlaneGeometry(60,60), std('#1b1020'), 0,-.6,0, S, false).rotation.x = -Math.PI/2;
  add(new THREE.BoxGeometry(12,.6,7), std('#6b4a32',{ roughness:.55 }), 0,-.3,-.7, S, false);
  for (let k=0;k<12;k++) add(new THREE.BoxGeometry(.02,.001,7), std('#4d3422'), -5.5+k,.001,-.7, S, false);
  const velvet = (c) => std(c,{ roughness:.75, side:THREE.DoubleSide }), fold = (w, h, amp, n) => { const g = new THREE.PlaneGeometry(w,h,64,1), p = g.attributes.position; for (let i=0;i<p.count;i++) p.setZ(i, Math.sin(p.getX(i)*n)*amp); g.computeVertexNormals(); return g; };
  add(fold(14,6,.18,5), velvet('#3a1440'), 0,3,-3.8, S, false);
  const curM = velvet('#b3263a'), halves = [-1,1].map(s => { const g = new THREE.Group(); g.position.set(s*1.6,0,2.2); S.add(g); const c = add(fold(3.3,5.2,.14,7), curM, 0,2.6,0, g); c.receiveShadow = true; return { g, s }; });
  add(fold(12,1,.1,6), curM, 0,4.9,2.25, S, false); add(new THREE.BoxGeometry(12.4,.12,.2), std('#e0b060',{ metalness:.7, roughness:.3 }), 0,4.35,2.3, S, false);
  for (let k=0;k<11;k++){ glow('#FFD58A', .5, S, .8).position.set(-4+k*.8,.06,2.9); }
  const foot = new THREE.PointLight('#ffcf8a', 10, 6, 1.6); foot.position.set(0,.3,2.8); S.add(foot);
  for (let r=0;r<3;r++) for (let k=0;k<9;k++){ const x = -4 + k + (r%2)*.5; add(new THREE.BoxGeometry(.7,.9,.6), std('#2a0e1a'), x,-.15,5.4+r*1.1, S, false); }
  const spot = new THREE.SpotLight('#fff1d0', 0, 16, .32, .45, 1.2); spot.position.set(0,6,3.5); spot.target.position.set(0,0,-.6); spot.castShadow = true; spot.shadow.mapSize.set(1024,1024); S.add(spot, spot.target);
  const coneM = new THREE.MeshBasicMaterial({ color:'#fff1d0', transparent:true, opacity:0, blending:THREE.AdditiveBlending, depthWrite:false, side:THREE.DoubleSide });
  { const a = V(0,6,3.5), b = V(0,0,-.6), c = add(new THREE.CylinderGeometry(.08,1.1,a.distanceTo(b),32,1,true), coneM, 0,0,0, S, false); c.position.copy(a).lerp(b,.5); c.quaternion.setFromUnitVectors(V(0,1,0), a.clone().sub(b).normalize()); }
  const pool = add(new THREE.CircleGeometry(1.1,48), new THREE.MeshBasicMaterial({ color:'#fff1d0', transparent:true, opacity:0, blending:THREE.AdditiveBlending, depthWrite:false }), 0,.01,-.6, S, false); pool.rotation.x = -Math.PI/2;
  const rim = new THREE.PointLight('#b36bff', 20, 10, 1.6); rim.position.set(-3,2.5,-2.4); S.add(rim);
  // rubans de couleur qui s'enroulent autour de l'artiste
  const cols = ['#F38F30','#b36bff','#58c8ff','#FFF5A9','#f06d8a'], ribbons = cols.map((c, i) => {
    const pts = []; for (let k=0;k<=60;k++){ const u = k/60, a = i*1.26 + u*Math.PI*3.2*(i%2?1:-1), r = .7 + .35*Math.sin(u*3+i); pts.push(V(Math.cos(a)*r, .2 + u*2.4 + Math.sin(u*9+i)*.08, -.6 + Math.sin(a)*r)); }
    return drawTube(new THREE.CatmullRomCurve3(pts), .028, 180, emi(c, 1.8), S); });
  const sparks = motes(160, [-3,3,.2,4,-2.4,1.6], '#ffd0f0', .06, .25); S.add(sparks);
  const pro = pawnAt(S, { avatar:avatarDe('saule', ctx.femme), colorId:'indigo', accessory:'echarpe', name:'' }, V(0,0,-.6), 0);
  const m = meet(S, ctx, pro, V(1.4,0,-.05), '#d38cff');
  const shots = [
    { d:3.4, a:[V(0,1.7,8.6), V(0,1.8,-1)], b:[V(0,1.45,6.2), V(0,1.5,-1)] },
    { d:3.4, a:[V(-3,1.5,3), V(0,1.3,-.6)], b:[V(-2.1,1.9,2.2), V(0,1.5,-.6)] },
    ...MEET3(.7, -.3)
  ];
  return { shots, pawns:[pro, m.player], update(t){
    sparks.userData.tick(t);
    const o = ease(seg(t, .9, 3.2)); halves.forEach(h => { h.g.position.x = h.s*(1.6 + 3.3*o); h.g.scale.x = 1 - .45*o; });
    const L = seg(t, 2.6, 3.4); spot.intensity = 90*L; coneM.opacity = .07*L; pool.material.opacity = .22*L;
    const r = seg(t, 3.5, 6.4); ribbons.forEach((R, i) => R.set(ease(c01(r*1.25 - i*.06))));
    foot.intensity = 9 + Math.sin(t*5)*.6;
    m.tick(t);
  } };
}

export { buildNature, buildScience, buildCraft, buildArts };

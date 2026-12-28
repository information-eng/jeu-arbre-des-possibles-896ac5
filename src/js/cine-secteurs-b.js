import * as THREE from 'three';
// L'Arbre-Monde — cinématiques « Rencontre » : transmettre, goût, voyager, société
import { ease, easeOut, c01, seg, back, V, std, emi, add, glow, motes, pawnAt, faceTo, meet, drawTube, skyDome, sunLight, floor } from './cine-kit.js';
import { avatarDe } from './pions.js';

const MEET3 = (x, z) => [{ d:3.9, a:[V(x+.6,2.1,z+6), V(x,1.05,z-.1)], b:[V(x+.35,1.75,z+4.9), V(x,1,z-.15)] }];
const shaft = (S, a, b, r0, r1, color='#fff1c9', op=.1) => { const m = add(new THREE.CylinderGeometry(r0,r1,a.distanceTo(b),24,1,true), new THREE.MeshBasicMaterial({ color, transparent:true, opacity:op, blending:THREE.AdditiveBlending, depthWrite:false, side:THREE.DoubleSide }), 0,0,0, S, false);
  m.position.copy(a).lerp(b,.5); m.quaternion.setFromUnitVectors(V(0,1,0), a.clone().sub(b).normalize()); return m; };

// ---------------- Transmettre : salle de classe, fin d'après-midi ----------------
function buildTeach(S, ctx){
  S.background = new THREE.Color('#f2e6cf'); S.fog = new THREE.Fog('#f2e6cf', 12, 30); S.environmentIntensity = .55;
  S.add(new THREE.HemisphereLight('#fff3dc', '#b99a74', 1));
  floor(S, '#d9b98e', { roughness:.7 });
  const wallM = std('#F7F4EC',{ roughness:.95 }); add(new THREE.PlaneGeometry(20,9), wallM, 0,4.5,-4, S, false);
  const side = add(new THREE.PlaneGeometry(14,9), wallM, 5.5,4.5,1, S, false); side.rotation.y = -Math.PI/2;
  add(new THREE.BoxGeometry(20,.9,.05), std('#DFEABB'), 0,.45,-3.97, S, false);
  [-1.2,1.8].forEach(z => { add(new THREE.PlaneGeometry(1.6,2), emi('#fff1d0', 1.7), 5.47,2.4,z, S, false).rotation.y = -Math.PI/2; shaft(S, V(5.4,2.4,z), V(1.2,0,z+.9), .9, 1.5); });
  sunLight(S, '#ffd9a0', 2.4, V(9,6,1.5), V(0,0,-1));
  const wood = std('#b9875a',{ roughness:.7 });
  add(new THREE.BoxGeometry(4.6,2.1,.08), wood, 0,2.2,-3.96, S, false); add(new THREE.PlaneGeometry(4.4,1.9), std('#1f4a3a',{ roughness:.95 }), 0,2.2,-3.91, S, false);
  add(new THREE.BoxGeometry(4.4,.06,.14), wood, 0,1.15,-3.88, S, false); [-1.6,-1.4,1.3].forEach((x,k) => add(new THREE.BoxGeometry(.1,.03,.03), std(['#fff','#FFF5A9','#B5DEF8'][k]), x,1.19,-3.86, S, false));
  // dessin à la craie : un arbre qui pousse sur le tableau
  const Z = -3.89, chalk = emi('#f5f1e4', .9, { color:'#f5f1e4' }), P = (a) => a.map(([x,y]) => V(x,y,Z));
  const strokes = [
    P([[-1.4,1.42],[-.5,1.4],[.4,1.43],[1.4,1.41]]), P([[0,1.42],[.02,1.8],[-.02,2.2],[0,2.5]]),
    P([[0,1.95],[-.35,2.2],[-.7,2.45]]), P([[0,2.05],[.4,2.3],[.75,2.5]]), P([[0,2.4],[-.2,2.7],[-.3,2.85]]), P([[0,2.4],[.2,2.68],[.32,2.82]])
  ];
  [[-.75,2.55,.28],[.8,2.6,.28],[-.3,2.95,.24],[.35,2.93,.24],[0,2.8,.3]].forEach(([x,y,r]) => { const a = []; for (let k=0;k<=24;k++){ const u = k/24*Math.PI*2 + 1.6; a.push([x+Math.cos(u)*r*(1+.08*Math.sin(u*5)), y+Math.sin(u)*r*.85]); } strokes.push(P(a)); });
  strokes.push(P([[1.4,2.9],[1.55,2.9]]), P([[1.475,2.83],[1.475,2.97]]));
  const tubes = strokes.map(p => drawTube(new THREE.CatmullRomCurve3(p), .014, 80, chalk, S));
  const desk = std('#c89a6a',{ roughness:.7 }), metal = std('#6b7280',{ metalness:.5, roughness:.4 });
  [[-2.8,-1.4],[-2.8,.3],[2.8,-.9],[2.8,.8],[-2.8,2]].forEach(([x,z]) => { add(new THREE.BoxGeometry(1.1,.06,.6), desk, x,.62,z, S); [[-.5,-.25],[.5,-.25],[-.5,.25],[.5,.25]].forEach(([a,b]) => add(new THREE.CylinderGeometry(.02,.02,.6,6), metal, x+a,.3,z+b, S));
    add(new THREE.BoxGeometry(.45,.05,.4), std('#DAE0F3'), x,.4,z+.55, S); add(new THREE.BoxGeometry(.45,.4,.04), std('#DAE0F3'), x,.62,z+.76, S); });
  add(new THREE.BoxGeometry(1.6,.8,.7), wood, 2.2,.4,-3.1, S); add(new THREE.SphereGeometry(.14,20,14), std('#F38F30'), 1.8,.94,-3, S);
  const plane = () => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([0,0,.18, -.12,.02,-.1, 0,-.03,-.08, 0,0,.18, 0,-.03,-.08, .12,.02,-.1],3)); g.computeVertexNormals(); return g; };
  const paperM = std('#ffffff',{ side:THREE.DoubleSide, roughness:.8 }), planes = [0,1,2,3,4].map(i => { const m = add(plane(), paperM, 0,-5,0, S); m.visible = false;
    const a = V(-1.4+i*.7, 1.2+Math.random()*.3, -3.6), b = V(-2.5+i*1.3, 1.8+Math.random()*.8, 1.5+Math.random()), c = new THREE.QuadraticBezierCurve3(a, V((a.x+b.x)/2, 3.2, -1.2), b); return { m, c, d:i*.22 }; });
  const dust = motes(200, [-4,4,0,4,-3.6,2], '#fff3c9', .05, .08); S.add(dust);
  const pro = pawnAt(S, { avatar:avatarDe('platane', ctx.femme), colorId:'ucla', accessory:'lunettes', name:'' }, V(-1.5,0,-2.6), .35);
  const m = meet(S, ctx, pro, V(-.2,0,-1.9), '#FFF5A9');
  const shots = [
    { d:3.4, a:[V(4.6,3,5.6), V(0,1.7,-3)], b:[V(3,2.4,3.8), V(0,1.8,-3)] },
    { d:3.4, a:[V(.7,1.9,.6), V(0,2.2,-4)], b:[V(.35,2.05,-.3), V(0,2.2,-4)] },
    ...MEET3(-.85, -2.2)
  ];
  const tmp = V(0,0,0), tan = V(0,0,0);
  return { shots, pawns:[pro, m.player], update(t){
    dust.userData.tick(t);
    const u = seg(t, 3.4, 6.2), n = tubes.length; tubes.forEach((T, i) => T.set(u*n - i));
    planes.forEach(p => { const k = seg(t, 6.2 + p.d, 8.4 + p.d); p.m.visible = k > 0 && k < 1; if (!p.m.visible) return; const e = easeOut(k); p.c.getPoint(e, tmp); p.c.getTangent(e, tan); p.m.position.copy(tmp); p.m.lookAt(tmp.clone().add(tan)); p.m.rotateZ(Math.sin(t*4+p.d*9)*.3); });
    m.tick(t);
  } };
}

// ---------------- Goût : un fournil avant l'aube ----------------
function buildTaste(S, ctx){
  S.background = new THREE.Color('#1a1830'); S.fog = new THREE.Fog('#1a1830', 9, 24); S.environmentIntensity = .3;
  S.add(new THREE.HemisphereLight('#6a6fb0', '#1a1210', .5));
  floor(S, '#6b5140', { roughness:.8 });
  const brick = std('#8a4f38',{ roughness:.95 }); add(new THREE.PlaneGeometry(20,8), brick, 0,4,-4, S, false);
  for (let r=0;r<20;r++) add(new THREE.BoxGeometry(20,.025,.02), std('#6e3d2a'), 0,.2+r*.4,-3.98, S, false);
  add(new THREE.CircleGeometry(.7,40), emi('#8fb2ff', 1.1), 2.8,2.8,-3.97, S, false); add(new THREE.TorusGeometry(.7,.06,8,40), std('#3a2a1c'), 2.8,2.8,-3.95, S, false);
  // four à pain
  const oven = new THREE.Group(); oven.position.set(-1.9,0,-3); S.add(oven);
  add(new THREE.SphereGeometry(1.7,40,20,0,Math.PI*2,0,Math.PI/2), std('#a45a3c',{ roughness:.95 }), 0,.6,0, oven); add(new THREE.CylinderGeometry(1.72,1.8,.6,40), std('#7a4330',{ roughness:.95 }), 0,.3,0, oven);
  const mouth = add(new THREE.CircleGeometry(.62,32,0,Math.PI), emi('#ff8a2a', 2.2), 0,.62,1.69, oven, false);
  add(new THREE.TorusGeometry(.66,.08,8,32,Math.PI), std('#5a3222'), 0,.62,1.7, oven, false);
  const fire = new THREE.PointLight('#ff8a2a', 30, 9, 1.4); fire.position.set(0,.9,2.2); oven.add(fire); const fireGlow = glow('#ffa040', 2.6, oven, .7); fireGlow.position.set(0,.8,1.8);
  const key = new THREE.SpotLight('#ffd49a', 30, 10, .7, .5, 1.4); key.position.set(1.2,3.6,.8); key.target.position.set(.4,.8,-1.5); key.castShadow = true; key.shadow.mapSize.set(1024,1024); S.add(key, key.target);
  const wood = std('#b9875a',{ roughness:.7 });
  add(new THREE.BoxGeometry(2.6,.1,1.05), wood, .5,.8,-1.55, S); [[-.7,-1.15],[1.7,-1.15],[-.7,-1.95],[1.7,-1.95]].forEach(([x,z]) => add(new THREE.BoxGeometry(.1,.76,.1), std('#6b4a2e'), x,.38,z, S));
  const flour = add(new THREE.CircleGeometry(.6,24), new THREE.MeshStandardMaterial({ color:'#fff', transparent:true, opacity:.55, roughness:1 }), -.2,.852,-1.5, S, false); flour.rotation.x = -Math.PI/2; flour.scale.set(1.4,.8,1);
  const raw = new THREE.Color('#f1e3c4'), gold = new THREE.Color('#c6803e'), loaves = [];
  [[-.25,-1.35],[.35,-1.6],[.95,-1.35],[.2,-1.2],[.8,-1.8]].forEach(([x,z], i) => { const mat = std('#f1e3c4',{ roughness:.55 }); const l = add(new THREE.SphereGeometry(.2,24,16), mat, x,.86,z, S); l.rotation.y = i*.6; l.scale.set(1.4,.3,.8); loaves.push({ l, mat, d:i*.12 }); });
  [.1,.3].forEach(x => add(new THREE.CylinderGeometry(.13,.1,.18,20), std('#DAE0F3',{ roughness:.4 }), 1.55+x,.94,-1.8+x, S));
  const steam = motes(90, [-.5,1.3,.95,2.4,-1.9,-1.1], '#ffffff', .12, .35); steam.material.blending = THREE.NormalBlending; steam.material.opacity = 0; S.add(steam);
  const embers = motes(60, [-2.6,-1.2,.6,2.4,-1.6,-.9], '#ffb060', .05, .4); S.add(embers);
  const pro = pawnAt(S, { avatar:avatarDe('gland', ctx.femme), colorId:'peach', accessory:'echarpe', name:'' }, V(.45,0,-.6), Math.PI);
  const m = meet(S, ctx, pro, V(1.75,0,.05), '#ffb86b');
  const shots = [
    { d:3.4, a:[V(5.2,3.4,6.2), V(-.5,1.2,-2.4)], b:[V(3.4,2.4,4.2), V(-.3,1.1,-2)] },
    { d:3.4, a:[V(-2,2,1), V(.4,.9,-1.5)], b:[V(-1.3,1.75,.4), V(.45,.95,-1.5)] },
    ...MEET3(1.1, -.3)
  ];
  return { shots, pawns:[pro, m.player], update(t){
    steam.userData.tick(t); embers.userData.tick(t);
    const f = Math.sin(t*7)*.12 + Math.sin(t*17)*.06; fire.intensity = 30 + f*40; mouth.material.emissiveIntensity = 2.1 + f*2; fireGlow.material.opacity = .65 + f;
    loaves.forEach(L => { const k = ease(seg(t, 3.4 + L.d, 6.2 + L.d)); L.l.scale.y = .3 + .32*k; L.l.scale.x = 1.4 + .1*k; L.mat.color.copy(raw).lerp(gold, k); });
    steam.material.opacity = .35*seg(t, 5, 6.5);
    m.tick(t);
  } };
}

// ---------------- Voyager : quai de gare au crépuscule ----------------
function buildTravel(S, ctx){
  S.background = new THREE.Color('#e9a07a'); S.fog = new THREE.Fog('#d98c78', 14, 50); S.environmentIntensity = .45;
  skyDome(S, '#4a3f8a', '#f2a878', '#5a4a52');
  S.add(new THREE.HemisphereLight('#ffc8a0', '#3a3050', .8));
  sunLight(S, '#ffb070', 2.2, V(-12,4,-10), V(0,0,-1), 9); const sun = glow('#ffbf80', 14, S, .9, false); sun.position.set(-30,5,-40);
  add(new THREE.PlaneGeometry(120,60), std('#5a4a52',{ roughness:1 }), 0,-1,0, S, false).rotation.x = -Math.PI/2;
  add(new THREE.BoxGeometry(16,1,3.2), std('#a89a92',{ roughness:.9 }), 0,-.5,.2, S); add(new THREE.BoxGeometry(16,.012,.18), emi('#FFF5A9', .9), 0,.006,-1.3, S, false);
  const rail = std('#8a8f99',{ metalness:.8, roughness:.3 }); [-2.1,-2.9].forEach(z => add(new THREE.BoxGeometry(120,.08,.08), rail, 0,-.9,z, S, false));
  const sl = new THREE.InstancedMesh(new THREE.BoxGeometry(.25,.06,1.4), std('#4a3a30'), 160), o = new THREE.Object3D(); for (let i=0;i<160;i++){ o.position.set(-60+i*.75,-.96,-2.5); o.updateMatrix(); sl.setMatrixAt(i, o.matrix); } S.add(sl);
  const pole = std('#2E2E2E',{ metalness:.5 });
  [-4.5,4.8].forEach(x => { add(new THREE.CylinderGeometry(.05,.06,3,8), pole, x,1.5,1.4, S); add(new THREE.BoxGeometry(.5,.08,.2), pole, x-.2,3,1.4, S); glow('#FFD58A', 1.3, S, .9).position.set(x-.4,2.9,1.4); const l = new THREE.PointLight('#FFD58A', 10, 6, 1.6); l.position.set(x-.4,2.8,1.4); S.add(l); });
  const mid = new THREE.PointLight('#FFD58A', 8, 6, 1.6); mid.position.set(.6,2.6,.8); S.add(mid);
  add(new THREE.CylinderGeometry(.36,.36,.08,32), std('#fff',{ roughness:.4 }), -3.6,2.4,1.36, S, false).rotation.x = Math.PI/2; add(new THREE.TorusGeometry(.37,.035,8,32), pole, -3.6,2.4,1.36, S, false); add(new THREE.CylinderGeometry(.04,.04,2.4,8), pole, -3.6,1.2,1.36, S);
  const hand = add(new THREE.BoxGeometry(.03,.26,.02), pole, -3.6,2.4,1.41, S, false); hand.geometry.translate(0,.12,0);
  add(new THREE.BoxGeometry(1.5,.08,.45), std('#b9875a'), -2.2,.45,.9, S); [-2.8,-1.6].forEach(x => add(new THREE.BoxGeometry(.08,.45,.4), pole, x,.22,.9, S));
  // le train qui entre en gare
  const train = new THREE.Group(); S.add(train); const bodyM = std('#00628F',{ roughness:.35, metalness:.25 }), stripeM = std('#FFF5A9',{ roughness:.4 }), winM = emi('#ffe6a8', 1.8);
  [0,-6.4].forEach(x => { const c = add(new THREE.CapsuleGeometry(.95,4.6,8,24), bodyM, x,.35,-2.5, train); c.rotation.z = Math.PI/2; c.scale.z = .9;
    add(new THREE.BoxGeometry(5.6,.12,.02), stripeM, x,-.15,-1.64, train, false); for (let k=0;k<6;k++) add(new THREE.PlaneGeometry(.6,.42), winM, x-2.2+k*.88,.6,-1.63, train, false); });
  add(new THREE.BoxGeometry(1,.8,.6), std('#DAE0F3'), -3.2,.3,-2.5, train);
  const head = glow('#fff6d6', 1.6, train, .95); head.position.set(3.3,.1,-2.5); const beam = new THREE.PointLight('#fff1c8', 30, 12, 1.4); beam.position.set(4,.2,-2.2); train.add(beam);
  const puff = motes(40, [2.4,3.6,1.2,2.4,-2.8,-2.2], '#ffffff', .25, .5); puff.material.blending = THREE.NormalBlending; puff.material.opacity = .4; train.add(puff);
  const pro = pawnAt(S, { avatar:avatarDe('chene', ctx.femme), colorId:'uranian', accessory:'echarpe', name:'' }, V(.2,0,-.4), -Math.PI/2);
  const m = meet(S, ctx, pro, V(1.55,0,.3), '#8fa8ff');
  const shots = [
    { d:3.4, a:[V(7.2,2.6,4.4), V(-6,.6,-2)], b:[V(5.6,2.2,3.4), V(-3,.6,-2)] },
    { d:3.4, a:[V(-4.6,1.2,1.2), V(-3,.6,-2.5)], b:[V(-3.6,1.1,.8), V(-1.6,.6,-2.5)] },
    ...MEET3(.85, -.05)
  ];
  let faced = false;
  return { shots, pawns:[pro, m.player], update(t){
    puff.userData.tick(t);
    const k = easeOut(seg(t, 1, 6.4)); train.position.x = -46 + 46*k + .6; head.material.opacity = .95; beam.intensity = 30*(1-seg(t,6.2,7));
    hand.rotation.z = -t*.4;
    if (t > 5 && !faced){ faced = true; pro.heading = 0; }
    m.tick(t);
  } };
}

// ---------------- Société : la maison commune ----------------
function buildCivic(S, ctx){
  S.background = new THREE.Color('#231d1a'); S.fog = new THREE.Fog('#231d1a', 10, 26); S.environmentIntensity = .35;
  S.add(new THREE.HemisphereLight('#ffe8c4', '#2a2018', .6));
  floor(S, '#c9b79a', { roughness:.5, metalness:.1 });
  const inlay = add(new THREE.RingGeometry(1.4,1.6,64), std('#a8905f',{ metalness:.4, roughness:.4 }), 0,.005,-1.8, S, false); inlay.rotation.x = -Math.PI/2;
  const stone = std('#e7dcc8',{ roughness:.8 });
  for (let k=0;k<7;k++){ const a = Math.PI*(.12 + k*.127), x = Math.cos(a)*5.4, z = -1.8 - Math.sin(a)*4.2; add(new THREE.CylinderGeometry(.32,.36,6,24), stone, x,3,z, S); add(new THREE.BoxGeometry(.9,.25,.9), stone, x,6.1,z, S); add(new THREE.BoxGeometry(.9,.2,.9), stone, x,.1,z, S); }
  add(new THREE.PlaneGeometry(24,10), std('#3a2e28'), 0,5,-7, S, false);
  [[-3.4,'#007052'],[3.4,'#00628F']].forEach(([x,c]) => add(new THREE.PlaneGeometry(1,3), std(c,{ side:THREE.DoubleSide, roughness:.8 }), x,4.3,-5.9, S, false));
  const chand = glow('#FFD58A', 3, S, .8); chand.position.set(0,5.4,-1.8); const cl = new THREE.PointLight('#ffdca0', 26, 14, 1.4); cl.position.set(0,5,-1.8); S.add(cl);
  const key = new THREE.SpotLight('#fff0d8', 36, 12, .6, .5, 1.4); key.position.set(2.4,4.6,2.4); key.target.position.set(0,1,-1.8); key.castShadow = true; key.shadow.mapSize.set(1024,1024); S.add(key, key.target);
  // globe relié par des arcs de lumière
  add(new THREE.CylinderGeometry(.35,.45,1,24), stone, 0,.5,-2.2, S); add(new THREE.TorusGeometry(1.02,.03,8,64,Math.PI), std('#e0b060',{ metalness:.8, roughness:.3 }), 0,1.95,-2.2, S).rotation.set(0,Math.PI/2,-.4);
  const globe = new THREE.Group(); globe.position.set(0,1.95,-2.2); globe.rotation.z = .4; S.add(globe);
  add(new THREE.SphereGeometry(.9,48,32), std('#00628F',{ roughness:.35, metalness:.2 }), 0,0,0, globe);
  const wire = new THREE.LineSegments(new THREE.WireframeGeometry(new THREE.SphereGeometry(.905,18,12)), new THREE.LineBasicMaterial({ color:'#B5DEF8', transparent:true, opacity:.25 })); globe.add(wire);
  const land = std('#DFEABB',{ roughness:.8 }); for (let k=0;k<22;k++){ const p = V(Math.random()-.5, (Math.random()-.5)*1.4, Math.random()-.5).normalize(); const b = add(new THREE.SphereGeometry(.16+Math.random()*.14,12,8), land, p.x*.83,p.y*.83,p.z*.83, globe, false); b.scale.setScalar(1); b.lookAt(0,0,0); b.scale.set(1,1,.35); }
  const cities = []; for (let k=0;k<7;k++){ const p = V(Math.cos(k*.9)*.8, (k%3-1)*.45, Math.sin(k*.9)*.8+.3).normalize().multiplyScalar(.92); cities.push(p); const g = glow('#FFD58A', 0, globe, 1); g.position.copy(p); cities[k].g = g; }
  const arcM = emi('#4fc49a', 2.2), pairs = [[0,3],[1,4],[2,5],[3,6],[0,5],[4,6]], arcs = pairs.map(([a,b]) => { const A = cities[a], B = cities[b], mid = A.clone().add(B).normalize().multiplyScalar(1.45); return drawTube(new THREE.QuadraticBezierCurve3(A, mid, B), .02, 60, arcM, globe); });
  // balance de la justice qui trouve son équilibre
  const gold = std('#e0b060',{ metalness:.8, roughness:.3 }), bal = new THREE.Group(); bal.position.set(-2.3,0,-2.5); S.add(bal);
  add(new THREE.CylinderGeometry(.3,.4,.9,20), stone, 0,.45,0, bal); add(new THREE.CylinderGeometry(.025,.025,.9,8), gold, 0,1.35,0, bal);
  const arm = new THREE.Group(); arm.position.y = 1.8; bal.add(arm); add(new THREE.BoxGeometry(1.1,.035,.035), gold, 0,0,0, arm);
  const pans = [-1,1].map(s => { const p = new THREE.Group(); p.position.x = s*.55; arm.add(p); add(new THREE.CylinderGeometry(.005,.005,.4,4), gold, 0,-.2,0, p, false); add(new THREE.CylinderGeometry(.2,.12,.05,20), gold, 0,-.42,0, p); return p; });
  const pro = pawnAt(S, { avatar:avatarDe('gland', ctx.femme), colorId:'viridian', accessory:'echarpe', name:'' }, V(-.3,0,-.75), Math.PI);
  const m = meet(S, ctx, pro, V(1.1,0,-.15), '#4fc49a');
  const shots = [
    { d:3.4, a:[V(5.6,3.6,6.2), V(0,1.9,-2.5)], b:[V(3.6,2.6,4.2), V(0,1.8,-2.2)] },
    { d:3.4, a:[V(-2.5,2.4,1.3), V(-.1,1.9,-2.2)], b:[V(-1.8,2.2,.6), V(0,1.9,-2.2)] },
    ...MEET3(.4, -.45)
  ];
  return { shots, pawns:[pro, m.player], update(t){
    globe.rotation.y = t*.25;
    const u = seg(t, 3.5, 6.3); cities.forEach((c, i) => c.g.scale.setScalar(.28*back(seg(u*7, i*.8, i*.8+1)) + .03*Math.sin(t*4+i)));
    arcs.forEach((a, i) => a.set(ease(c01(u*1.6 - i*.12))));
    const tilt = .35*Math.exp(-t*.45)*Math.cos(t*2.2); arm.rotation.z = tilt; pans.forEach(p => p.rotation.z = -tilt);
    cl.intensity = 25 + Math.sin(t*2)*1.5;
    m.tick(t);
  } };
}

export { buildTeach, buildTaste, buildTravel, buildCivic };

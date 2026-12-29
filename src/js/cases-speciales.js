import * as THREE from 'three';
// L'Arbre-Monde — étape 5 : cases spéciales habillées (Départ, Passerelles, Arrivée) + cinématique du fruit doré
import { TILES, TA, TY, tileR, BIOMES } from './monde-scene.js';
import { glowTex, ease, easeOut, c01, seg } from './cine-kit.js';

const V = (x,y,z) => new THREE.Vector3(x,y,z);
const std = (c, o={}) => new THREE.MeshStandardMaterial({ color:c, roughness:.7, ...o });
const mesh = (g, m, parent, x=0, y=0, z=0) => { const o = new THREE.Mesh(g, m); o.position.set(x,y,z); o.castShadow = true; parent.add(o); return o; };
const sprite = (color, size, parent, op=.8) => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map:glowTex(), color, transparent:true, opacity:op, blending:THREE.AdditiveBlending, depthWrite:false })); s.scale.setScalar(size); parent.add(s); return s; };
const esc = s => String(s).replace(/[&<>"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));

function decorate(scene, W){
  const bark = std('#6b4a2e',{ roughness:.9 }), leafM = ['#3d7f3a','#4f8f3f','#6aa24a'].map(c => std(c,{ flatShading:true, roughness:.85 })), leafG = new THREE.IcosahedronGeometry(1,0);
  const D = { archs:{}, tick:[] };
  // ---- Passerelles : arche de lianes tressées, lanternes ----
  TILES.forEach((type, i) => { if (type !== 'passerelle' || !W.tiles[i]) return;
    const g = new THREE.Group(); g.rotation.y = .35; W.tiles[i].group.add(g);
    const P = u => { const th = Math.PI*u; return V(0, .2 + Math.sin(th)*2.55, Math.cos(th)*1.6); };
    [0, Math.PI].forEach(ph => { const pts = []; for (let k=0;k<=40;k++){ const u = k/40, p = P(u); p.x += Math.sin(u*16+ph)*.1; p.y += Math.cos(u*16+ph)*.06; pts.push(p); }
      mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 80, .075, 7), bark, g); });
    const flM = ['#FFF5A9','#f4a0a0','#DAE0F3'].map(c => std(c,{ emissive:c, emissiveIntensity:.25 }));
    for (let k=0;k<14;k++){ const p = P(.06 + k/14*.88); mesh(new THREE.IcosahedronGeometry(.07,1), flM[k%3], g, p.x + (k%2?.12:-.12), p.y + .05, p.z); }
    for (let k=0;k<44;k++){ const u = .03 + k/44*.94, p = P(u), l = mesh(leafG, leafM[k%3], g, p.x + (Math.random()-.5)*.3, p.y + (Math.random()-.3)*.25, p.z); l.scale.setScalar(.1 + Math.random()*.1); l.rotation.set(Math.random()*3, Math.random()*3, 0); }
    const lampM = std('#FFE38A',{ emissive:'#FFD58A', emissiveIntensity:1.4 }), lamps = [.22,.5,.78].map(u => { const p = P(u); p.y -= .32;
      mesh(new THREE.CylinderGeometry(.006,.006,.3,4), bark, g, p.x, p.y+.17, p.z); const b = mesh(new THREE.SphereGeometry(.09,12,8), lampM, g, p.x, p.y, p.z); const s = sprite('#FFD58A', .8, g, .7); s.position.copy(p); return s; });
    const light = new THREE.PointLight('#FFD58A', 0, 7, 1.6); light.position.set(0, 2, 0); g.add(light);
    let boost = 0; D.archs[i] = { fire(){ boost = 1; }, group:g };
    D.tick.push((t, dt) => { boost = Math.max(0, boost - dt*.35); lamps.forEach((s, k) => { const w = .5 + .5*Math.sin(t*1.6 + k*1.3); s.scale.setScalar(.75 + .15*w + boost*1.6); s.material.opacity = .55 + .2*w + boost*.3; });
      lampM.emissiveIntensity = 1.2 + boost*3; light.intensity = 4 + boost*40; }); });
  // ---- Départ : panneau de bois + lanterne ----
  if (W.tiles[0]){ const g = new THREE.Group(); g.position.set(1.02, .2, -1.02); W.tiles[0].group.add(g);
    mesh(new THREE.CylinderGeometry(.05,.06,1.7,8), bark, g, 0, .85, 0);
    const c = document.createElement('canvas'); c.width = 256; c.height = 96; const x = c.getContext('2d'); x.fillStyle = '#c8955e'; x.fillRect(0,0,256,96); x.strokeStyle = '#8a5a30'; x.lineWidth = 6; x.strokeRect(3,3,250,90);
    for (let k=0;k<5;k++){ x.fillStyle = 'rgba(90,50,20,.12)'; x.fillRect(0, 12+k*18, 256, 3); }
    x.fillStyle = '#5A2B02'; x.font = "900 44px 'Noto Serif KR', Georgia, serif"; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('DÉPART', 128, 50);
    const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
    const plank = mesh(new THREE.BoxGeometry(.95,.36,.05), [std('#b9875a'), std('#b9875a'), std('#b9875a'), std('#b9875a'), std('#b9875a'), std('#fff',{ map:tex })], g, .2, 1.35, 0); plank.rotation.z = .05;
    const lamp = mesh(new THREE.SphereGeometry(.08,12,8), std('#FFE38A',{ emissive:'#FFD58A', emissiveIntensity:1.6 }), g, 0, 1.78, 0); const s = sprite('#FFD58A', .9, g, .7); s.position.y = 1.78;
    D.tick.push(t => { s.material.opacity = .55 + .15*Math.sin(t*2); }); }
  // ---- Arrivée : corolle de pétales dorés + flux de lumière vers le fruit ----
  const L = TILES.length - 1, fruit = W.fruit ? W.fruit.pos : V(0, 64.4, 0), petals = [], petM = std('#FFD58A',{ emissive:'#F3B030', emissiveIntensity:.35, metalness:.3, roughness:.35, side:THREE.DoubleSide });
  if (W.tiles[L]){ const g = W.tiles[L].group;
    for (let k=0;k<11;k++){ const a = k/11*Math.PI*2, pv = new THREE.Group(); pv.rotation.order = 'YXZ'; pv.position.set(Math.cos(a)*1.52, .18, Math.sin(a)*1.52); pv.rotation.y = Math.PI/2 - a; g.add(pv);
      const m = mesh(new THREE.SphereGeometry(1,20,10), petM, pv, 0, 0, .55); m.scale.set(.38,.05,.62); petals.push(pv); } }
  const N = 140, sp = new Float32Array(N*3), su = Array.from({ length:N }, () => Math.random()), sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.BufferAttribute(sp,3));
  const stream = new THREE.Points(sg, new THREE.PointsMaterial({ map:glowTex(), color:'#FFD58A', size:.32, transparent:true, opacity:.5, depthWrite:false, blending:THREE.AdditiveBlending })); scene.add(stream);
  const a0 = TA(L), r0 = tileR(L) , y0 = TY(L) + .3;
  let bloom = 0, flow = 0; D.setBloom = k => bloom = k; D.setFlow = k => flow = k;
  D.tick.push((t, dt) => {
    petals.forEach((p, k) => p.rotation.x = -(.75 - .62*bloom) + Math.sin(t*1.2 + k)*.04);
    petM.emissiveIntensity = .35 + bloom*.9;
    for (let i=0;i<N;i++){ su[i] = (su[i] + dt*(.05 + flow*.2)) % 1; const u = su[i], a = a0 + u*Math.PI*3 + i, r = r0*(1-u) + 1.9*u + Math.sin(i)*.25;
      sp[i*3] = Math.cos(a)*r; sp[i*3+1] = y0 + (fruit.y - y0)*u; sp[i*3+2] = Math.sin(a)*r; }
    sg.attributes.position.needsUpdate = true; stream.material.opacity = .35 + flow*.5; stream.material.size = .3 + flow*.25; });
  W.anim.push((t, dt) => D.tick.forEach(f => f(t, dt)));
  D.fruit = fruit; return D;
}

const CSS = `
#finale{position:absolute;inset:0;z-index:58;pointer-events:none}
#finale .fn-flash{position:absolute;inset:0;background:radial-gradient(circle at 50% 42%,#fff8dc 0,#FFD58A 30%,rgba(255,213,138,0) 70%);opacity:0;transition:opacity .25s}
#finale.flash .fn-flash{opacity:.7}
#finale .fn-bars{position:absolute;left:0;right:0;height:0;background:#050807;transition:height .7s cubic-bezier(.2,.8,.2,1)}
#finale .fn-bars.t{top:0}#finale .fn-bars.b{bottom:0}#finale.bars .fn-bars{height:9cqh}
#finale .fn-card{position:absolute;left:50%;bottom:12cqh;transform:translate(-50%,3cqh);opacity:0;transition:opacity .7s,transform .7s;pointer-events:none;display:flex;flex-direction:column;align-items:center;gap:1.4cqh;text-align:center;
  background:rgba(22,26,18,.78);backdrop-filter:blur(10px);-webkit-backdrop-filter:blur(10px);border:1px solid rgba(255,213,138,.45);border-radius:22px;padding:3.2cqh 5cqh 3cqh;color:#F7F4EC;max-width:min(560px,86cqw)}
#finale.card .fn-card{pointer-events:auto;opacity:1;transform:translate(-50%,0)}
#finale .fn-k{font-size:max(11px,1.5cqh);font-weight:700;letter-spacing:.22em;text-transform:uppercase;color:#FFD58A}
#finale .fn-t{font-family:'Noto Serif KR',Georgia,serif;font-weight:900;font-size:max(24px,4.4cqh);line-height:1.05;letter-spacing:-.02em;text-wrap:balance}
#finale .fn-s{font-size:max(13px,1.9cqh);color:#e9e3d3;text-wrap:pretty}
#finale .fn-stats{display:flex;gap:1.2cqh;flex-wrap:wrap;justify-content:center}
#finale .fn-stats div{display:flex;flex-direction:column;align-items:center;gap:.2cqh;background:rgba(255,255,255,.08);border-radius:14px;padding:1.1cqh 2.4cqh;min-width:96px}
#finale .fn-stats b{font-family:'Noto Serif KR',Georgia,serif;font-size:max(20px,3.2cqh);color:#FFD58A}
#finale .fn-stats span{font-size:max(11px,1.4cqh);color:#cfc9b8;letter-spacing:.06em}
#finale .fn-go{font:inherit;font-weight:700;font-size:max(14px,1.9cqh);color:#2a1d0a;background:#FFD58A;border:0;border-radius:999px;min-height:44px;padding:0 3cqh;cursor:pointer;display:flex;align-items:center;gap:1cqh}
#finale .fn-go:hover{background:#ffe3a8}#finale .fn-go kbd{font:inherit;font-size:.75em;opacity:.65;border:1px solid rgba(42,29,10,.4);border-radius:4px;padding:0 .5em}
#finale .fn-pass{position:absolute;left:50%;top:14cqh;transform:translate(-50%,-2cqh);opacity:0;transition:opacity .6s,transform .6s;display:flex;flex-direction:column;align-items:center;gap:.8cqh;text-align:center;color:#F7F4EC;text-shadow:0 2px 18px rgba(0,0,0,.55)}
#finale.pass .fn-pass{opacity:1;transform:translate(-50%,0)}
#finale .fn-pass .fn-t{font-size:max(28px,5.6cqh)}
#finale .fn-pass .fn-k{color:#DAE0F3}
#finale .fn-pass ul{list-style:none;margin:0;padding:0;display:flex;gap:1cqh;flex-wrap:wrap;justify-content:center}
#finale .fn-pass li{font-size:max(12px,1.7cqh);background:rgba(20,22,40,.55);border:1px solid rgba(218,224,243,.35);border-radius:999px;padding:.6cqh 1.8cqh}
body.finale-on #stage>*:not(#gl):not(#finale):not(#card-layer){opacity:0!important;pointer-events:none!important;transition:opacity .4s}
`;

function createSpecials({ A, W, fx, stage, reduced }){
  const { scene, camera, controls } = A, D = decorate(scene, W);
  const st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);
  const root = document.createElement('div'); root.id = 'finale';
  root.innerHTML = `<div class="fn-flash"></div><div class="fn-bars t"></div><div class="fn-bars b"></div><div class="fn-pass"></div><div class="fn-card"></div>`; stage.appendChild(root);
  const tasks = [], cam = { on:false, pos:V(0,0,0), tgt:V(0,0,0), cur:V(0,0,0), k:2.5 };
  const run = (dur, fn) => new Promise(res => tasks.push({ t:0, dur: reduced.on ? dur*.5 : dur, fn, res }));
  const wait = ms => run(ms/1000, () => {});
  A.onFrame((t, dt) => {
    for (let k = tasks.length-1; k >= 0; k--){ const T = tasks[k]; T.t += dt; const u = Math.min(1, T.t/T.dur); T.fn(u, dt, t); if (u >= 1){ tasks.splice(k,1); T.res(); } }
    if (cam.on){ if (cam.snap){ cam.snap = false; if (camera.position.distanceTo(cam.pos) > 30){ camera.position.copy(cam.pos); cam.cur.copy(cam.tgt); } } const f = Math.min(1, dt*cam.k); camera.position.lerp(cam.pos, f); cam.cur.lerp(cam.tgt, f); controls.target.copy(cam.cur); camera.lookAt(cam.cur); }
  });
  const take = () => { A.cancelCam(); controls.enabled = false; cam.cur.copy(controls.target); cam.on = true; cam.snap = true; };
  const give = () => { cam.on = false; controls.enabled = true; };
  const out = p => V(p.x, 0, p.z).normalize();

  // ---- Passerelle : l'arche s'illumine, la caméra dévoile la zone suivante ----
  async function passerelle(p, zone, zoneName){
    const i = p.pos, arch = D.archs[i]; if (arch) arch.fire();
    const tp = W.tiles[i].pos, o = out(tp), tg = V(-o.z, 0, o.x), bs = BIOMES.slice((zone-1)*2, (zone-1)*2 + 2);
    fx.burst(tp.clone().add(V(0,1.4,0)), '#FFD58A', 34); p.pawn.emote('joie', 2.2);
    root.querySelector('.fn-pass').innerHTML = `<span class="fn-k">Passerelle franchie</span><span class="fn-t">Zone ${zone} · ${esc(zoneName)}</span><ul>${bs.map(b => `<li>${esc(b.name)} — ${esc(b.theme)}</li>`).join('')}</ul>`;
    take(); cam.k = 1.6;
    cam.pos.copy(tp).addScaledVector(o, 6).addScaledVector(tg, 4.2).add(V(0,1.8,0)); cam.tgt.copy(tp).add(V(0,1.3,0));
    await wait(1100); root.classList.add('pass');
    const yTop = TY(Math.min(TILES.length-1, i + 10));
    await run(2.6, u => { const e = ease(u); cam.pos.copy(tp).addScaledVector(o, 6 + 17*e).addScaledVector(tg, 4.2 - 7*e).add(V(0, 1.6 + (yTop - tp.y)*.35*e, 0)); cam.tgt.copy(tp).add(V(0, 1.3 + (yTop - tp.y)*.7*e, 0)); });
    await wait(900); root.classList.remove('pass'); give();
  }

  // ---- Arrivée : le pion s'élève jusqu'au fruit doré ----
  async function arrivee(p, rank, home, solo = false){
    const P = p.pawn, from = P.group.position.clone(), F = W.fruit ? W.fruit.group.position : D.fruit, o = out(from), a0 = Math.atan2(from.z, from.x), r0 = Math.hypot(from.x, from.z);
    document.body.classList.add('finale-on'); root.classList.add('bars'); take(); cam.k = 2.2;
    cam.pos.copy(from).addScaledVector(o, 4.2).add(V(0,1.6,0)); cam.tgt.copy(from).add(V(0,.7,0));
    P.emote('joie', 2.5); P.lockFace = true; P.face(camera.position);
    await run(1.8, u => { D.setBloom(ease(u)); D.setFlow(u*.6); });
    cam.k = 1.8;
    const SW = Math.PI*2 + .8, end = V(Math.cos(a0 + SW)*2.6, F.y - .4, Math.sin(a0 + SW)*2.6);
    await run(3.6, (u, dt) => { const e = ease(u), a = a0 + SW*e, r = r0 + (2.6 - r0)*e, y = from.y + (end.y - from.y)*e + Math.sin(Math.PI*u)*1.2;
      P.group.position.set(Math.cos(a)*r, y, Math.sin(a)*r); P.group.rotation.y = 0; P.face(F); P.body.rotation.z = Math.sin(u*Math.PI*6)*.08;
      if (!reduced.on && Math.random() < .7) fx.spark(P.group.position.clone().add(V(0,.4,0)), Math.random() < .5 ? '#FFD58A' : P.color);
      const ca = a0 + .35 + .9*e; cam.pos.set(Math.cos(ca)*12, P.group.position.y + 1.2 - .6*e, Math.sin(ca)*12); cam.tgt.copy(P.group.position).lerp(F, .3 + .3*e); });
    P.body.rotation.z = 0; P.emote('joie', 3);
    root.classList.add('flash'); fx.burst(F.clone(), '#FFD58A', 70); fx.burst(P.group.position.clone().add(V(0,.6,0)), P.color, 30);
    const fr = W.fruit && W.fruit.mesh; run(.28, u => { if (u >= 1) root.classList.remove('flash'); });
    const ca = Math.atan2(camera.position.z, camera.position.x);
    const orbit = run(5, u => { const e = easeOut(u), a = ca + .6*e, r = 7 + 11*e; cam.pos.set(Math.cos(a)*r, F.y + .6 + 4*e, Math.sin(a)*r); cam.tgt.copy(F).add(V(0, -.8 - 1.6*e, 0));
      D.setFlow(1 - u*.5); if (fr){ const k = 1 + .18*Math.sin(Math.PI*c01(u*3))*(1-u); fr.scale.set(k, 1.12*k, k); } });
    await wait(1600);
    const rk = rank === 1 ? '1<sup>er·ère</sup>' : rank + '<sup>e</sup>';
    root.querySelector('.fn-card').innerHTML = `<span class="fn-k">Le fruit doré${solo ? '' : ` · ${rk} arrivé·e`}</span><span class="fn-t">${solo ? 'Tu as' : esc(p.name) + ' a'} atteint le sommet&nbsp;!</span>
      <span class="fn-s">Des racines jusqu'à la cime, ton arbre des possibles a porté son fruit.</span>
      <div class="fn-stats">${(solo ? [[6, 'portes ouvertes'], [p.journal.filter(j => j.avis === 'oui').length, 'métiers qui te parlent', 'métier qui te parle'], [p.notes.length, 'idées notées', 'idée notée']].filter(x => x[0]) : [[p.xp, 'XP'], [p.seeds, 'graines', 'graine'], [p.notes.length, 'idées notées', 'idée notée']])
        .map(([n, plusieurs, un]) => `<div><b>${n}</b><span>${n > 1 ? plusieurs : un || plusieurs}</span></div>`).join('')}</div>
      <button class="fn-go">${solo ? 'Voir mon bilan' : 'Continuer'} <kbd>Entrée</kbd></button>`;
    root.classList.add('card');
    await new Promise(res => { const btn = root.querySelector('.fn-go'), done = () => { removeEventListener('keydown', key); res(); }, key = e => { if (e.key === 'Enter' || e.code === 'Space'){ e.preventDefault(); done(); } };
      btn.onclick = done; wait(500).then(() => { addEventListener('keydown', key); btn.focus({ preventScroll:true }); }); });
    await orbit.catch(() => {});
    root.classList.remove('card');
    // retour en douceur sur la case Arrivée
    const top = P.group.position.clone(); cam.k = 2;
    await run(1.8, u => { const e = ease(u); P.group.position.lerpVectors(top, home, e); P.group.position.y += Math.sin(Math.PI*e)*.8; const oo = out(home); cam.pos.copy(home).addScaledVector(oo, 7).add(V(0, 3 + 3*(1-e), 0)); cam.tgt.copy(P.group.position).add(V(0,.6,0)); D.setBloom(1 - e*.5); D.setFlow(.3*(1-e)); });
    fx.puff(home, 8); P.lockFace = false;
    root.classList.remove('bars'); document.body.classList.remove('finale-on'); await wait(400); give();
  }
  return { passerelle, arrivee, deco:D };
}

export { createSpecials };

import * as THREE from 'three';
// L'Arbre-Monde — étape 2 : dé 3D à physique simulée (rebonds, roulis, ralenti final)

function faceTex(n){
  const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d');
  x.fillStyle = '#FFFDF6'; x.fillRect(0,0,256,256);
  const P = { 1:[[.5,.5]], 2:[[.27,.27],[.73,.73]], 3:[[.25,.25],[.5,.5],[.75,.75]], 4:[[.27,.27],[.73,.27],[.27,.73],[.73,.73]], 5:[[.25,.25],[.75,.25],[.5,.5],[.25,.75],[.75,.75]], 6:[[.27,.24],[.73,.24],[.27,.5],[.73,.5],[.27,.76],[.73,.76]] }[n];
  P.forEach(([px,py]) => { x.fillStyle = n === 1 ? '#F38F30' : '#007052'; x.beginPath(); x.arc(px*256, py*256, n === 1 ? 40 : 24, 0, Math.PI*2); x.fill();
    x.fillStyle = 'rgba(255,255,255,.35)'; x.beginPath(); x.arc(px*256-6, py*256-7, n === 1 ? 12 : 7, 0, Math.PI*2); x.fill(); });
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
function roundedBox(size, r, seg=6){
  const g = new THREE.BoxGeometry(size, size, size, seg, seg, seg), p = g.attributes.position, v = new THREE.Vector3(), inner = size/2 - r;
  for (let i=0;i<p.count;i++){ v.fromBufferAttribute(p, i); const c = new THREE.Vector3(THREE.MathUtils.clamp(v.x,-inner,inner), THREE.MathUtils.clamp(v.y,-inner,inner), THREE.MathUtils.clamp(v.z,-inner,inner));
    const d = v.clone().sub(c); if (d.lengthSq() > 1e-9) v.copy(c).add(d.normalize().multiplyScalar(r)); p.setXYZ(i, v.x, v.y, v.z); }
  g.computeVertexNormals(); return g;
}
const NORMALS = [[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]].map(a => new THREE.Vector3(...a));
const CORNERS = []; for (const x of [-1,1]) for (const y of [-1,1]) for (const z of [-1,1]) CORNERS.push(new THREE.Vector3(x,y,z).multiplyScalar(.5));

function createDice(scene, fx){
  const SIZE = .9, tex = {}; for (let n=1;n<=6;n++) tex[n] = faceTex(n);
  const mats = [0,1,2,3,4,5].map(() => new THREE.MeshPhysicalMaterial({ name:'de', map:tex[1], roughness:.28, clearcoat:1, clearcoatRoughness:.15 }));
  const die = new THREE.Mesh(roundedBox(SIZE, .12), mats); die.castShadow = true; die.visible = false; scene.add(die);
  // plateau magique où roule le dé
  const tray = new THREE.Group(); tray.visible = false; scene.add(tray);
  const disc = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 2.6, .12, 48), new THREE.MeshPhysicalMaterial({ color:'#F7F4EC', roughness:.5, transparent:true, opacity:.92, clearcoat:.4 }));
  disc.receiveShadow = true; disc.position.y = -.06; tray.add(disc);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(2.6, .09, 10, 64), new THREE.MeshStandardMaterial({ color:'#056391', emissive:'#056391', emissiveIntensity:.8 })); rim.rotation.x = Math.PI/2; tray.add(rim);
  const inner = new THREE.Mesh(new THREE.RingGeometry(1.2, 1.28, 64), new THREE.MeshBasicMaterial({ color:'#F38F30', transparent:true, opacity:.6 })); inner.rotation.x = -Math.PI/2; inner.position.y = .005; tray.add(inner);

  function simulate(p0, v0, q0, w0, R){
    const pos = p0.clone(), vel = v0.clone(), q = q0.clone(), w = w0.clone(), frames = [], dt = 1/240, m = 1, I = m*SIZE*SIZE/6;
    const tmp = new THREE.Vector3(), r = new THREE.Vector3(), vc = new THREE.Vector3(), n = new THREE.Vector3(0,1,0), dq = new THREE.Quaternion();
    let rest = 0, bounces = [];
    for (let step=0; step<240*6; step++){
      vel.y -= 22*dt; pos.addScaledVector(vel, dt);
      const wl = w.length(); if (wl > 1e-6){ dq.setFromAxisAngle(tmp.copy(w).divideScalar(wl), wl*dt); q.premultiply(dq).normalize(); }
      let deep = 0, touching = false;
      for (const c of CORNERS){ r.copy(c).multiplyScalar(SIZE).applyQuaternion(q); const py = pos.y + r.y; if (py < 0){ touching = true; deep = Math.min(deep, py);
        vc.copy(w).cross(r).add(vel); if (vc.y < 0){ const rn = tmp.copy(r).cross(n), j = -(1 + .38)*vc.y / (1/m + rn.lengthSq()/I);
          if (-vc.y > 2.2) bounces.push(step); vel.addScaledVector(n, j/m); w.add(tmp.copy(r).cross(n).multiplyScalar(j/I));
          vc.copy(w).cross(r).add(vel); const vt = new THREE.Vector3(vc.x, 0, vc.z), vtl = vt.length();
          if (vtl > 1e-5){ vt.divideScalar(vtl); const rt = tmp.copy(r).cross(vt), jt = Math.min(.5*j, vtl / (1/m + rt.lengthSq()/I)); vel.addScaledVector(vt, -jt/m); w.add(tmp.copy(r).cross(vt).multiplyScalar(-jt/I)); } } } }
      if (deep < 0) pos.y -= deep;
      if (touching){ w.multiplyScalar(1 - 1.6*dt); vel.x *= 1 - .9*dt; vel.z *= 1 - .9*dt; }
      const hr = Math.hypot(pos.x, pos.z); if (hr > R){ const nx = pos.x/hr, nz = pos.z/hr, vn = vel.x*nx + vel.z*nz; if (vn > 0){ vel.x -= 1.6*vn*nx; vel.z -= 1.6*vn*nz; } pos.x = nx*R; pos.z = nz*R; }
      if (step % 4 === 0) frames.push([pos.x, pos.y, pos.z, q.x, q.y, q.z, q.w]);
      if (touching && vel.length() < .06 && w.length() < .12){ if (++rest > 40) break; } else rest = 0;
    }
    // aligne proprement la face du dessus
    let best = 0, by = -2; NORMALS.forEach((nv,i) => { const y = nv.clone().applyQuaternion(q).y; if (y > by){ by = y; best = i; } });
    const up = NORMALS[best].clone().applyQuaternion(q), fix = new THREE.Quaternion().setFromUnitVectors(up, n), qf = q.clone().premultiply(fix);
    for (let k=1;k<=12;k++){ const qq = q.clone().slerp(qf, k/12); frames.push([pos.x, SIZE/2, pos.z, qq.x, qq.y, qq.z, qq.w]); }
    return { frames, up: best, bounces: bounces.map(s => s/4) };
  }
  function assignFaces(up, value){
    const opp = i => i ^ 1, others = [0,1,2,3,4,5].filter(i => i !== up && i !== opp(up)), vals = [1,2,3,4,5,6].filter(v => v !== value && v !== 7 - value);
    const pairA = [vals[0], 7 - vals[0]], pairB = vals.filter(v => !pairA.includes(v)); const map = {};
    map[up] = value; map[opp(up)] = 7 - value; map[others[0]] = pairA[0]; map[opp(others[0])] = pairA[1]; map[others[2]] = pairB[0]; map[opp(others[2])] = pairB[1];
    for (let i=0;i<6;i++){ mats[i].map = tex[map[i]]; mats[i].needsUpdate = true; }
  }
  const D = { mesh:die, tray, playing:false, phase:'idle', center:new THREE.Vector3() };
  let rec = null, fi = 0, hold = 0, onDone = null, speed = 1;
  D.roll = (value, center, opts={}) => new Promise(res => {
    D.center.copy(center); tray.position.copy(center); tray.visible = true; tray.scale.setScalar(.01);
    const pw = THREE.MathUtils.clamp(opts.power ?? 1, .5, 1.6), side = (opts.side || new THREE.Vector3(1,0,0)).clone().applyAxisAngle(new THREE.Vector3(0,1,0), opts.angle || 0), a = Math.random()*Math.PI*2;
    const p0 = new THREE.Vector3(-side.x*1.9, 2.2 + pw*.5, -side.z*1.9), v0 = new THREE.Vector3(side.x*4.2*pw + Math.cos(a)*.5, 1.5*pw, side.z*4.2*pw + Math.sin(a)*.5);
    const q0 = new THREE.Quaternion().setFromEuler(new THREE.Euler(Math.random()*6, Math.random()*6, Math.random()*6));
    const w0 = new THREE.Vector3(Math.random()-.5, Math.random()-.5, Math.random()-.5).normalize().multiplyScalar((14 + Math.random()*6)*(.7 + .35*pw));
    rec = simulate(p0, v0, q0, w0, 2.1); assignFaces(rec.up, value);
    fi = 0; hold = 0; D.value = value; D.playing = true; D.phase = 'air'; die.visible = true; onDone = res; D.reduced = !!opts.reduced;
  });
  const qa = new THREE.Quaternion(), pa = new THREE.Vector3(), qb = new THREE.Quaternion(), pb = new THREE.Vector3();
  D.update = dt => {
    if (tray.visible){ const target = D.playing || hold > 0 ? 1 : 0; tray.scale.setScalar(THREE.MathUtils.lerp(tray.scale.x, target, Math.min(1, dt*8)) || .01); if (!target && tray.scale.x < .03) tray.visible = false; }
    if (!D.playing) return;
    const N = rec.frames.length, remain = N - fi;
    speed = D.reduced ? 1.6 : (remain < 55 ? .32 : 1); D.phase = remain < 55 ? 'slow' : 'air';
    fi = Math.min(N-1, fi + dt*60*speed);
    const i0 = Math.floor(fi), i1 = Math.min(N-1, i0+1), f = fi - i0, A = rec.frames[i0], B = rec.frames[i1];
    pa.set(A[0],A[1],A[2]); pb.set(B[0],B[1],B[2]); qa.set(A[3],A[4],A[5],A[6]); qb.set(B[3],B[4],B[5],B[6]);
    die.position.copy(pa.lerp(pb, f)).add(D.center); die.quaternion.copy(qa.slerp(qb, f));
    if (rec.bounces.length && fi >= rec.bounces[0]){ rec.bounces.shift(); fx.puff(die.position.clone().setY(D.center.y), 3); D.onBounce && D.onBounce(); }
    if (fi >= N-1){ if (hold === 0){ D.phase = 'result'; fx.burst(die.position.clone().add(new THREE.Vector3(0,.6,0)), '#F38F30', 26); D.onResult && D.onResult(D.value); }
      hold += dt; if (hold > (D.reduced ? .5 : 1.1)){ D.playing = false; D.phase = 'idle'; die.visible = false; hold = 0; onDone && onDone(D.value); } }
  };
  return D;
}

export { createDice };

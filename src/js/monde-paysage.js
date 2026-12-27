import * as THREE from 'three';
// L'Arbre-Monde — paysage (forêt, montagnes, nuages, brume) + petites créatures du départ
import { setGround, addOb, blocked, resolve, M_WORLD, M_ALL } from './collide.js';

let seed = 97; const rnd = () => (seed = (seed*16807)%2147483647)/2147483647;
const rr = (a,b) => a + (b-a)*rnd();
const ss = (a,b,x) => { const t = Math.min(1, Math.max(0, (x-a)/(b-a))); return t*t*(3-2*t); };
const LAKE = { x: -58, z: 62, r: 22 };
function groundH(x, z){
  const d = Math.hypot(x, z);
  let h = 0.5*Math.sin(x*0.21)*Math.cos(z*0.17) + 0.25*Math.sin(x*0.63+z*0.41) - 1.3;
  const far = ss(55, 200, d); h += far*(7 + 6*Math.sin(x*0.021+1)*Math.cos(z*0.026) + 3*Math.sin(x*0.052+z*0.041));
  const ld = Math.hypot(x-LAKE.x, z-LAKE.z); h -= 3.2*ss(LAKE.r+10, LAKE.r-6, ld);
  return h;
}
setGround(groundH);
function cloudTex(){
  const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d');
  for (let i=0;i<26;i++){ const px = 128+rr(-70,70), py = 140+rr(-30,30), r = rr(30,70), g = x.createRadialGradient(px,py,0,px,py,r);
    g.addColorStop(0,'rgba(255,255,255,.55)'); g.addColorStop(1,'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0,0,256,256); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

function buildLandscape(scene, W){
  // sol étendu : clairière + collines
  const gg = new THREE.PlaneGeometry(900, 900, 170, 170); gg.rotateX(-Math.PI/2);
  const gp = gg.attributes.position, gc = new Float32Array(gp.count*3), tmp = new THREE.Color();
  const cA = new THREE.Color('#6f9a44'), cB = new THREE.Color('#8fb35a'), cF = new THREE.Color('#3f6b3c'), cS = new THREE.Color('#c9b98a');
  for (let i=0;i<gp.count;i++){ const x = gp.getX(i), z = gp.getZ(i), d = Math.hypot(x,z), h = groundH(x,z); gp.setY(i,h);
    tmp.copy(cA).lerp(cB, 0.5+0.5*Math.sin(x*0.27+z*0.19)*Math.cos(z*0.11)).lerp(cF, ss(40,120,d)*0.85);
    const ld = Math.hypot(x-LAKE.x, z-LAKE.z); tmp.lerp(cS, ss(LAKE.r+4, LAKE.r, ld)*0.8);
    gc.set([tmp.r,tmp.g,tmp.b], i*3); }
  gg.setAttribute('color', new THREE.BufferAttribute(gc,3)); gg.computeVertexNormals();
  const ground = new THREE.Mesh(gg, new THREE.MeshStandardMaterial({name:'sol',vertexColors:true,roughness:1})); ground.receiveShadow = true; scene.add(ground);
  const lake = new THREE.Mesh(new THREE.CircleGeometry(LAKE.r+2, 64), new THREE.MeshStandardMaterial({name:'lac',color:'#5fa9d6',roughness:.08,metalness:.2,transparent:true,opacity:.92}));
  lake.rotation.x = -Math.PI/2; lake.position.set(LAKE.x, -2.2, LAKE.z); scene.add(lake);

  // chaînes de montagnes (3 plans, perspective atmosphérique via le brouillard)
  W.haze = { value: new THREE.Color('#dbeaf8') };
  [[200, 30, '#4a7a4c', '#6a9864', 999, .32], [290, 55, '#6a8c8a', '#98b2bc', 44, .52], [400, 88, '#8aa2b8', '#c0cfdc', 60, .7]].forEach(([R, hm, c0, c1, snow, haze], li) => {
    const segs = 420, rows = 10, pos = [], col = [], idx = [], ph = [rr(0,6),rr(0,6),rr(0,6),rr(0,6)];
    const ridge = a => { let v = .55*Math.abs(Math.sin(a*3+ph[0])) + .3*Math.abs(Math.sin(a*7.3+ph[1])) + .16*Math.abs(Math.sin(a*17+ph[2])) + .07*Math.sin(a*41+ph[3]); return (0.25 + 0.75*v) * hm; };
    const C0 = new THREE.Color(c0), C1 = new THREE.Color(c1), SN = new THREE.Color('#f4f7fb');
    for (let s=0;s<=segs;s++){ const a = s/segs*Math.PI*2, H = ridge(a);
      for (let r=0;r<=rows;r++){ const v = r/rows, y = -6 + v*H, rad = R - v*H*0.55;
        pos.push(Math.cos(a)*rad, y, Math.sin(a)*rad);
        tmp.copy(C0).lerp(C1, v); if (y > snow + Math.sin(a*23)*6) tmp.lerp(SN, .9); col.push(tmp.r, tmp.g, tmp.b); } }
    for (let s=0;s<segs;s++) for (let r=0;r<rows;r++){ const a = s*(rows+1)+r, b = a+rows+1; idx.push(a,b,a+1, b,b+1,a+1); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos,3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col,3)); g.setIndex(idx); g.computeVertexNormals();
    const mm = new THREE.MeshLambertMaterial({name:'montagnes_'+li, vertexColors:true, side:THREE.DoubleSide, fog:false});
    mm.onBeforeCompile = sh => { sh.uniforms.uHaze = W.haze; sh.fragmentShader = 'uniform vec3 uHaze;\n' + sh.fragmentShader.replace('#include <dithering_fragment>', '#include <dithering_fragment>\n gl_FragColor.rgb = mix(gl_FragColor.rgb, uHaze, ' + haze.toFixed(2) + ');'); };
    const m = new THREE.Mesh(g, mm); scene.add(m);
  });

  // forêt : conifères + feuillus
  const o = new THREE.Object3D();
  const coniGeo = new THREE.ConeGeometry(1, 3.2, 7); coniGeo.translate(0, 1.6, 0);
  const coni = new THREE.InstancedMesh(coniGeo, new THREE.MeshStandardMaterial({name:'sapin',roughness:.9,flatShading:true}), 1100);
  const roundGeo = new THREE.IcosahedronGeometry(1, 1); roundGeo.translate(0, 1.2, 0);
  const round = new THREE.InstancedMesh(roundGeo, new THREE.MeshStandardMaterial({name:'feuillus',roughness:.9,flatShading:true}), 520);
  const coniC = ['#2f5d3a','#3a6b3f','#2a5236','#44784a'], roundC = ['#4f8a3f','#6a9e48','#5a9444','#7fae52','#3f7a3a'];
  const place = (im, n, cols, rmin, rmax, smin, smax) => { let k = 0, guard = 0;
    while (k < n && guard++ < n*4){ const a = rr(0,6.283), r = rmin + (rmax-rmin)*Math.sqrt(rnd()), x = Math.cos(a)*r, z = Math.sin(a)*r;
      if (Math.hypot(x-LAKE.x, z-LAKE.z) < LAKE.r+5) continue;
      const s = rr(smin, smax); o.position.set(x, groundH(x,z)-0.3, z); o.rotation.set(0, rr(0,6), 0); o.scale.set(s, s*rr(.85,1.3), s); o.updateMatrix();
      im.setMatrixAt(k, o.matrix); im.setColorAt(k, tmp.set(cols[k%cols.length]).multiplyScalar(rr(.85,1.1))); k++; }
    im.count = k; im.castShadow = true; im.receiveShadow = true; scene.add(im); };
  place(coni, 1100, coniC, 42, 185, 1.4, 4.2);
  place(round, 520, roundC, 32, 150, 1.4, 3.4);

  // herbe + fleurs dans la clairière
  const grass = new THREE.InstancedMesh(new THREE.ConeGeometry(.07, .6, 3).translate(0,.3,0), new THREE.MeshStandardMaterial({name:'herbe',roughness:1}), 2600);
  for (let k=0;k<2600;k++){ const a = rr(0,6.283), r = 7 + 45*Math.sqrt(rnd()), x = Math.cos(a)*r, z = Math.sin(a)*r;
    o.position.set(x, groundH(x,z), z); o.rotation.set(rr(-.25,.25), rr(0,6), rr(-.25,.25)); o.scale.setScalar(rr(.7,1.6)); o.updateMatrix(); grass.setMatrixAt(k, o.matrix); grass.setColorAt(k, tmp.set(['#6f9a44','#86ad50','#5a8a3a'][k%3])); }
  scene.add(grass);
  const flowers = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(.13, 0), new THREE.MeshStandardMaterial({name:'fleurs',roughness:.6}), 520), fc = ['#FFF5A9','#DAE0F3','#F9C9D0','#FFFFFF','#F38F30','#B5DEF8'];
  for (let k=0;k<520;k++){ const a = rr(0,6.283), r = 8 + 35*Math.sqrt(rnd()), x = Math.cos(a)*r, z = Math.sin(a)*r;
    o.position.set(x, groundH(x,z)+.45, z); o.rotation.set(0,0,0); o.scale.set(1,.6,1); o.updateMatrix(); flowers.setMatrixAt(k, o.matrix); flowers.setColorAt(k, tmp.set(fc[k%fc.length])); }
  scene.add(flowers);

  // nuages (ciel) + brume basse, en couches douces
  const ct = cloudTex(), clouds = new THREE.Group(); scene.add(clouds);
  for (let k=0;k<34;k++){ const s = new THREE.Sprite(new THREE.SpriteMaterial({map:ct, color:'#ffffff', transparent:true, opacity:rr(.55,.9), depthWrite:false, fog:false}));
    const a = rr(0,6.283), r = rr(230,470); s.position.set(Math.cos(a)*r, rr(55,150), Math.sin(a)*r); const w = rr(70,160); s.scale.set(w, w*.45, 1); clouds.add(s); }
  const mist = new THREE.Group(); scene.add(mist);
  for (let k=0;k<26;k++){ const s = new THREE.Sprite(new THREE.SpriteMaterial({map:ct, color:'#ffffff', transparent:true, opacity:rr(.18,.32), depthWrite:false}));
    const a = rr(0,6.283), r = rr(40,170); s.position.set(Math.cos(a)*r, groundH(Math.cos(a)*r, Math.sin(a)*r)+rr(2,6), Math.sin(a)*r); const w = rr(40,80); s.scale.set(w, w*.3, 1); mist.add(s); }
  W.anim.push((t,dt) => { clouds.rotation.y += dt*0.004; mist.rotation.y -= dt*0.003; });
  W.lowHide = [grass, mist];
}

function buildFriends(scene, W, startPos){
  const sph = r => new THREE.SphereGeometry(r, 18, 14);
  const eyeW = new THREE.MeshStandardMaterial({color:'#ffffff',roughness:.25}), eyeB = new THREE.MeshStandardMaterial({color:'#1a1a1a',roughness:.2});
  const cheek = new THREE.MeshStandardMaterial({color:'#f4a0a0',roughness:.8}), sprout = new THREE.MeshStandardMaterial({color:'#4f9a3f',roughness:.7});
  function critter(col){
    const g = new THREE.Group(), b = new THREE.Group(); g.add(b);
    const mat = new THREE.MeshStandardMaterial({name:'pousse',color:col,roughness:.5});
    const body = new THREE.Mesh(new THREE.SphereGeometry(.45,32,24), mat); body.scale.set(1,.92,1); body.position.y = .42; body.castShadow = true; b.add(body);
    [-1,1].forEach(s => {
      const e = new THREE.Mesh(sph(.11), eyeW); e.position.set(s*.16,.52,.36); b.add(e);
      const p = new THREE.Mesh(sph(.068), eyeB); p.position.set(s*.16,.52,.45); b.add(p);
      const hl = new THREE.Mesh(sph(.024), eyeW); hl.position.set(s*.16+.03,.56,.51); b.add(hl);
      const c = new THREE.Mesh(sph(.075), cheek); c.scale.set(1,.6,.4); c.position.set(s*.29,.38,.34); b.add(c);
      const f = new THREE.Mesh(sph(.13), mat); f.scale.set(1,.55,1.25); f.position.set(s*.2,.05,.08); f.castShadow = true; g.add(f);
    });
    const mouth = new THREE.Mesh(new THREE.TorusGeometry(.06,.016,6,14,Math.PI), eyeB); mouth.rotation.z = Math.PI; mouth.position.set(0,.4,.43); b.add(mouth);
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(.025,.035,.28,6), sprout); stem.position.y = .95; b.add(stem);
    const lg = new THREE.Group(); lg.position.y = 1.08; b.add(lg);
    [-1,1].forEach(s => { const l = new THREE.Mesh(sph(.15), sprout); l.scale.set(1,.25,.55); l.position.x = s*.13; l.rotation.z = s*.5; lg.add(l); });
    scene.add(g); return { g, b, lg };
  }
  const cols = ['#DFEABB','#FFF5A9','#DAE0F3','#B5DEF8','#F9C9A8','#CFE8C0','#E9D8F5'];
  const crit = [];
  const free = (x, z, r=.6) => !blocked(new THREE.Vector3(x, groundH(x,z)+.45, z), r, M_WORLD);
  for (let k=0;k<7;k++){ const c = critter(cols[k]); let a, r, g = 0; do { a = rr(-.9,1.1); r = rr(11,19); } while (!free(Math.cos(a)*r, Math.sin(a)*r, .9) && g++ < 60);
    const home = new THREE.Vector3(Math.cos(a)*r, 0, Math.sin(a)*r); home.y = groundH(home.x, home.z); c.g.position.copy(home); const s = rr(.8,1.15); c.g.scale.setScalar(s);
    crit.push({ ...c, home, from:home.clone(), to:home.clone(), t:1, wait:rr(.5,3), ph:rr(0,6) }); }
  // la pousse d'accueil, sur la case Départ
  // la pousse d'accueil : au pied de la case Départ, sur l'herbe (pas sur la case des joueurs)
  const host = critter('#FFF5A9'); { let x = startPos.x + 3, z = -2.2, g = 0; while (!free(x, z, .8) && g++ < 40){ x = startPos.x + rr(2.5, 5); z = rr(-4, -1.5); } host.g.position.set(x, groundH(x,z), z); } host.g.scale.setScalar(.95);
  const up = new THREE.Vector3();
  W.anim.push((t, dt, cam) => {
    crit.forEach(c => {
      if (c.t < 1){ c.t = Math.min(1, c.t + dt/0.55); const e = c.t;
        c.g.position.lerpVectors(c.from, c.to, e); c.g.position.y += Math.sin(Math.PI*e)*0.7;
        c.b.scale.set(1 - Math.sin(Math.PI*e)*.08, 1 + Math.sin(Math.PI*e)*.14, 1);
        if (c.t >= 1) c.wait = rr(1.2, 4); }
      else { c.wait -= dt; c.b.scale.set(1 + Math.sin(t*5+c.ph)*.03, 1 - Math.sin(t*5+c.ph)*.04, 1);
        if (cam){ const dx = cam.position.x - c.g.position.x, dz = cam.position.z - c.g.position.z, want = Math.atan2(dx, dz); let d = want - c.g.rotation.y; d = Math.atan2(Math.sin(d), Math.cos(d)); c.g.rotation.y += d*Math.min(1, dt*3); }
        if (c.wait <= 0){ c.from.copy(c.g.position); const a = rr(0,6.283), r = rr(1,3.5); c.to.set(c.home.x + Math.cos(a)*r, 0, c.home.z + Math.sin(a)*r); c.to.y = groundH(c.to.x, c.to.z);
          const mx = (c.from.x + c.to.x)/2, mz = (c.from.z + c.to.z)/2; if (!free(c.to.x, c.to.z) || !free(mx, mz, .5)){ c.wait = .3; return; }
          c.g.rotation.y = Math.atan2(c.to.x - c.from.x, c.to.z - c.from.z); c.t = 0; } }
      c.lg.rotation.z = Math.sin(t*3+c.ph)*.25;
    });
    host.lg.rotation.z = Math.sin(t*6)*.5; host.b.position.y = Math.abs(Math.sin(t*2.4))*.18; host.b.rotation.z = Math.sin(t*2.4)*.08;
    if (cam) host.g.rotation.y = Math.atan2(cam.position.x - host.g.position.x, cam.position.z - host.g.position.z);
  });

  // papillons
  const wingGeo = new THREE.PlaneGeometry(.36,.28); wingGeo.translate(.18,0,0); wingGeo.rotateX(-Math.PI/2);
  const bodyGeo = new THREE.CylinderGeometry(.03,.03,.3,6); bodyGeo.rotateX(Math.PI/2);
  const bodyM = new THREE.MeshStandardMaterial({color:'#2E2E2E'}), wc = ['#FFF5A9','#DAE0F3','#B5DEF8','#F38F30','#F9C9D0'];
  for (let k=0;k<16;k++){ const g = new THREE.Group(), wm = new THREE.MeshStandardMaterial({color:wc[k%5], side:THREE.DoubleSide, roughness:.5, emissive:wc[k%5], emissiveIntensity:.15});
    const wr = new THREE.Mesh(wingGeo, wm), wl = new THREE.Mesh(wingGeo, wm); wl.scale.x = -1; g.add(wr, wl, new THREE.Mesh(bodyGeo, bodyM)); scene.add(g);
    const cx = rr(-14,14), cz = rr(-14,14), R = rr(3,7), ph = rr(0,6), sp = rr(.25,.5)*(k%2?1:-1), yb = k<12 ? rr(1.5,5) : rr(40,47), prev = new THREE.Vector3();
    W.anim.push(t => { const a = t*sp+ph; prev.copy(g.position);
      g.position.set(cx*(k<12?1:.6) + Math.cos(a)*R, yb + Math.sin(t*.8+ph)*1.2, cz*(k<12?1:.6) + Math.sin(a*1.3)*R);
      if (k>=12){ g.position.x += Math.cos(ph)*10; g.position.z += Math.sin(ph)*10; }
      resolve(g.position, .35, M_ALL, { lift:.6 });
      up.subVectors(g.position, prev); if (up.lengthSq()>1e-6) g.lookAt(g.position.clone().add(up));
      const f = Math.sin(t*13+ph)*1.05; wr.rotation.z = f; wl.rotation.z = -f; });
  }

  // champignons
  const capGeo = new THREE.SphereGeometry(1, 24, 10, 0, Math.PI*2, 0, Math.PI/2), stemGeo = new THREE.CylinderGeometry(.16,.22,1,12);
  const stemM = new THREE.MeshStandardMaterial({color:'#F7F4EC',roughness:.7}), dotM = new THREE.MeshStandardMaterial({color:'#ffffff',roughness:.6});
  const capC = [['#E8664A',0],['#F38F30',0],['#8081BD',.6],['#B5DEF8',.6],['#E8664A',0]];
  for (let k=0;k<14;k++){ const a = rr(0,6.283), r = rr(8.5,19), cx = Math.cos(a)*r, cz = Math.sin(a)*r;
    const nm = 1 + ((rnd()*3)|0); for (let j=0;j<nm;j++){ const [cc, em] = capC[(k+j)%5], s = rr(.35,.8), x = cx+rr(-.8,.8), z = cz+rr(-.8,.8), y = groundH(x,z);
      const g = new THREE.Group(); g.position.set(x, y, z); g.scale.setScalar(s); g.rotation.z = rr(-.12,.12); scene.add(g); addOb(x, y+.6*s, z, .75*s);
      const st = new THREE.Mesh(stemGeo, stemM); st.position.y = .5; st.castShadow = true; g.add(st);
      const cap = new THREE.Mesh(capGeo, new THREE.MeshStandardMaterial({color:cc, roughness:.5, emissive:cc, emissiveIntensity:em})); cap.scale.set(.7,.5,.7); cap.position.y = .95; cap.castShadow = true; g.add(cap);
      if (!em) for (let d=0;d<5;d++){ const da = d/5*6.283+k, dm = new THREE.Mesh(sph(.08), dotM); dm.position.set(Math.cos(da)*.45, 1.25, Math.sin(da)*.45); g.add(dm); } }
  }
}

export { LAKE, groundH, buildLandscape, buildFriends };

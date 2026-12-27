import * as THREE from 'three';
// L'Arbre-Monde — version CUBIQUE (voxels) : même parcours, mêmes biomes, même logique
import { TILES, TS, TY, TA, rad, tilePos, pathAngleAt, particles, canvasTex } from './monde-scene.js';
import { groundH, LAKE } from './monde-paysage.js';

let seed = 23; const rnd = () => (seed = (seed*16807)%2147483647)/2147483647;
const rr = (a,b) => a + (b-a)*rnd();
const P = (a,r,y) => new THREE.Vector3(Math.cos(a)*r, y, Math.sin(a)*r);
const BOX = new THREE.BoxGeometry(1,1,1);
const o = new THREE.Object3D(), col = new THREE.Color();

function pix(fn){ const c = document.createElement('canvas'); c.width = c.height = 16; const x = c.getContext('2d');
  for (let py=0; py<16; py++) for (let px=0; px<16; px++){ x.fillStyle = fn(px,py); x.fillRect(px,py,1,1); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.magFilter = THREE.NearestFilter; t.minFilter = THREE.NearestMipmapLinearFilter; return t; }
const pick = a => a[(rnd()*a.length)|0];
const DIRT = ['#8a6040','#7a5236','#96694a','#80583a'], GRASS = ['#6fa544','#7cb24c','#5f9a3c','#86bb55'];
const TEX = {
  grassTop: pix(() => pick(GRASS)),
  grassSide: pix((x,y) => y<3 || (y===3 && rnd()<.5) ? pick(GRASS) : pick(DIRT)),
  dirt: pix(() => pick(DIRT)),
  bark: (() => { const cols = []; for (let i=0;i<16;i++) cols.push(pick(['#8f6a44','#7d5a38','#a07a52','#6f4f32'])); return pix((x,y) => rnd()<.18 ? pick(['#5a3e26','#b08a60']) : cols[x]); })(),
  leaves: pix(() => rnd()<.15 ? '#2a5a27' : pick(['#3f7f35','#4f9a3f','#2f6a2c','#5fae4a'])),
  stone: pix(() => pick(['#9a9c92','#8a8c84','#a8aaa0','#7e8078'])),
  planks: pix((x,y) => (y%4===3) ? '#6e4a28' : ((x+((y>>2)*5))%16===0 ? '#7a5230' : pick(['#a87545','#9a6a3c','#b07c4a']))),
  sand: pix(() => pick(['#e3d3a0','#d8c690','#eadcae']))
};
const M = (o) => new THREE.MeshStandardMaterial({ roughness:.9, ...o });
const MAT = { top:M({name:'herbe',map:TEX.grassTop}), side:M({name:'herbe_cote',map:TEX.grassSide}), dirt:M({name:'terre',map:TEX.dirt}),
  bark:M({name:'ecorce',map:TEX.bark,emissive:'#3a2a1a',emissiveIntensity:.35}), leaves:M({name:'feuilles',map:TEX.leaves}), stone:M({name:'pierre',map:TEX.stone}), planks:M({name:'planches',map:TEX.planks,roughness:.8}), sand:M({name:'sable',map:TEX.sand}) };
const grassMats = [MAT.side, MAT.side, MAT.top, MAT.dirt, MAT.side, MAT.side];

function batch(mat, max, geo=BOX){ const im = new THREE.InstancedMesh(geo, mat, max); im.n = 0; im.max = max; return im; }
function put(im, x,y,z, sx=1, sy=sx, sz=sx, c='#ffffff', ry=0, rx=0, rz=0){ if (im.n >= im.max) return;
  o.position.set(x,y,z); o.rotation.set(rx,ry,rz); o.scale.set(sx,sy,sz); o.updateMatrix(); im.setMatrixAt(im.n, o.matrix); im.setColorAt(im.n, c instanceof THREE.Color ? c : col.set(c)); im.n++; }
function fin(scene, im, cast=false, recv=true){ im.count = im.n; im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true; im.castShadow = cast; im.receiveShadow = recv; scene.add(im); return im; }

function buildVoxelWorld(scene){
  const W = { tiles:[], tileMeshes:[], anim:[], particles:[], lowHide:[] };
  const glowTex = canvasTex(64,64,(x)=>{ const g=x.createRadialGradient(32,32,0,32,32,32); g.addColorStop(0,'rgba(255,255,255,1)'); g.addColorStop(.25,'rgba(255,255,255,.45)'); g.addColorStop(1,'rgba(255,255,255,0)'); x.fillStyle=g; x.fillRect(0,0,64,64); });
  const glow = (color, size, pos, op=.8) => { const s = new THREE.Sprite(new THREE.SpriteMaterial({map:glowTex,color,transparent:true,opacity:op,blending:THREE.AdditiveBlending,depthWrite:false})); s.scale.setScalar(size); s.position.copy(pos); scene.add(s); return s; };
  const box = (mat, x,y,z, sx,sy,sz, parent=scene, cast=true) => { const m = new THREE.Mesh(BOX, mat); m.position.set(x,y,z); m.scale.set(sx,sy,sz); m.castShadow = cast; m.receiveShadow = true; parent.add(m); return m; };

  // ---------- arbre en voxels : tronc, racines, branches ----------
  const vox = new Map();
  const addV = (x,y,z) => vox.set(x+','+y+','+z, [x,y,z]);
  for (let y=-2; y<=59; y++){ const r = rad(y+.5); if (r < .3) continue; const R = Math.ceil(r)+1;
    for (let gx=-R; gx<=R; gx++) for (let gz=-R; gz<=R; gz++){ const d = Math.hypot(gx,gz); if (d <= r+.2 && d > r-1.7) addV(gx,y,gz); } }
  const voxSphere = (c, r) => { const R = Math.ceil(r); for (let dx=-R;dx<=R;dx++) for (let dy=-R;dy<=R;dy++) for (let dz=-R;dz<=R;dz++) if (dx*dx+dy*dy+dz*dz <= (r+.3)*(r+.3)) addV(Math.round(c.x)+dx, Math.round(c.y)+dy, Math.round(c.z)+dz); };
  const voxCurve = (curve, r0, r1) => { const n = Math.ceil(curve.getLength()/0.5), p = new THREE.Vector3(); for (let i=0;i<=n;i++){ const t = i/n; curve.getPointAt(t,p); voxSphere(p, Math.max(.45, r0+(r1-r0)*t)); } };
  function branch(a, y0, len, rise, r0){ const R = rad(y0), pts = [P(a,R*.5,y0-.6), P(a+.08,R+len*.35,y0+rise*.25), P(a-.06,R+len*.7,y0+rise*.7), P(a+.05,R+len,y0+rise)];
    voxCurve(new THREE.CatmullRomCurve3(pts), r0*1.1, r0*.35); const e = pts[3]; return new THREE.Vector3(Math.round(e.x), Math.round(e.y), Math.round(e.z)); }
  for (let k=0;k<11;k++){ const a = k/11*Math.PI*2+rr(-.2,.2), r1 = rr(13,20);
    voxCurve(new THREE.CatmullRomCurve3([P(a,3,4.5), P(a+.05,7.5,1.2), P(a+.12,r1*.7,-.3), P(a+.2,r1,-1.6)]), rr(1.1,1.5), .45); }

  // ---------- sol voxel : blocs d'herbe, lac, collines ----------
  const NR = 52, H = new Map(), th = (x,z) => Math.round(groundH(x,z));
  for (let gx=-NR; gx<=NR; gx++) for (let gz=-NR; gz<=NR; gz++) if (Math.hypot(gx,gz) <= NR) H.set(gx+','+gz, th(gx,gz));
  const gTop = batch(grassMats, 9500), gFill = batch(MAT.dirt, 6000), sand = batch(MAT.sand, 2500);
  const water = batch(new THREE.MeshStandardMaterial({name:'eau',color:'#5fa9d6',roughness:.1,metalness:.1,transparent:true,opacity:.85}), 2500);
  const WL = -1.6;
  H.forEach((h, k) => { const [gx,gz] = k.split(',').map(Number), ld = Math.hypot(gx-LAKE.x, gz-LAKE.z);
    const tint = col.setHSL(.26+rr(-.015,.015), .45, .5+rr(-.04,.04)).clone().multiplyScalar(1.7);
    if (ld < LAKE.r+2 && h <= -2){ put(sand, gx, h-.5, gz); if (h < WL) put(water, gx, WL-.5, gz, 1, 1, 1); }
    else put(gTop, gx, h-.5, gz, 1,1,1, tint);
    let mn = h; [[1,0],[-1,0],[0,1],[0,-1]].forEach(([dx,dz]) => { const n = H.get((gx+dx)+','+(gz+dz)); if (n !== undefined) mn = Math.min(mn, n); });
    for (let y=h-1; y>mn; y--) put(gFill, gx, y-.5, gz); });
  const FS = 4, fTop = batch(grassMats, 11000), fFill = batch(MAT.dirt, 9000), FH = new Map();
  for (let gx=-58; gx<=58; gx++) for (let gz=-58; gz<=58; gz++){ const x = gx*FS, z = gz*FS, d = Math.hypot(x,z); if (d > 50 && d <= 236) FH.set(gx+','+gz, th(x,z)); }
  FH.forEach((h, k) => { const [gx,gz] = k.split(',').map(Number), x = gx*FS, z = gz*FS;
    put(fTop, x, h-FS/2, z, FS, FS, FS, col.setHSL(.27+rr(-.02,.02), .4, .42+rr(-.04,.04)).clone().multiplyScalar(1.8));
    let mn = h; [[1,0],[-1,0],[0,1],[0,-1]].forEach(([dx,dz]) => { const n = FH.get((gx+dx)+','+(gz+dz)); if (n !== undefined) mn = Math.min(mn, n); });
    for (let y=h-FS; y>mn-FS; y-=FS) put(fFill, x, y-FS/2, z, FS); });
  [gTop, gFill, sand, water, fTop, fFill].forEach(im => fin(scene, im, false, true));

  // ---------- montagnes en paliers ----------
  W.haze = { value: new THREE.Color('#dbeaf8') };
  const ph = [rr(0,6),rr(0,6),rr(0,6)];
  const ridge = a => .25 + .75*(.55*Math.abs(Math.sin(a*3+ph[0])) + .3*Math.abs(Math.sin(a*7.3+ph[1])) + .16*Math.abs(Math.sin(a*17+ph[2])));
  const mMat = amt => { const m = new THREE.MeshLambertMaterial({name:'montagne', fog:false}); m.onBeforeCompile = sh => { sh.uniforms.uHaze = W.haze; sh.fragmentShader = 'uniform vec3 uHaze;\n' + sh.fragmentShader.replace('#include <dithering_fragment>', '#include <dithering_fragment>\n gl_FragColor.rgb = mix(gl_FragColor.rgb, uHaze, '+amt.toFixed(2)+');'); }; return m; };
  const mNear = batch(mMat(.38), 2600), mFar = batch(mMat(.62), 3200), snowN = batch(mMat(.3), 1500), snowF = batch(mMat(.55), 1800);
  const cLow = new THREE.Color('#5f8a5a'), cHigh = new THREE.Color('#8f9aa6');
  for (let gx=-44; gx<=44; gx++) for (let gz=-44; gz<=44; gz++){ const x = gx*10, z = gz*10, r = Math.hypot(x,z); if (r < 245 || r > 430) continue;
    const prof = Math.sin(Math.PI*(r-245)/185), a = Math.atan2(z,x), h = Math.round(ridge(a)*prof*(r<335?46:78)/5)*5 + 5; if (h < 6) continue;
    const near = r < 335; put(near?mNear:mFar, x, (h-10)/2, z, 10, h+10, 10, cLow.clone().lerp(cHigh, Math.min(1, h/40)));
    if (h > (near?34:44)) put(near?snowN:snowF, x, h-2, z, 10.1, 4.2, 10.1, '#f4f7fb'); }
  [mNear, mFar, snowN, snowF].forEach(im => fin(scene, im, false, false));

  // ---------- forêt cubique ----------
  const trunks = batch(MAT.bark, 800), leaves = batch(MAT.leaves, 2600);
  const LC = ['#ffffff','#e6f2dd','#d0e6c4','#f2fae8'];
  for (let k=0, g=0; k<760 && g<4000; g++){ const a = rr(0,6.283), r = 30 + 160*Math.sqrt(rnd()), x = Math.round(Math.cos(a)*r), z = Math.round(Math.sin(a)*r);
    if (Math.hypot(x-LAKE.x, z-LAKE.z) < LAKE.r+5) continue; k++;
    const base = r < 52 ? (H.get(x+','+z) ?? th(x,z)) : th(x,z), s = r < 60 ? 1 : rr(1.2,2), c = pick(LC);
    put(trunks, x, base+1.5*s, z, s, 3*s, s);
    if (k%3){ [[5,2.5],[3.6,3.7],[2.2,4.9],[1,5.9]].forEach(([w,y]) => put(leaves, x, base+y*s, z, w*s, 1.2*s, w*s, col.set(c).multiplyScalar(.8))); }
    else { put(leaves, x, base+4*s, z, 4*s, 3.4*s, 4*s, c); put(leaves, x, base+6.3*s, z, 2.4*s, 1.4*s, 2.4*s, c); } }
  fin(scene, trunks, true); fin(scene, leaves, true);
  const flowers = batch(M({name:'fleurs',roughness:.6}), 700), FC = ['#FFF5A9','#DAE0F3','#F9C9D0','#FFFFFF','#F38F30','#B5DEF8'];
  for (let k=0;k<700;k++){ const a = rr(0,6.283), r = 8 + 36*Math.sqrt(rnd()), x = Math.round(Math.cos(a)*r), z = Math.round(Math.sin(a)*r), h = H.get(x+','+z); if (h === undefined || h <= -2) continue;
    const ox = rr(-.35,.35), oz = rr(-.35,.35); if (k%2) put(flowers, x+ox, h+.14, z+oz, .22, .22, .22, FC[k%6]); else put(flowers, x+ox, h+.2, z+oz, .1, .4, .1, '#5f9a3c'); }
  W.lowHide.push(fin(scene, flowers));
  const rocks = batch(MAT.stone, 80);
  for (let k=0;k<16;k++){ const a = rr(0,6.28), r = rr(20,38), x = Math.round(Math.cos(a)*r), z = Math.round(Math.sin(a)*r), b = th(x,z);
    put(rocks, x, b+.5, z, 2, 1, 2); put(rocks, x+rr(-.5,.5), b+1.5, z+rr(-.5,.5), 1, 1, 1); if (k%2) put(rocks, x+1.5, b+.5, z, 1, 1, 1); }
  fin(scene, rocks, true);
  // nuages cubiques
  const clouds = batch(new THREE.MeshLambertMaterial({name:'nuage',color:'#ffffff',transparent:true,opacity:.92,fog:false,emissive:'#ffffff',emissiveIntensity:.35}), 140);
  for (let k=0;k<36;k++){ const a = rr(0,6.283), r = rr(160,420), x = Math.cos(a)*r, z = Math.sin(a)*r, y = rr(70,130), w = rr(14,34), d = rr(10,22);
    put(clouds, x, y, z, w, 4, d); put(clouds, x+rr(-4,4), y+3, z+rr(-3,3), w*.55, 3, d*.6); if (k%2) put(clouds, x+w*.4, y-1, z+d*.3, w*.4, 3, d*.5); }
  const cloudsG = new THREE.Group(); cloudsG.add(fin(scene, clouds, false, false)); scene.add(cloudsG);
  W.anim.push((t,dt) => { cloudsG.rotation.y += dt*.004; });

  // ---------- Biome 1 : clairière des racines ----------
  [['#B5DEF8','#58c8ff'],['#8081BD','#9d86ff']].forEach(([c,e],ci) => {
    const mat = M({name:'cristal',color:c,emissive:e,emissiveIntensity:2.2,roughness:.15,transparent:true,opacity:.92}), im = batch(mat, 70);
    for (let k=0;k<14;k++){ const a = rr(0,6.28), r = rr(9,24), cx = Math.cos(a)*r, cz = Math.sin(a)*r, b = th(cx,cz);
      for (let j=0;j<5;j++) put(im, cx+rr(-.8,.8), b+.8, cz+rr(-.8,.8), rr(.35,.6), rr(1.4,3.6), rr(.35,.6), '#ffffff', rr(0,1.5), rr(-.35,.35), rr(-.35,.35));
      if (k%2===ci) glow(e, 5, new THREE.Vector3(cx,b+1,cz), .45); }
    fin(scene, im); W.anim.push(t => { mat.emissiveIntensity = 1.8 + .5*Math.sin(t*.8+ci*2); }); });
  [['#58c8ff',P(.8,12,3)],['#9d86ff',P(3.1,13,2.5)],['#58c8ff',P(4.9,11,3)]].forEach(([c,p]) => { const l = new THREE.PointLight(c,50,24,1.6); l.position.copy(p); scene.add(l); });
  W.particles.push(particles(220, () => { const a = rr(0,6.28), r = rr(6,24); return [Math.cos(a)*r, rr(0,13), Math.sin(a)*r]; }, {color:'#FFF5A9',size:.22,amp:.9}));

  // ---------- Biome 2 : forge ----------
  const brass = M({name:'laiton',color:'#c8964a',metalness:.85,roughness:.35}), copper = M({name:'cuivre',color:'#b0643f',metalness:.8,roughness:.4});
  for (let k=0;k<8;k++){ const y = 10.2+k*1.15, a = pathAngleAt(y)+Math.PI+rr(-.9,.9), r = rad(y)+.7, R = rr(.7,1.4), mat = k%3 ? brass : copper;
    const grp = new THREE.Group(); grp.position.copy(P(a,r,y)); grp.lookAt(P(a,r+5,y)); scene.add(grp);
    const gear = new THREE.Group(); grp.add(gear);
    box(mat, 0,0,0, R*1.3, R*1.3, .3, gear); const h2 = box(mat, 0,0,0, R*1.3, R*1.3, .3, gear); h2.rotation.z = Math.PI/4;
    for (let q=0;q<4;q++){ const b = box(mat, 0,0,0, R*2.1, R*.38, .3, gear); b.rotation.z = q*Math.PI/4; }
    box(MAT.stone, 0,0,.1, R*.4, R*.4, .35, gear, false);
    const sp = (k%2?1:-1)*.5/R; W.anim.push((t,dt) => { gear.rotation.z += dt*sp; }); }
  { const y = 13.2, a = pathAngleAt(y)+Math.PI, end = branch(a, y-.5, 5.5, .6, .8);
    const top = end.y + .5; box(MAT.planks, end.x, end.y+.25, end.z, 5, .5, 5);
    const bx = end.x-1, bz = end.z; box(MAT.stone, bx, top+.5, bz, 1.2, 1, 1.2);
    box(M({name:'braise',color:'#ff7a1a',emissive:'#ff5a00',emissiveIntensity:4}), bx, top+1.02, bz, .9, .06, .9, scene, false);
    box(M({name:'fonte',color:'#2b2b2e',metalness:.7,roughness:.5}), end.x+1.2, top+.8, end.z+.4, 1.2, .35, .55); box(MAT.stone, end.x+1.2, top+.3, end.z+.4, .5, .6, .45);
    const fl = new THREE.PointLight('#ff8a33',70,20,1.6); fl.position.set(bx, top+2.2, bz); scene.add(fl);
    W.anim.push(t => { fl.intensity = 60 + 12*Math.sin(t*3.1) + 6*Math.sin(t*7.3); });
    glow('#ff7a1a', 4, new THREE.Vector3(bx, top+1.3, bz), .7);
    W.particles.push(particles(90, () => [bx+rr(-.4,.4), top+1, bz+rr(-.4,.4)], {color:'#ffb35a',size:.12,amp:.25,rise:.8,h:5})); }

  // ---------- Biome 3 : ville verticale ----------
  const winTex = canvasTex(64,128,(x,w,h) => { x.fillStyle='#000'; x.fillRect(0,0,w,h); const pal = ['#FFD58A','#B5DEF8','#DAE0F3','#F38F30'];
    for (let r=0;r<12;r++) for (let c=0;c<4;c++) if (rnd()<.55){ x.fillStyle = pick(pal); x.fillRect(4+c*15,4+r*10,9,6); } });
  winTex.magFilter = THREE.NearestFilter;
  const bMat = M({name:'immeuble',color:'#3a4068',emissive:'#ffffff',emissiveMap:winTex,emissiveIntensity:1.2,roughness:.5,metalness:.3});
  const neon = ['#8081BD','#B5DEF8','#F38F30'].map(c => M({name:'neon',color:c,emissive:c,emissiveIntensity:3.5}));
  [[20.6,-.8],[23.4,.35],[26.6,1.3]].forEach(([y,off],bi) => { const a = pathAngleAt(y)+Math.PI+off, end = branch(a, y, 10+bi, 2.4, .95), top = end.y+.5;
    box(MAT.stone, end.x, end.y+.25, end.z, 6, .5, 6);
    for (let k=0;k<8;k++){ const w = Math.round(rr(1,2)), d = Math.round(rr(1,2)), h = Math.round(rr(2,5)), bx = end.x+Math.round(rr(-2,2))+.0, bz = end.z+Math.round(rr(-2,2));
      box(bMat, bx, top+h/2, bz, w*.9, h, d*.9); if (k%2===0) box(neon[k%3], bx, top+h+.05, bz, w*.9+.06, .1, d*.9+.06, scene, false); }
    [[0,3],[0,-3],[3,0],[-3,0]].forEach(([dx,dz]) => box(neon[bi], end.x+dx, top+.05, end.z+dz, dx?.1:6, .1, dz?.1:6, scene, false));
    glow(['#8081BD','#B5DEF8','#F38F30'][bi], 9, new THREE.Vector3(end.x, top+1.5, end.z), .3); });
  const dMat = M({name:'drone',color:'#1b1e2c',metalness:.6,roughness:.4}), led = M({name:'led',color:'#B5DEF8',emissive:'#58c8ff',emissiveIntensity:5});
  const scan = new THREE.MeshBasicMaterial({color:'#58c8ff',transparent:true,opacity:.12,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide});
  for (let k=0;k<7;k++){ const g = new THREE.Group(); box(dMat,0,0,0,.55,.14,.55,g); [[-1,-1],[1,-1],[-1,1],[1,1]].forEach(([x,z]) => box(led, x*.32,.1,z*.32,.22,.03,.22,g,false));
    if (k<2){ const c = new THREE.Mesh(new THREE.ConeGeometry(1.4,3.2,4,1,true), scan); c.position.y = -1.7; c.rotation.y = Math.PI/4; g.add(c); }
    scene.add(g); const r0 = rr(9,15), y0 = rr(21,29.5), a0 = rr(0,6.28), sp = rr(.12,.25)*(k%2?1:-1);
    W.anim.push(t => { const a = a0+t*sp; g.position.set(Math.cos(a)*r0, y0+Math.sin(t*.7+k)*.6, Math.sin(a)*r0); g.rotation.y = -a; }); }

  // ---------- Biome 4 : bibliothèque ----------
  const bookCols = ['#007052','#056391','#8081BD','#F38F30','#FFF5A9','#DFEABB','#B5DEF8'];
  const books = batch(M({name:'livre',roughness:.7}), 80), bk = [];
  for (let k=0;k<80;k++){ put(books,0,0,0,1,1,1,bookCols[k%7]); bk.push({a:rr(0,6.28),r:rr(6.5,15),y:rr(29,38),sp:rr(.04,.12),q:Math.round(rr(0,3)),s:rr(.9,1.5)}); }
  fin(scene, books, true);
  const pages = batch(M({name:'page',color:'#F7F4EC'}), 40), pg = []; for (let k=0;k<40;k++){ put(pages,0,0,0); pg.push({a:rr(0,6.28),r:rr(5,13),y:rr(29,39),sp:rr(.1,.25)}); } fin(scene, pages);
  W.anim.push(t => { bk.forEach((b,k) => { const a = b.a+t*b.sp; o.position.set(Math.cos(a)*b.r, b.y+Math.sin(t*.6+k)*.35, Math.sin(a)*b.r); o.rotation.set(0, b.q*Math.PI/2 + t*.1, Math.sin(t*.4+k)*.15); o.scale.set(.55*b.s,.16*b.s,.75*b.s); o.updateMatrix(); books.setMatrixAt(k,o.matrix); }); books.instanceMatrix.needsUpdate = true;
    pg.forEach((p,k) => { const a = p.a+t*p.sp; o.position.set(Math.cos(a)*p.r, p.y+Math.sin(t*.9+k)*.8, Math.sin(a)*p.r); o.rotation.set(Math.sin(t*2+k)*.6, -a, Math.cos(t*1.7+k)*.4); o.scale.set(.36,.03,.48); o.updateMatrix(); pages.setMatrixAt(k,o.matrix); }); pages.instanceMatrix.needsUpdate = true; });
  [[31.2,-.6],[34.8,.7]].forEach(([y,off]) => { const a = pathAngleAt(y)+Math.PI+off, end = branch(a, y-1, 8, 1.5, .8);
    const g = new THREE.Group(); g.position.copy(end); g.lookAt(0,end.y,0); scene.add(g);
    box(MAT.planks, 0,1.8,0, 3.2,3.4,.9, g);
    for (let s=0;s<3;s++) for (let b=0;b<9;b++){ const h = Math.round(rr(5,8))/10; box(M({color:bookCols[(b+s)%7],roughness:.7}), -1.25+b*.31, .55+s*1.05+h/2, -.5, .28, h, .6, g, false); }
    const lp = end.clone().add(new THREE.Vector3(0,4.2,0)); glow('#FFD58A',3,lp,.8); box(M({color:'#FFD58A',emissive:'#FFB04a',emissiveIntensity:3}), lp.x, lp.y, lp.z, .5,.5,.5, scene, false);
    const l = new THREE.PointLight('#FFD58A',25,14,1.6); l.position.copy(lp); scene.add(l); });

  // ---------- Biome 5 : canopée ----------
  const canopy = batch(MAT.leaves, 400), vineC = batch(M({name:'liane',color:'#3f5c25'}), 1600);
  const leafBlob = (c, n, sp) => { for (let k=0;k<n;k++){ const s = Math.round(rr(2,3.4)); put(canopy, Math.round(c.x+rr(-sp,sp)), Math.round(c.y+rr(-sp*.4,sp*.6)), Math.round(c.z+rr(-sp,sp)), s, s, s, pick(LC)); } };
  const cabins = [];
  [[38.6,-.5,11],[41.4,.9,12],[44.2,-1.2,10.5],[46.6,.2,11.5]].forEach(([y,off,len],bi) => { const a = pathAngleAt(y)+Math.PI+off, end = branch(a, y, len, 3.2, .85);
    leafBlob(end.clone().add(new THREE.Vector3(0,3,0)), 8, 2.4);
    if (bi<3){ box(MAT.planks, end.x, end.y+.2, end.z, 4.4, .4, 4.4); const top = end.y+.4;
      const g = new THREE.Group(); g.position.set(end.x, top, end.z); g.lookAt(0, top, 0); scene.add(g);
      box(MAT.planks, 0,.8,0, 2,1.6,1.8, g); box(M({name:'toit',color:'#00543E'}), 0,1.85,0, 2.4,.5,2.2, g); box(M({color:'#00543E'}), 0,2.3,0, 1.4,.4,1.4, g);
      box(M({color:'#FFD58A',emissive:'#FFB04a',emissiveIntensity:2.5}), -.45,.95,-.91, .6,.45,.04, g, false);
      box(M({color:'#B5DEF8',emissive:'#58c8ff',emissiveIntensity:2}), .5,.95,-.91, .5,.36,.04, g, false);
      cabins.push(new THREE.Vector3(end.x, top+.1, end.z)); }
    for (let h=0;h<3;h++){ const s = end.clone().lerp(P(a,rad(y)+2,y), rr(.2,.8)), L = Math.round(rr(3,6)); for (let j=0;j<L*3;j++) put(vineC, Math.round(s.x)+.0, Math.round(s.y)-.2-j*.33, Math.round(s.z), .16, .33, .16); } });
  for (let k=0;k<cabins.length-1;k++){ const A = cabins[k], B = cabins[k+1], Mi = A.clone().lerp(B,.5); Mi.y -= 2.2; const c = new THREE.QuadraticBezierCurve3(A,Mi,B), n = Math.round(c.getLength()/.45);
    for (let j=0;j<n;j++){ const p = c.getPointAt((j+.5)/n), q = c.getPointAt(Math.min(1,(j+1)/n)); const ry = Math.atan2(q.x-p.x, q.z-p.z);
      o.position.copy(p); o.rotation.set(0,ry,0); o.scale.set(.9,.08,.3); o.updateMatrix(); }
    const pl = batch(MAT.planks, n); for (let j=0;j<n;j++){ const p = c.getPointAt((j+.5)/n), q = c.getPointAt(Math.min(1,(j+1)/n)); put(pl, p.x, p.y, p.z, .9, .08, .32, '#ffffff', Math.atan2(q.x-p.x, q.z-p.z)+Math.PI/2); } fin(scene, pl, true); }
  for (let k=0;k<6;k++){ const a = k/6*Math.PI*2+.3; leafBlob(P(a,rr(7,9),rr(57,59.5)), 2, 1); }
  fin(scene, canopy, true); fin(scene, vineC);

  // ---------- Biome 6 : fruit doré en voxels ----------
  const fruitG = new THREE.Group(), fp = new THREE.Vector3(0,64.2,0); fruitG.position.copy(fp); scene.add(fruitG);
  const gold = batch(new THREE.MeshPhysicalMaterial({name:'fruit_dore',color:'#f5c64a',metalness:.35,roughness:.35,clearcoat:1,emissive:'#F3B030',emissiveIntensity:.6}), 800);
  const vs = .42; for (let x=-4;x<=4;x++) for (let y=-5;y<=5;y++) for (let z=-4;z<=4;z++){ const d = Math.hypot(x*vs, y*vs/1.12, z*vs); if (d <= 1.65 && d > 1.05) put(gold, x*vs, y*vs, z*vs, vs, vs, vs); }
  gold.count = gold.n; gold.instanceMatrix.needsUpdate = true; gold.castShadow = true; fruitG.add(gold);
  box(MAT.bark, 0,2.1,0, .3,.9,.3, fruitG); box(MAT.leaves, .55,2.3,0, .8,.15,.45, fruitG);
  const halo = glow('#FFD58A', 9, fp, .6); const fl2 = new THREE.PointLight('#FFD58A',60,24,1.4); fl2.position.copy(fp); scene.add(fl2);
  W.anim.push(t => { fruitG.rotation.y = t*.3; fruitG.position.y = fp.y + Math.sin(t*.8)*.25; halo.material.opacity = .5 + .15*Math.sin(t*1.2); });
  W.particles.push(particles(160, () => { const a = rr(0,6.28), r = rr(2,9); return [Math.cos(a)*r, rr(48,68), Math.sin(a)*r]; }, {color:'#FFE38A',size:.2,amp:1.2}));

  // tronc/racines/branches → un seul lot de blocs d'écorce
  const barkB = batch(MAT.bark, vox.size), moss = new THREE.Color('#8fc060'), light = new THREE.Color('#e8d8c0');
  vox.forEach(([x,y,z]) => { const a = Math.atan2(z,x); let c = col.set('#ffffff');
    const m = (Math.sin(a+.6) + Math.sin(y*.4)*.4 - .2) * Math.max(0, 1-(y-2)/14); if (m > .35 && y < 14) c = moss; else if (y > 36) c = light; put(barkB, x, y, z, 1, 1, 1, c); });
  fin(scene, barkB, true);

  // ---------- 48 cases cubiques ----------
  const fillM = {}, edgeM = {};
  Object.entries(TS).forEach(([k,v]) => { fillM[k] = M({name:'case_'+k,color:v.fill,emissive:v.fill,emissiveIntensity:.22,roughness:.6,fog:false}); edgeM[k] = M({name:'bord_'+k,color:v.edge,roughness:.6,fog:false}); });
  const vinePts = [];
  TILES.forEach((type,i) => { const pos = tilePos(i), big = (type==='depart'||type==='arrivee') ? 1.3 : type==='passerelle' ? 1.12 : 1;
    const g = new THREE.Group(); g.position.copy(pos); g.lookAt(0,pos.y,0); scene.add(g);
    const m = new THREE.Mesh(new THREE.BoxGeometry(2.2*big,.5,2.2*big), [edgeM[type],edgeM[type],fillM[type],edgeM[type],edgeM[type],edgeM[type]]); m.castShadow = true; m.receiveShadow = true; m.userData = {i,type}; g.add(m);
    box(MAT.planks, 0,-.4,1.4, .4,.3,2.8, g);
    const ts = TS[type], tex = canvasTex(256,256,(x,w,h) => { x.fillStyle = ts.txt; x.textAlign = 'center'; x.textBaseline = 'middle'; const sp = type==='depart'||type==='arrivee'||type==='passerelle';
      x.font = `900 ${sp?54:118}px 'Noto Serif KR', Georgia, serif`; x.fillText(sp?ts.label.toUpperCase():String(i+1), w/2, sp?h/2-18:h/2-14);
      x.font = `700 ${sp?40:30}px 'Noto Sans KR', sans-serif`; x.fillText(sp?String(i+1):ts.label.toUpperCase(), w/2, sp?h/2+42:h/2+64); });
    const dec = new THREE.Mesh(new THREE.PlaneGeometry(1.9*big,1.9*big), new THREE.MeshStandardMaterial({map:tex,emissiveMap:tex,emissive:'#ffffff',emissiveIntensity:.35,fog:false,transparent:true,roughness:.6,polygonOffset:true,polygonOffsetFactor:-2}));
    dec.rotation.set(-Math.PI/2,0,Math.PI); dec.position.y = .255; g.add(dec);
    if (sp(type)){ const em = M({color:ts.edge,emissive:type==='passerelle'?'#8081BD':'#F38F30',emissiveIntensity:2.5}), fr = new THREE.Group(), L = 2.7*big; g.add(fr);
      [[0,L/2],[0,-L/2],[L/2,0],[-L/2,0]].forEach(([x,z]) => box(em, x, 0, z, x?.1:L+.1, .1, z?.1:L+.1, fr, false)); W.anim.push(t => fr.scale.setScalar(1+.04*Math.sin(t*1.5+i))); }
    W.tiles.push({i,type,biome:Math.floor(i/8),pos:pos.clone(),group:g,mesh:m}); W.tileMeshes.push(m); vinePts.push(pos.clone().add(new THREE.Vector3(0,-.32,0))); });
  function sp(t){ return t==='depart'||t==='arrivee'||t==='passerelle'; }
  const vc = new THREE.CatmullRomCurve3(vinePts), vn = Math.round(vc.getLength()/.3), vineB = batch(M({name:'liane',color:'#3f5c25'}), vn), leafB = batch(M({name:'feuille',color:'#5f9a3c'}), 260);
  for (let k=0;k<vn;k++){ const p = vc.getPointAt(k/vn); put(vineB, p.x, p.y, p.z, .2, .2, .2); }
  for (let k=0;k<260;k++){ const p = vc.getPointAt(k/260); put(leafB, p.x+rr(-.15,.15), p.y+rr(-.1,.08), p.z+rr(-.15,.15), .26, .06, .18, '#ffffff', rr(0,3)); }
  fin(scene, vineB); fin(scene, leafB);

  buildVoxelFriends(scene, W, W.tiles[0].pos, H);
  W.particles.forEach(p => scene.add(p));
  W.update = (t,dt,cam) => W.anim.forEach(f => f(t,dt,cam));
  W.setParticleDensity = f => { W.particles.forEach(p => p.geometry.setDrawRange(0, Math.round(p.userData.n*f))); W.lowHide.forEach(o => o.visible = f > .5); };
  return W;
}

function buildVoxelFriends(scene, W, startPos, H){
  const hAt = (x,z) => H.get(Math.round(x)+','+Math.round(z)) ?? Math.round(groundH(x,z));
  const white = M({color:'#ffffff',roughness:.3}), black = M({color:'#1a1a1a',roughness:.3}), cheek = M({color:'#f4a0a0'}), sprout = M({color:'#4f9a3f'});
  const bx = (mat, x,y,z, sx,sy,sz, p) => { const m = new THREE.Mesh(BOX, mat); m.position.set(x,y,z); m.scale.set(sx,sy,sz); m.castShadow = true; p.add(m); return m; };
  function critter(c){ const g = new THREE.Group(), b = new THREE.Group(); g.add(b); const mat = M({name:'pousse',color:c,roughness:.6});
    bx(mat, 0,.42,0, .8,.72,.8, b);
    [-1,1].forEach(s => { bx(white, s*.19,.5,.405, .2,.22,.02, b); bx(black, s*.19+.03*s*0,.47,.418, .11,.13,.02, b); bx(white, s*.19+.035,.53,.428, .04,.04,.01, b);
      bx(cheek, s*.3,.33,.405, .12,.07,.02, b); bx(mat, s*.2,.06,.05, .22,.12,.34, g); });
    bx(black, 0,.3,.406, .16,.035,.02, b); bx(black, -.08,.32,.406, .035,.05,.02, b); bx(black, .08,.32,.406, .035,.05,.02, b);
    bx(sprout, 0,.9,0, .06,.26,.06, b); const lg = new THREE.Group(); lg.position.y = 1.04; b.add(lg);
    [-1,1].forEach(s => { const l = bx(sprout, s*.13,0,0, .24,.05,.14, lg); l.rotation.z = s*.45; });
    scene.add(g); return { g, b, lg }; }
  const cols = ['#DFEABB','#FFF5A9','#DAE0F3','#B5DEF8','#F9C9A8','#CFE8C0','#E9D8F5'], crit = [];
  for (let k=0;k<7;k++){ const c = critter(cols[k]), a = rr(-.9,1.1), r = rr(11,17), home = new THREE.Vector3(Math.cos(a)*r, 0, Math.sin(a)*r); home.y = hAt(home.x, home.z);
    c.g.position.copy(home); c.g.scale.setScalar(rr(.85,1.15)); crit.push({ ...c, home, from:home.clone(), to:home.clone(), t:1, wait:rr(.5,3), ph:rr(0,6) }); }
  const host = critter('#FFF5A9'); host.g.position.copy(startPos).add(new THREE.Vector3(.4,.25,.7));
  W.anim.push((t, dt, cam) => {
    crit.forEach(c => {
      if (c.t < 1){ c.t = Math.min(1, c.t + dt/.5); const e = c.t; c.g.position.lerpVectors(c.from, c.to, e); c.g.position.y += Math.sin(Math.PI*e)*.8; c.b.scale.set(1,1+Math.sin(Math.PI*e)*.12,1); if (c.t >= 1) c.wait = rr(1.2,4); }
      else { c.wait -= dt; c.b.scale.set(1, 1 - Math.abs(Math.sin(t*5+c.ph))*.05, 1);
        if (cam){ const want = Math.atan2(cam.position.x - c.g.position.x, cam.position.z - c.g.position.z); let d = want - c.g.rotation.y; d = Math.atan2(Math.sin(d), Math.cos(d)); c.g.rotation.y += d*Math.min(1, dt*3); }
        if (c.wait <= 0){ c.from.copy(c.g.position); const a = rr(0,6.283), r = rr(1,3.5); c.to.set(Math.round(c.home.x+Math.cos(a)*r), 0, Math.round(c.home.z+Math.sin(a)*r)); c.to.y = hAt(c.to.x, c.to.z); c.g.rotation.y = Math.round(Math.atan2(c.to.x-c.from.x, c.to.z-c.from.z)/(Math.PI/2))*(Math.PI/2); c.t = 0; } }
      c.lg.rotation.z = Math.sin(t*3+c.ph)*.25; });
    host.lg.rotation.z = Math.sin(t*6)*.5; host.b.position.y = Math.abs(Math.sin(t*2.4))*.18;
    if (cam) host.g.rotation.y = Math.atan2(cam.position.x - host.g.position.x, cam.position.z - host.g.position.z); });
  // papillons carrés
  const wc = ['#FFF5A9','#DAE0F3','#B5DEF8','#F38F30','#F9C9D0'];
  for (let k=0;k<16;k++){ const g = new THREE.Group(), wm = M({color:wc[k%5],emissive:wc[k%5],emissiveIntensity:.15}), wr = new THREE.Group(), wl = new THREE.Group();
    bx(wm, .17,0,0, .32,.02,.26, wr); bx(wm, -.17,0,0, .32,.02,.26, wl); bx(black, 0,0,0, .05,.05,.3, g); g.add(wr, wl); scene.add(g);
    const cx = rr(-14,14), cz = rr(-14,14), R = rr(3,7), ph = rr(0,6), spd = rr(.25,.5)*(k%2?1:-1), yb = k<12 ? rr(1.5,5) : rr(40,47), prev = new THREE.Vector3(), dv = new THREE.Vector3();
    W.anim.push(t => { const a = t*spd+ph; prev.copy(g.position);
      g.position.set(cx*(k<12?1:.6)+Math.cos(a)*R, yb+Math.sin(t*.8+ph)*1.2, cz*(k<12?1:.6)+Math.sin(a*1.3)*R); if (k>=12){ g.position.x += Math.cos(ph)*10; g.position.z += Math.sin(ph)*10; }
      dv.subVectors(g.position, prev); if (dv.lengthSq() > 1e-6) g.lookAt(g.position.clone().add(dv)); const f = Math.sin(t*13+ph)*1.05; wr.rotation.z = f; wl.rotation.z = -f; }); }
  // champignons cubiques
  const stemM = M({color:'#F7F4EC',roughness:.7}), capC = [['#E8664A',0],['#F38F30',0],['#8081BD',.6],['#B5DEF8',.6],['#E8664A',0]];
  for (let k=0;k<14;k++){ const a = rr(0,6.283), r = rr(8.5,19), cx = Math.round(Math.cos(a)*r), cz = Math.round(Math.sin(a)*r), n = 1 + ((rnd()*3)|0);
    for (let j=0;j<n;j++){ const [cc,em] = capC[(k+j)%5], s = rr(.45,.9), x = cx+rr(-.8,.8), z = cz+rr(-.8,.8), g = new THREE.Group(); g.position.set(x, hAt(x,z), z); g.scale.setScalar(s); scene.add(g);
      const cm = M({color:cc,emissive:cc,emissiveIntensity:em,roughness:.5}); bx(stemM, 0,.4,0, .36,.8,.36, g); bx(cm, 0,.95,0, 1.2,.36,1.2, g); bx(cm, 0,1.2,0, .8,.2,.8, g);
      if (!em) [[.35,.35],[-.3,-.1],[.05,-.4],[-.1,.35]].forEach(([dx,dz]) => bx(white, dx,1.14,dz, .16,.02,.16, g)); } }
}

export { buildVoxelWorld };

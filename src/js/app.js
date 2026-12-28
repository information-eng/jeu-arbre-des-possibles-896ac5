import * as THREE from 'three';
import { mergeStatic } from './fusion-decor.js';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
// L'Arbre-Monde — rendu, lumière évolutive, caméra orbitale, HUD (étape 1)
import { buildWorld, BIOMES, TS, TY, TA, tileR, particleMats } from './monde-scene.js';
import { buildVoxelWorld } from './monde-voxel.js';
import { resolve, M_WORLD } from './collide.js';

const $ = s => document.querySelector(s);
const stage = $('#stage'), canvas = $('#gl');
const reduced = { on: matchMedia('(prefers-reduced-motion: reduce)').matches };

// tablette / téléphone : décor fusionné et 30 images par seconde ; la finesse part au maximum et baisse par paliers si l'appareil peine
const TABLET = matchMedia('(pointer: coarse)').matches || /Android|iPad|iPhone|Mobile/i.test(navigator.userAgent) || /[?&]tablette=1/.test(location.search);
if (TABLET) document.documentElement.classList.add('tablette');
let lowScale = 1;
// paliers tactiles : [finesse au plus, ombres]. Jamais sous 1,25, où les pixels se voient.
const PALIERS = [[2.5, true], [2.2, false], [1.7, false], [1.25, false]], PIXELS_MAX = 2.6e6; let palier = 0;
const finesse = max => Math.max(1, Math.min(devicePixelRatio, max, Math.sqrt(PIXELS_MAX / Math.max(1, stage.clientWidth * stage.clientHeight))));

const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
const scene = new THREE.Scene();
{ // éclairage d'environnement doux (ciel clair) : reflets des métaux + fill sur les faces à l'ombre
  const es = new THREE.Scene(), g = new THREE.SphereGeometry(10, 32, 16), c = [], p = g.attributes.position, A = new THREE.Color('#bfe0ff'), B = new THREE.Color('#fff4dc'), C = new THREE.Color('#7f9a5a'), t = new THREE.Color();
  for (let i=0;i<p.count;i++){ const y = p.getY(i)/10; t.copy(y>0 ? B.clone().lerp(A, y) : B.clone().lerp(C, Math.min(1,-y*2))); c.push(t.r,t.g,t.b); }
  g.setAttribute('color', new THREE.Float32BufferAttribute(c,3)); es.add(new THREE.Mesh(g, new THREE.MeshBasicMaterial({vertexColors:true, side:THREE.BackSide})));
  const pm = new THREE.PMREMGenerator(renderer); scene.environment = pm.fromScene(es, 0.02).texture; scene.environmentIntensity = 0.45; pm.dispose(); }
const camera = new THREE.PerspectiveCamera(42, 16/9, 0.3, 1400);

// ciel procédural
const skyU = { top:{value:new THREE.Color()}, hor:{value:new THREE.Color()}, bot:{value:new THREE.Color()}, uStars:{value:0}, uT:{value:0}, sunDir:{value:new THREE.Vector3(0,1,0)}, sunC:{value:new THREE.Color('#fff')} };
const sky = new THREE.Mesh(new THREE.SphereGeometry(600,32,16), new THREE.ShaderMaterial({ uniforms:skyU, side:THREE.BackSide, depthWrite:false,
  vertexShader:`varying vec3 vW; void main(){ vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; gl_Position.z=gl_Position.w; }`,
  fragmentShader:`uniform vec3 top,hor,bot,sunDir,sunC; uniform float uStars,uT; varying vec3 vW;
  float h(vec3 p){ return fract(sin(dot(p,vec3(12.9898,78.233,45.164)))*43758.5453); }
  void main(){ vec3 d=normalize(vW-cameraPosition); float y=d.y;
    vec3 c = y>0. ? mix(hor,top,pow(clamp(y,0.,1.),.55)) : mix(hor,bot,clamp(-y*3.,0.,1.));
    vec3 q=floor(d*260.); float r=h(q); float s=step(.9965,r)*smoothstep(.02,.35,y)*uStars;
    c += s*(.55+.45*sin(uT*.8+r*40.))*vec3(1.,.97,.9);
    float sd=max(dot(d,sunDir),0.); c += sunC*(smoothstep(.9993,.9997,sd)*3. + pow(sd,90.)*.55 + pow(sd,8.)*.12);
    gl_FragColor=vec4(c,1.);
    #include <colorspace_fragment>
  }` }));
sky.renderOrder = -10; scene.add(sky);
scene.fog = new THREE.Fog('#fff', 70, 720);
const hemi = new THREE.HemisphereLight('#fff', '#222', .5); scene.add(hemi);
const sun = new THREE.DirectionalLight('#fff', 1.5); sun.castShadow = true;
Object.assign(sun.shadow.camera, { left:-30, right:30, top:30, bottom:-30, near:1, far:160 });
sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.03; scene.add(sun, sun.target);

// ambiance par biome : ciel, brouillard, soleil, exposition
// la lumière monte avec le joueur : aube douce aux racines → plein soleil au sommet
const K = [
  { top:'#86bde0', hor:'#f6e2bf', bot:'#9fb98a', fog:'#eadfc6', fn:70, ff:720, sun:'#ffd9a6', si:2.0, hs:'#d6ecf8', hg:'#6a7d44', hi:1.3, ex:1.0, el:16 },
  { top:'#6fb2e2', hor:'#f5e6c9', bot:'#9fb98a', fog:'#ebe3cf', fn:80, ff:780, sun:'#ffe4b8', si:2.4, hs:'#d9edf9', hg:'#6a7d44', hi:1.05, ex:1.0, el:26 },
  { top:'#5aa6e2', hor:'#e6ecf6', bot:'#a3bd90', fog:'#e0e8f2', fn:90, ff:840, sun:'#fff0d8', si:2.7, hs:'#dcebfa', hg:'#6a7d44', hi:1.1, ex:1.0, el:36 },
  { top:'#489be2', hor:'#dbeaf8', bot:'#a3bd90', fog:'#d8e7f5', fn:100, ff:900, sun:'#fff6e6', si:3.0, hs:'#dcecfb', hg:'#6a7d44', hi:1.15, ex:1.0, el:46 },
  { top:'#3a8fe0', hor:'#d2e9fa', bot:'#a3bd90', fog:'#d2e6f7', fn:110, ff:960, sun:'#fffaf0', si:3.2, hs:'#e0eefc', hg:'#6a7d44', hi:1.2, ex:1.02, el:56 },
  { top:'#2a80da', hor:'#cbe7fb', bot:'#a8c294', fog:'#cde5f8', fn:130, ff:1050, sun:'#ffffff', si:3.5, hs:'#e4f1fd', hg:'#6a7d44', hi:1.25, ex:1.05, el:66 }
].map(k => { const e = k.el*Math.PI/180, az = -0.75; return { ...k, top:new THREE.Color(k.top), hor:new THREE.Color(k.hor), bot:new THREE.Color(k.bot), fog:new THREE.Color(k.fog), sun:new THREE.Color(k.sun), hs:new THREE.Color(k.hs), hg:new THREE.Color(k.hg), sd:new THREE.Vector3(Math.cos(e)*Math.cos(az), Math.sin(e), Math.cos(e)*Math.sin(az)) }; });
const biomeF = y => THREE.MathUtils.clamp((y - TY(3.5)) / (TY(8)-TY(0)), 0, 5);
const tv = new THREE.Vector3();
function applyAmbience(f){
  const a = K[Math.floor(f)], b = K[Math.min(5, Math.floor(f)+1)], t = THREE.MathUtils.smoothstep(f - Math.floor(f), 0, 1);
  skyU.top.value.lerpColors(a.top,b.top,t); skyU.hor.value.lerpColors(a.hor,b.hor,t); skyU.bot.value.lerpColors(a.bot,b.bot,t);
  scene.fog.color.lerpColors(a.fog,b.fog,t); scene.fog.near = THREE.MathUtils.lerp(a.fn,b.fn,t); scene.fog.far = THREE.MathUtils.lerp(a.ff,b.ff,t);
  sun.color.lerpColors(a.sun,b.sun,t); sun.intensity = THREE.MathUtils.lerp(a.si,b.si,t);
  hemi.color.lerpColors(a.hs,b.hs,t); hemi.groundColor.lerpColors(a.hg,b.hg,t); hemi.intensity = THREE.MathUtils.lerp(a.hi,b.hi,t);
  renderer.toneMappingExposure = THREE.MathUtils.lerp(a.ex,b.ex,t);
  tv.lerpVectors(a.sd,b.sd,t).normalize(); skyU.sunDir.value.copy(tv); skyU.sunC.value.copy(sun.color); if (W && W.haze) W.haze.value.copy(skyU.hor.value).convertLinearToSRGB();
  sun.target.position.copy(controls.target); sun.position.copy(controls.target).addScaledVector(tv, 50);
}

const controls = new OrbitControls(camera, canvas);
Object.assign(controls, { enableDamping:true, dampingFactor:.07, minDistance:3, maxDistance:90, maxPolarAngle:Math.PI*0.58, screenSpacePanning:true, rotateSpeed:.6, zoomSpeed:.8 });

let W = null;
const clock = { last: performance.now(), elapsedTime: 0, getDelta(){ const n = performance.now(), d = (n - this.last)/1000; this.last = n; this.elapsedTime += d; return d; } };

// ---------- caméra cinématique ----------
let fly = null, tour = null;
const cyl = v => ({ a: Math.atan2(v.z, v.x), r: Math.hypot(v.x, v.z), y: v.y });
const ease = t => t<.5 ? 4*t*t*t : 1-Math.pow(-2*t+2,3)/2;
function flyTo(camPos, target, dur=2.4){
  tour = null;
  const c0 = cyl(camera.position), c1 = cyl(camPos); let da = c1.a - c0.a; da = Math.atan2(Math.sin(da), Math.cos(da));
  fly = { c0, c1:{...c1, a:c0.a+da}, t0:controls.target.clone(), t1:target.clone(), t:0, dur: reduced.on ? .001 : dur };
}
function stepFly(dt){
  if (!fly) return; fly.t = Math.min(1, fly.t + dt/fly.dur); const e = ease(fly.t), c0=fly.c0, c1=fly.c1;
  const a = c0.a+(c1.a-c0.a)*e, r = c0.r+(c1.r-c0.r)*e + Math.sin(e*Math.PI)*4, y = c0.y+(c1.y-c0.y)*e + Math.sin(e*Math.PI)*2;
  camera.position.set(Math.cos(a)*r, y, Math.sin(a)*r); controls.target.lerpVectors(fly.t0, fly.t1, e);
  if (fly.t>=1) fly = null;
}
function biomeView(b){ const m = b*8+3.5, y = TY(m), a = TA(m); if (b===5) return { cam:new THREE.Vector3(Math.cos(a)*40, 60, Math.sin(a)*40), tgt:new THREE.Vector3(0, 58, 0) }; return { cam:new THREE.Vector3(Math.cos(a)*36, y+8, Math.sin(a)*36), tgt:new THREE.Vector3(0, y+1, 0) }; }
function goBiome(b, dur){ const v = biomeView(b); flyTo(v.cam, v.tgt, dur); }
function goTile(i){ const t = W.tiles[i], a = TA(i)+0.22, r = tileR(i)+8.5; flyTo(new THREE.Vector3(Math.cos(a)*r, t.pos.y+6.5, Math.sin(a)*r), t.pos, 1.8); }
function startTour(){ fly = null; tour = { u:0 }; $('#btn-tour').classList.add('on'); }
function stopTour(){ tour = null; $('#btn-tour').classList.remove('on'); }
function stepTour(dt){
  if (!tour) return; tour.u += dt/(reduced.on ? 90 : 55); const u = Math.min(1, tour.u), y = 2 + u*60, a = u*Math.PI*5 + 0.4, r = 36 - u*4;
  const cp = new THREE.Vector3(Math.cos(a)*r, y+6, Math.sin(a)*r); camera.position.lerp(cp, Math.min(1, dt*2)); controls.target.lerp(tv.set(0,y+1,0), Math.min(1, dt*2));
  if (u>=1) stopTour();
}
controls.addEventListener('start', () => { fly = null; stopTour(); });

// ---------- qualité ----------
let quality = 'auto', low = false;
function setLow(v){
  low = v; const [max, ombresTactiles] = PALIERS[palier], ombres = TABLET ? ombresTactiles : !v, carte = TABLET ? 1024 : v ? 512 : 2048;
  renderer.setPixelRatio(TABLET ? finesse(max) : v ? lowScale : Math.min(devicePixelRatio, 2));
  renderer.shadowMap.enabled = ombres; sun.castShadow = ombres; sun.shadow.mapSize.set(carte, carte);
  if (sun.shadow.map){ sun.shadow.map.dispose(); sun.shadow.map = null; }
  scene.traverse(o => { if (o.material) [].concat(o.material).forEach(m => m.needsUpdate = true); });
  W && W.setParticleDensity(TABLET ? .45 : v ? .45 : 1);
  particleMats.forEach(m => m.uniforms.uPR.value = renderer.getPixelRatio());
  $('#q-label').textContent = quality === 'auto' ? `Auto · ${v?'basse':'haute'}` : (v ? 'Basse' : 'Haute');
  resize();
}
$('#btn-q').onclick = () => { quality = quality==='auto' ? 'haute' : quality==='haute' ? 'basse' : 'auto'; setLow(quality==='basse' || (quality==='auto' && autoLow)); };
let autoLow = false, fpsN = 0, fpsT = 0;
function measure(dt){
  if (TABLET){ // toute la partie : certaines vues sont plus lourdes que d'autres
    if (quality !== 'auto' || palier === PALIERS.length - 1) return;
    fpsN++; if (fpsN > 30) fpsT += dt;
    if (fpsN === 120){ const lent = fpsT/90 > 1/22; fpsN = 0; fpsT = 0; if (lent){ palier++; setLow(true); } }
    return; }
  if (quality !== 'auto' || fpsN > 150) return;
  fpsN++; if (fpsN > 30){ fpsT += dt; if (fpsN === 150){ const avg = fpsT/120;
    if (!low && avg > 1/42){ autoLow = true; setLow(true); fpsN = 0; fpsT = 0; }
    else if (low && avg > 1/34 && lowScale > .55){ lowScale = Math.max(.55, +(lowScale - .15).toFixed(2)); setLow(true); fpsN = 0; fpsT = 0; } } }
}

$('#btn-motion').onclick = () => { reduced.on = !reduced.on; $('#btn-motion').classList.toggle('on', reduced.on); };
$('#btn-motion').classList.toggle('on', reduced.on);
$('#btn-tour').onclick = () => tour ? stopTour() : startTour();
$('#btn-fs').hidden = !document.fullscreenEnabled; // absent sur iPhone
$('#btn-fs').onclick = () => document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen?.();

// ---------- HUD ----------
const mm = $('#minimap');
BIOMES.slice().reverse().forEach((b, ri) => { const i = 5-ri, el = document.createElement('button'); el.className='mm-item'; el.dataset.b=i; el.style.setProperty('--c', b.color);
  el.innerHTML = `<span class="mm-dot"></span><span class="mm-txt"><b>${b.name}</b><small>Cases ${i*8+1}–${i*8+8}</small></span>`; el.onclick = () => goBiome(i); mm.appendChild(el); });
let curB = -1;
function setBiomeHUD(b){
  if (b === curB) return; curB = b; const B = BIOMES[b];
  mm.querySelectorAll('.mm-item').forEach(e => e.classList.toggle('on', +e.dataset.b === b));
  const card = $('#biome-card'); card.classList.remove('show'); void card.offsetWidth;
  card.style.setProperty('--c', B.color);
  $('#bc-num').textContent = `Biome ${b+1} / 6 · Zone « ${B.zone} »`; $('#bc-name').textContent = B.name; $('#bc-theme').textContent = B.theme; $('#bc-lieu').textContent = B.lieu;
  card.classList.add('show');
}
const legend = $('#legend');
['quiz','rencontre','elan','piege','passerelle'].forEach(k => { const d=document.createElement('span'); d.className='lg'; d.innerHTML=`<i style="background:${TS[k].fill};border-color:${TS[k].edge}"></i>${TS[k].label}`; legend.appendChild(d); });

// survol / clic sur les cases
const ray = new THREE.Raycaster(), ndc = new THREE.Vector2(); let hoverI = -1, pointerMoved = false, downXY = null;
const tip = $('#tip');
canvas.addEventListener('pointermove', e => { const r = canvas.getBoundingClientRect(); ndc.set(((e.clientX-r.left)/r.width)*2-1, -((e.clientY-r.top)/r.height)*2+1); pointerMoved = true; tip.style.left = (e.clientX-r.left)+'px'; tip.style.top = (e.clientY-r.top)+'px'; });
canvas.addEventListener('pointerdown', e => downXY = [e.clientX, e.clientY]);
canvas.addEventListener('pointerup', e => { if (!downXY || Math.hypot(e.clientX-downXY[0], e.clientY-downXY[1]) > 6) return;
  const r = canvas.getBoundingClientRect(); ndc.set(((e.clientX-r.left)/r.width)*2-1, -((e.clientY-r.top)/r.height)*2+1); ray.setFromCamera(ndc, camera);
  const h = ray.intersectObjects(W.tileMeshes, false)[0]; if (h) goTile(h.object.userData.i); });
canvas.addEventListener('pointerleave', () => { hoverI = -1; tip.classList.remove('show'); });
function stepHover(){
  if (!pointerMoved) return; pointerMoved = false; ray.setFromCamera(ndc, camera);
  const h = ray.intersectObjects(W.tileMeshes, false)[0], i = h ? h.object.userData.i : -1;
  if (i === hoverI) return; if (hoverI>=0) W.tiles[hoverI].group.scale.setScalar(1);
  hoverI = i; canvas.style.cursor = i>=0 ? 'pointer' : '';
  if (i<0){ tip.classList.remove('show'); return; }
  W.tiles[i].group.scale.setScalar(1.08); const t = W.tiles[i];
  tip.innerHTML = `<b>Case ${i+1}</b> · ${TS[t.type].label}<small>${BIOMES[t.biome].name} · ${BIOMES[t.biome].theme}</small>`; tip.classList.add('show');
}
addEventListener('keydown', e => { if (e.target.closest && e.target.closest('input,textarea,select')) return; if (e.key==='ArrowUp') { e.preventDefault(); goBiome(Math.min(5, curB+1)); } if (e.key==='ArrowDown') { e.preventDefault(); goBiome(Math.max(0, curB-1)); } if (e.key.toLowerCase()==='v') tour ? stopTour() : startTour(); });

// grain de pellicule
const gc = $('#grain'), gx = gc.getContext('2d'), gimg = gx.createImageData(160, 90);
function grain(){ const d = gimg.data; for (let i=0;i<d.length;i+=4){ const v = Math.random()*255; d[i]=d[i+1]=d[i+2]=v; d[i+3]=255; } gx.putImageData(gimg,0,0); }

// décale l'image pour que le sujet reste au centre de la partie visible, à côté ou au-dessus d'un panneau (part de la largeur et de la hauteur)
const decal = { x:0, y:0, bx:0, by:0 };
function cadrer(w, h){ if (decal.x || decal.y) camera.setViewOffset(w, h, decal.x*w, decal.y*h, w, h); else if (camera.view) camera.clearViewOffset(); }
function stepDecal(dt){ const { x, y, bx, by } = decal; if (x === bx && y === by) return;
  const k = reduced.on ? 1 : Math.min(1, dt*3.5), va = (a, b) => Math.abs(b - a) < .001 ? b : a + (b - a)*k; decal.x = va(x, bx); decal.y = va(y, by); cadrer(stage.clientWidth, stage.clientHeight); }
function resize(){ const w = stage.clientWidth, h = stage.clientHeight; if (TABLET) renderer.setPixelRatio(finesse(PALIERS[palier][0])); renderer.setSize(w, h, false); camera.aspect = w/h;
  // téléphone tenu droit : on élargit l'angle pour garder l'arbre et le pion dans l'image
  camera.fov = w >= h ? 42 : Math.min(62, 42 + (1 - w/h)*32); camera.updateProjectionMatrix(); cadrer(w, h); }
new ResizeObserver(resize).observe(stage);

let frame = 0, renderOverride = null, Tacc = 0; const hooks = [];
let lastFrame = 0;
function loop(){
  requestAnimationFrame(loop);
  if (TABLET){ const now = performance.now(); if (now - lastFrame < 30) return; lastFrame = now; }
  tick(Math.min(clock.getDelta(), 0.05));
}
function tick(dt){
  Tacc += dt; const t = Tacc * (reduced.on ? 0.35 : 1);
  measure(dt); stepDecal(dt); stepFly(dt); stepTour(dt);
  controls.target.y = THREE.MathUtils.clamp(controls.target.y, -1, 66);
  const tr = Math.hypot(controls.target.x, controls.target.z); if (tr > 22) { controls.target.x *= 22/tr; controls.target.z *= 22/tr; }
  controls.update(); resolve(camera.position, 1.1, M_WORLD, { lift:1.4 }); sky.position.copy(camera.position);
  const f = biomeF(controls.target.y); applyAmbience(f); setBiomeHUD(Math.round(f));
  W.update(t, dt * (reduced.on ? .35 : 1), camera); hooks.forEach(f => f(t, dt)); skyU.uT.value = t; stepHover();
  if (!TABLET && !reduced.on && (frame++ & 1)) grain();
  if (renderOverride){ try { renderOverride(dt); } catch (e){ console.error('cinématique', e); renderOverride = null; } } else renderer.render(scene, camera);
}

await document.fonts.load("900 40px 'Noto Serif KR'"); await document.fonts.load("700 20px 'Noto Sans KR'"); await document.fonts.load("400 20px 'Noto Sans KR'");
// style du monde : ?style=cubique dans l'adresse ; le bouton « Style » recharge la page dans l'autre style
const params = new URLSearchParams(location.search), STYLE = params.get('style') === 'cubique' ? 'cubique' : 'organique';
{ const autre = STYLE === 'cubique' ? 'organique' : 'cubique'; params.set('style', autre); $('#btn-style').href = '?' + params; $('#btn-style small').textContent = STYLE === 'cubique' ? 'Cubique → Organique' : 'Organique → Cubique'; }
W = STYLE === 'cubique' ? buildVoxelWorld(scene) : buildWorld(scene);
if (TABLET){ try { mergeStatic(scene, W, camera); } catch (e){ console.warn('fusion du décor ignorée', e); } }
autoLow = TABLET; setLow(TABLET); resize(); grain();
// départ dans le ciel ; l'écran d'ouverture descend ensuite sur l'arbre entier
camera.position.set(40, 90, 60); controls.target.set(0, 44, 0);
$('#loader').classList.add('done');
loop();
window.ArbreMonde = { goBiome, goTile, startTour, stopTour, flyTo, cancelCam:() => { fly = null; stopTour(); }, isFlying:() => !!fly, onFrame:f => hooks.push(f), decaler:(x, y) => { decal.bx = x; decal.by = y; }, setRender:f => { renderOverride = f; }, __step:tick, scene, camera, renderer, controls, W, reduced };
dispatchEvent(new Event('arbremonde:ready'));

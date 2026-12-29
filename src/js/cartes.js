import * as THREE from 'three';
import { CARDS_DATA } from '../data/cartes.js';
import { consigne } from './regles.js';
// L'Arbre-Monde — étape 3 : cartes holographiques (vraies cartes du jeu), logique bonne / mauvaise réponse
import { BIOMES, TS } from './monde-scene.js';

const DATA = CARDS_DATA;
const ZONES = {1:'Les Racines', 2:'Le Tronc', 3:'La Cime'};
const esc = s => String(s).replace(/ — /g, ', ').replace(/[&<>"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const shuffle = a => { for (let i=a.length-1;i>0;i--){ const j = (Math.random()*(i+1))|0; [a[i],a[j]] = [a[j],a[i]]; } return a; };
const TYPE = {
  quiz:{name:'Quiz', kicker:'ARBRE DE VIE · QUIZ'}, rencontre:{name:'Rencontre', kicker:'ARBRE DE VIE · RENCONTRE'},
  elan:{name:'Élan', kicker:'ARBRE DE VIE · ÉLAN'}, piege:{name:'Piège', kicker:'ARBRE DE VIE · PIÈGE'}
};
// Un dessin par famille de cartes, à l'encre et en blanc : les couleurs des cartes (orange, encre, pêche) ne changent pas.
const TRAIT = 'stroke="#1a1a1a" stroke-width="5" stroke-linejoin="round" stroke-linecap="round"';
const LOOK = {
  quiz:{ mission:'Trouve la bonne réponse',
    dessin:`<path d="M60 6l12 17 20-7-1 21 21 5-13 17 13 17-21 5 1 21-20-7-12 17-12-17-20 7 1-21-21-5 13-17L8 42l21-5-1-21 20 7z" fill="#fff" ${TRAIT}/><path d="M46 48c0-19 29-18 29-2 0 11-14 11-14 22" fill="none" stroke="#1a1a1a" stroke-width="10" stroke-linecap="round"/><circle cx="61" cy="83" r="6.5" fill="#1a1a1a"/>` },
  rencontre:{ mission:'Un métier à découvrir',
    dessin:`<path d="M22 12h76a12 12 0 0 1 12 12v44a12 12 0 0 1-12 12H62l-22 22 2-22H22a12 12 0 0 1-12-12V24a12 12 0 0 1 12-12z" fill="#fff" ${TRAIT}/><circle cx="44" cy="38" r="6" fill="#1a1a1a"/><circle cx="76" cy="38" r="6" fill="#1a1a1a"/><path d="M42 54c8 12 28 12 36 0" fill="#fff" ${TRAIT}/>` },
  elan:{ mission:'Tu avances !',
    dessin:`<path d="M74 8c20-6 34 0 36 2 2 3 6 20-3 38L78 80 40 44z" fill="#fff" ${TRAIT}/><circle cx="82" cy="36" r="10" fill="#fff" ${TRAIT}/><path d="M48 38l-24 4L8 62l26-2zM82 72l-2 24-20 16 2-26z" fill="#fff" ${TRAIT}/><path d="M36 74c-14 2-18 16-20 30 14-2 28-6 30-20z" fill="#fff" ${TRAIT}/>` },
  piege:{ mission:'Une idée reçue te freine',
    dessin:`<path d="M60 10c32 0 48 20 48 42 0 16-8 26-18 32v18H30V84C20 78 12 68 12 52c0-22 16-42 48-42z" fill="#fff" ${TRAIT}/><path d="M28 44l24 10c0 12-20 14-24 4zM92 44L68 54c0 12 20 14 24 4z" fill="#fff" ${TRAIT}/><path d="M60 64l-6 12h12zM46 86v16M60 86v16M74 86v16" fill="#1a1a1a" ${TRAIT}/>` }
};
const XP = { quizGood:20, quizHint:5, rencontre:10, elan:10, piege:5 };

// ---------- textures du dé-carte 3D ----------
function wrap(x, text, maxW){ const words = text.split(' '), lines = []; let cur = ''; words.forEach(w => { const t = cur ? cur + ' ' + w : w; if (x.measureText(t).width > maxW && cur){ lines.push(cur); cur = w; } else cur = t; }); if (cur) lines.push(cur); return lines; }
function rr(x, X, Y, W, H, r){ x.beginPath(); x.roundRect(X, Y, W, H, r); }
function frontTex(card, meta, bc){
  const c = document.createElement('canvas'); c.width = 600; c.height = 840; const x = c.getContext('2d');
  x.fillStyle = '#ffffff'; rr(x,0,0,600,840,44); x.fill();
  x.fillStyle = '#f38f30'; x.beginPath(); x.roundRect(0,0,600,232,[44,44,0,0]); x.fill();
  x.fillStyle = '#1a1a1a'; x.font = "900 76px 'Noto Serif KR', serif"; x.fillText(meta.name, 52, 150);
  x.fillStyle = '#1A1A1A'; x.font = "700 34px 'Noto Sans KR', sans-serif";
  const main = card.body || card.quote || card.identity || ''; let y = 300; wrap(x, main, 490).slice(0,5).forEach(l => { x.fillText(l, 56, y); y += 46; });
  x.font = "400 26px 'Noto Sans KR', sans-serif"; x.fillStyle = '#4A4A4A';
  const sub = card.qcm ? '' : (card.consigne || card.job || ''); wrap(x, sub, 490).slice(0,4).forEach(l => { y += 6; x.fillText(l, 56, y); y += 34; });
  if (card.qcm) card.qcm.forEach((o,j) => { y += 14; x.fillStyle = '#fde3c8'; rr(x,52,y-6,496,64,14); x.fill(); x.fillStyle = '#1A1A1A'; x.font = "700 24px 'Noto Sans KR', sans-serif"; x.fillText('ABC'[j] + '  ' + wrap(x, o, 430)[0], 72, y+34); y += 64; });
  if (card.vf){ y += 20; ['VRAI','FAUX'].forEach((t,j) => { x.fillStyle = '#fde3c8'; rr(x,52+j*256,y,240,70,14); x.fill(); x.fillStyle = '#1A1A1A'; x.font = "900 30px 'Noto Sans KR', sans-serif"; x.textAlign = 'center'; x.fillText(t, 172+j*256, y+46); x.textAlign = 'left'; }); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
function backTex(){
  const c = document.createElement('canvas'); c.width = 600; c.height = 840; const x = c.getContext('2d');
  x.fillStyle = '#f38f30'; rr(x,0,0,600,840,44); x.fill();
  x.strokeStyle = 'rgba(26,26,26,.18)'; x.lineWidth = 3; for (let k=0;k<9;k++){ x.beginPath(); x.arc(300, 420, 40 + k*38, 0, Math.PI*2); x.stroke(); }
  x.fillStyle = '#fff5a9'; x.beginPath(); x.arc(300, 380, 70, 0, Math.PI*2); x.fill(); x.fillStyle = '#007052'; x.fillRect(290, 400, 20, 90);
  [[-60,-10,52],[60,-10,52],[0,-70,56],[-35,40,44],[35,40,44]].forEach(([dx,dy,r]) => { x.beginPath(); x.arc(300+dx, 380+dy, r*.7, 0, Math.PI*2); x.fill(); });
  x.fillStyle = '#1a1a1a'; x.textAlign = 'center'; x.font = "900 44px 'Noto Serif KR', serif"; x.fillText("L'Arbre des Possibles", 300, 640);
  x.font = "700 20px 'Noto Sans KR', sans-serif"; x.fillText('ARBRE DE VIE', 300, 684);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
const HOLO_V = `varying vec2 vUv; varying vec3 vN; varying vec3 vV; void main(){ vUv = uv; vec4 mv = modelViewMatrix*vec4(position,1.); vV = normalize(-mv.xyz); vN = normalize(normalMatrix*normal); gl_Position = projectionMatrix*mv; }`;
const HOLO_F = `uniform sampler2D map; uniform float uT, uFoil, uOp; varying vec2 vUv; varying vec3 vN; varying vec3 vV;
void main(){ vec4 c = texture2D(map, vUv); if (c.a < .02) discard; float f = dot(normalize(vN), normalize(vV));
  vec3 rb = .5 + .5*cos(6.2831*(vec3(0.,.33,.67) + f*1.6 + vUv.x*.9 + vUv.y*.5 + uT*.15)); rb = mix(rb, vec3(1.), .5);
  vec3 col = mix(c.rgb, c.rgb*rb*1.12, uFoil); float g = pow(max(0., 1. - abs(vUv.x + vUv.y - 1. - sin(uT*1.3)*.7)*1.6), 10.)*.35;
  gl_FragColor = vec4(col + g, c.a*uOp);
  #include <colorspace_fragment>
}`;

function createCards({ scene, camera, fx, stage, reduced }){
  const decks = {}; for (const t in DATA){ decks[t] = {}; for (const z of [1,2,3]) decks[t][z] = []; }
  function draw(type, zone){ if (!decks[type][zone].length) decks[type][zone] = shuffle(DATA[type].filter(c => c.zone === zone).map(c => c.num)); const n = decks[type][zone].shift(); return { ...DATA[type].find(c => c.num === n) }; }

  const layer = document.createElement('div'); layer.id = 'card-layer'; layer.innerHTML = '<div class="hc-scrim"></div><div class="hc-stage"></div>'; stage.appendChild(layer);
  const hcStage = layer.querySelector('.hc-stage');
  let T = 0; const holoMats = []; const tick = dt => { T += dt; holoMats.forEach(m => m.uniforms.uT.value = T); };

  // vol de la carte 3D : sort de la case, tourbillonne, se retourne, vient remplir l'écran
  function fly3D(card, meta, bc, from){
    return new Promise(res => {
      const g = new THREE.Group(), mk = tex => { const m = new THREE.ShaderMaterial({ uniforms:{ map:{value:tex}, uT:{value:0}, uFoil:{value:0}, uOp:{value:1} }, vertexShader:HOLO_V, fragmentShader:HOLO_F, transparent:true, depthTest:false, depthWrite:false }); holoMats.push(m); return m; };
      const front = new THREE.Mesh(new THREE.PlaneGeometry(1, 1.4), mk(frontTex(card, meta, bc))), back = new THREE.Mesh(new THREE.PlaneGeometry(1, 1.4), mk(backTex()));
      back.rotation.y = Math.PI; g.add(front, back); g.renderOrder = 30; front.renderOrder = back.renderOrder = 30; scene.add(g);
      const start = from.clone().add(new THREE.Vector3(0,.3,0)), mid = from.clone().add(new THREE.Vector3(0,2.3,0));
      const fov = camera.fov*Math.PI/180, d = 1.4 / (2*Math.tan(fov/2)*Math.min(.84, .92*camera.aspect*1.4)), end = camera.localToWorld(new THREE.Vector3(0,0,-d));
      const qCam = camera.quaternion.clone(), qBackCam = qCam.clone().multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0,1,0), Math.PI));
      const qFlat = new THREE.Quaternion().setFromEuler(new THREE.Euler(Math.PI/2, 0, 0)), spin = new THREE.Quaternion(), Y = new THREE.Vector3(0,1,0);
      const dur = reduced.on ? .5 : 1.45; let t = 0; fx.burst(start, bc, 18);
      const step = dt => { t = Math.min(1, t + dt/dur);
        if (t < .42){ const e = t/.42, ee = 1 - Math.pow(1-e, 3); g.position.lerpVectors(start, mid, ee); g.quaternion.copy(qFlat).slerp(qBackCam, ee).multiply(spin.setFromAxisAngle(Y, ee*Math.PI*2)); g.scale.setScalar(.35 + .65*ee); }
        else { const e = (t-.42)/.58, ee = e<.5 ? 4*e*e*e : 1 - Math.pow(-2*e+2,3)/2; g.position.lerpVectors(mid, end, ee); g.quaternion.copy(qBackCam).slerp(qCam, Math.min(1, ee*1.4)); g.scale.setScalar(1); }
        if (t >= 1){ steps.delete(step); res(g); } };
      steps.add(step);
    });
  }
  const steps = new Set();
  const update = dt => { tick(dt); steps.forEach(f => f(dt)); };

  function crackSVG(){ const paths = ['M50 62 L38 48 L30 20 L22 4','M50 62 L66 52 L80 30 L96 22','M50 62 L44 84 L30 100 L18 132','M50 62 L70 78 L76 104 L90 128','M38 48 L20 52 L4 46','M66 52 L72 40','M44 84 L58 96 L62 112'];
    return `<svg class="hc-crack" viewBox="0 0 100 140" preserveAspectRatio="none">${paths.map((d,i) => `<path d="${d}" pathLength="1" style="animation-delay:${i*.06}s"></path>`).join('')}</svg>`; }

  function open({ type, player, pos, biome, pawnPos, before, solo = false, partage = false }){
    return new Promise(async resolve => {
      const zone = pos < 16 ? 1 : pos < 32 ? 2 : 3, card = draw(type, zone), sansChrono = solo, meta = TYPE[type], B = BIOMES[biome], bc = B.color, ts = TS[type];
      if (card.consigne) card.consigne = consigne(card, solo);
      if (before) await before(card);
      const mesh = await fly3D(card, meta, bc, pawnPos);
      let body = '';
      if (type === 'quiz') body = `<p class="hc-q">${esc(card.body)}</p>` + (card.qcm ? `<div class="hc-opts">${card.qcm.map((o,j) => `<button class="hc-opt" data-i="${j}"><b>${'ABC'[j]}</b><span>${esc(o)}</span></button>`).join('')}</div>` : `<div class="hc-opts hc-vf"><button class="hc-opt" data-v="vrai"><b>VRAI</b></button><button class="hc-opt" data-v="faux"><b>FAUX</b></button></div>`);
      if (type === 'rencontre'){ const [metier, ...suite] = card.job.split('. ');
        body = `<p class="hc-id"><b>${esc(card.identity)}</b><strong>${esc(metier.replace(/\.$/, ''))}</strong>${suite.length ? `<span>${esc(suite.join('. '))}</span>` : ''}</p>${solo ? '' : `<p class="hc-q">Sa question : ${esc(card.question)}</p>`}
        <div class="hc-avis" role="group" aria-label="Ce métier te parle ?"><span>Ce métier te parle ?</span>${[['oui','Oui','M22 40c6 9 22 9 28 0'],['peut-etre','Peut-être','M24 44h24'],['non','Non','M22 48c6-9 22-9 28 0']].map(([v,l,b]) => `<button type="button" aria-pressed="false" data-avis="${v}"><svg viewBox="0 0 72 72" aria-hidden="true"><circle cx="36" cy="36" r="30" fill="#fff" ${TRAIT}/><circle cx="26" cy="29" r="4" fill="#1a1a1a"/><circle cx="46" cy="29" r="4" fill="#1a1a1a"/><path d="${b}" fill="none" ${TRAIT}/></svg>${l}</button>`).join('')}</div>`; }
      if (type === 'elan' || type === 'piege') body = `<p class="hc-quote">${esc(card.quote)}</p><p class="hc-q">${esc(card.consigne)}</p>`;
      hcStage.innerHTML = `<div class="hc-tilt"><article class="hc hc-${type}${sansChrono ? ' sans-chrono' : ''}" style="--bc:${bc};--te:${ts.edge};--tt:${ts.txt}">
        <div class="hc-in">
          <header class="hc-head"><h3 class="hc-type">${meta.name}</h3><div class="hc-meta">${LOOK[type].mission}</div><svg class="hc-dessin" viewBox="-4 0 128 120" aria-hidden="true">${LOOK[type].dessin}</svg></header>
          <div class="hc-body">${body}<div class="hc-verdict" aria-live="polite"></div></div>
          <footer class="hc-foot"><div class="hc-actions"></div></footer>
        </div>
        <div class="hc-foil"></div><div class="hc-shine"></div>${crackSVG()}
        <div class="hc-timer"><svg viewBox="0 0 44 44"><circle cx="22" cy="22" r="19" class="tb"></circle><circle cx="22" cy="22" r="19" class="tf" pathLength="1"></circle></svg><b>60</b></div>
      </article></div>`;
      layer.classList.add('open'); document.body.classList.add('card-open'); requestAnimationFrame(() => hcStage.classList.add('show'));
      setTimeout(() => { scene.remove(mesh); holoMats.length = 0; }, 180);
      const hc = hcStage.querySelector('.hc'), tilt = hcStage.querySelector('.hc-tilt'), verdict = hc.querySelector('.hc-verdict'), actions = hc.querySelector('.hc-actions');
      // reflet irisé qui suit l'angle (souris / doigt ; balancement doux sinon)
      let mx = .5, my = .5, hover = false, raf;
      const onMove = e => { const r = hc.getBoundingClientRect(); mx = (e.clientX - r.left)/r.width; my = (e.clientY - r.top)/r.height; hover = true; };
      layer.addEventListener('pointermove', onMove);
      const anim = now => { const k = 0, ax = hover ? mx : .5 + Math.sin(now/1300)*.25, ay = hover ? my : .5 + Math.cos(now/1700)*.2;
        tilt.style.transform = `rotateY(${(ax-.5)*14*k}deg) rotateX(${-(ay-.5)*10*k}deg)`; hc.style.setProperty('--mx', ax.toFixed(3)); hc.style.setProperty('--my', ay.toFixed(3)); raf = requestAnimationFrame(anim); };
      raf = requestAnimationFrame(anim);
      // sablier circulaire
      const ring = hc.querySelector('.hc-timer .tf'), num = hc.querySelector('.hc-timer b'); let left = 60, timer = sansChrono ? 0 : setInterval(() => { left--; num.textContent = left; ring.style.strokeDashoffset = String(1 - left/60); if (left <= 10) hc.querySelector('.hc-timer').classList.add('low'); if (left <= 0){ clearInterval(timer); onTimeout(); } }, 1000);
      let answered = false, result = { card, good:false, seeds:0, xp:0, move:0, note:'', avis:null, choix:null, partage:false };
      hc.querySelectorAll('[data-avis]').forEach(b => b.onclick = () => { result.avis = b.dataset.avis; hc.querySelectorAll('[data-avis]').forEach(x => x.setAttribute('aria-pressed', String(x === b))); if (solo) apresAvis(); });
      const btn = (label, primary, fn) => { const b = document.createElement('button'); b.className = 'hc-btn' + (primary ? ' primary' : ''); b.textContent = label; b.onclick = fn; actions.appendChild(b); return b; };
      const noteField = focus => { const ta = document.createElement('textarea'); ta.className = 'hc-note'; ta.placeholder = 'Ta réponse, si tu veux : elle ira dans ton bilan'; ta.setAttribute('aria-label', 'Ta réponse'); ta.maxLength = 280; verdict.after(ta); if (focus) ta.focus(); ta.oninput = () => result.note = ta.value.trim();
        if (partage){ const l = document.createElement('label'); l.className = 'hc-partage'; l.innerHTML = '<input type="checkbox"> Montrer cette réponse à mes parents'; ta.after(l); l.firstChild.onchange = e => result.partage = e.target.checked; } };
      // seul, un métier qui ne parle pas ne demande rien de plus ; sinon la question de la personne arrive, et y répondre reste libre
      let suivant = null;
      const apresAvis = () => { const non = result.avis === 'non'; hc.querySelectorAll('.hc-suite,.hc-partage').forEach(x => x.hidden = non);
        if (!non && !hc.querySelector('.hc-suite')){ const q = document.createElement('p'); q.className = 'hc-q hc-suite'; q.textContent = card.question[0].toUpperCase() + card.question.slice(1); verdict.before(q); noteField(false); hc.querySelector('.hc-note').classList.add('hc-suite'); reveal(); }
        const ta = hc.querySelector('.hc-note'); result.note = non || !ta ? '' : ta.value.trim(); result.partage = !non && !!hc.querySelector('.hc-partage input')?.checked; if (suivant) suivant.textContent = 'Continuer'; };
      const noteBtn = () => { if (solo && type === 'rencontre') return; const b = btn(solo ? 'Écrire' : 'Noter ma réponse', false, () => { b.remove(); noteField(true); }); };
      const moveLabel = () => card.move === 'saut' ? 'Bondir au prochain Élan' : (typeof card.move === 'number' && card.move > 0) ? `Avancer de ${card.move} case${card.move>1?'s':''}` : (typeof card.move === 'number' && card.move < 0) ? `Reculer de ${-card.move} case${card.move<-1?'s':''}` : null;
      const close = () => { clearInterval(timer); cancelAnimationFrame(raf); layer.removeEventListener('pointermove', onMove); hcStage.classList.remove('show'); hcStage.classList.add('leave');
        document.body.classList.remove('card-open'); setTimeout(() => { layer.classList.remove('open'); hcStage.classList.remove('leave'); hcStage.innerHTML = ''; resolve(result); }, reduced.on ? 150 : 480); };
      const float = (html, cls='') => { const f = document.createElement('div'); f.className = 'hc-float ' + cls; f.innerHTML = html; hc.appendChild(f); setTimeout(() => f.remove(), 1800); };
      const confetti = () => { if (reduced.on) return; const cols = ['#F38F30','#FFF5A9','#DFEABB','#B5DEF8','#8081BD','#007052']; for (let k=0;k<36;k++){ const s = document.createElement('i'); s.className = 'hc-conf'; const a = Math.random()*Math.PI*2, d = 120 + Math.random()*220;
        s.style.cssText = `--dx:${Math.cos(a)*d}px;--dy:${Math.sin(a)*d - 60}px;--r:${Math.random()*720-360}deg;background:${cols[k%6]};animation-delay:${Math.random()*.08}s`; hcStage.appendChild(s); setTimeout(() => s.remove(), 1400); } };
      const reveal = () => { const b = hc.querySelector('.hc-body'); requestAnimationFrame(() => b.scrollTo({ top:b.scrollHeight, behavior:'smooth' })); };
      function good(){ result.good = true; result.seeds = 2; result.xp = XP.quizGood; hc.classList.add('win'); confetti(); fx.burst(pawnPos.clone().add(new THREE.Vector3(0,1,0)), '#FFD58A', 44);
        if (!solo) float('+2 graines · +' + XP.quizGood + ' XP'); verdict.innerHTML = `<b class="ok">Bien vu !</b><p>${esc(card.correction)}</p>`; verdict.classList.add('show'); reveal(); btn('Continuer', true, close).focus(); }
      function hint(timeout){ result.good = false; result.xp = XP.quizHint; hc.classList.add('crack');
        setTimeout(() => { hc.classList.add('hint'); verdict.innerHTML = `<b class="hint">${timeout ? 'Temps écoulé.' : 'Pas tout à fait.'} Voici un indice</b><p>${esc(card.correction)}</p>`; verdict.classList.add('show'); reveal(); if (!solo) float('+' + XP.quizHint + ' XP · indice', 'soft'); btn('Continuer', true, close).focus(); }, reduced.on ? 100 : 950); }
      function onTimeout(){ if (type === 'quiz' && !answered){ answered = true; mark(-1); hint(true); } }
      function mark(pick){ hc.querySelectorAll('.hc-opt').forEach(o => { o.disabled = true; const ok = card.qcm ? +o.dataset.i === card.answerIdx : o.dataset.v === card.answer; o.classList.add(ok ? 'good' : (o === pick ? 'bad' : 'dim')); }); }
      if (type === 'quiz') hc.querySelectorAll('.hc-opt').forEach(o => o.onclick = () => { if (answered) return; answered = true; clearInterval(timer); result.choix = card.qcm ? o.dataset.i : o.dataset.v;
        const ok = card.qcm ? +o.dataset.i === card.answerIdx : o.dataset.v === card.answer; mark(o); ok ? good() : hint(false); });
      else {
        const L = moveLabel();
        if (type === 'rencontre'){ result.seeds = 1; result.xp = XP.rencontre; }
        if (type === 'elan'){ result.seeds = 1; result.xp = XP.elan; result.move = card.move; }
        if (type === 'piege'){ result.xp = XP.piege; result.move = card.move; }
        noteBtn();
        suivant = btn(L || (type === 'rencontre' && solo ? 'Passer' : solo ? 'Continuer' : "J'ai répondu"), true, () => { if (solo){ /* seul, ni graines ni points : la carte se referme */ } else if (result.seeds) float(`+${result.seeds} graine${result.seeds>1?'s':''} · +${result.xp} XP`); else float(`+${result.xp} XP · courage`, 'soft'); if (type !== 'piege') confetti(); setTimeout(close, reduced.on ? 200 : 650); });
      }
    });
  }
  return { open, update, draw };
}

export { XP, createCards };

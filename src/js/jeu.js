import * as THREE from 'three';
import { CARDS_DATA } from '../data/cartes.js';
// L'Arbre-Monde — étape 2 : mise en place des joueurs, tour de jeu, dé, déplacement cinématique
import { TILES, TS, TY, TA, tileR, BIOMES } from './monde-scene.js';
import { groundH } from './monde-paysage.js';
import { AVATARS, COLORS, ACCESSORIES, PETS, createPawn, createFX } from './pions.js';
import { createDice } from './de.js';
import { createCards } from './cartes.js';
import { createCinema, SECTORS } from './cinematiques.js';
import { createSpecials } from './cases-speciales.js';
import { createProgression } from './progression.js';

const LAST = TILES.length - 1, ZONES = {1:'Les Racines', 2:'Le Tronc', 3:'La Cime'};
const zoneOf = i => i < 16 ? 1 : i < 32 ? 2 : 3;
const $ = s => document.querySelector(s);
const esc = s => String(s).replace(/[&<>"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));

function start(){
  const A = window.ArbreMonde, { scene, camera, controls, W } = A, reduced = A.reduced;
  const fx = createFX(scene), dice = createDice(scene, fx), cards = createCards({ scene, camera, fx, stage:document.getElementById('stage'), reduced });
  const cine = createCinema({ renderer:A.renderer, stage:document.getElementById('stage'), reduced, setRender:A.setRender });
  const sp = createSpecials({ A, W, fx, stage:document.getElementById('stage'), reduced });
  const prog = createProgression({ stage:document.getElementById('stage'), onLevel:p => { fx.burst(p.pawn.group.position.clone().add(new THREE.Vector3(0,1,0)), '#FFD58A', 40); p.pawn.emote('joie', 1.4); } });
  const G = { phase:'intro', players:[], cur:0, edit:0 };
  const v3 = (x,y,z) => new THREE.Vector3(x,y,z);
  const PAWN_S = .74;

  // ---------- positions ----------
  const lockerPos = (k, n) => { const a = (k - (n-1)/2)*.11, r = 13.6, x = Math.cos(a)*r, z = Math.sin(a)*r; return v3(x, groundH(x,z) + .02, z); };
  function slotPos(i, k, n){ const t = W.tiles[i], big = (t.type==='depart'||t.type==='arrivee') ? 1.3 : 1;
    if (n <= 1) return t.group.localToWorld(v3(0,.22,0));
    const a = k/n*Math.PI*2 + .4, r = (n > 3 ? .62 : .5)*big; return t.group.localToWorld(v3(Math.cos(a)*r, .22, Math.sin(a)*r)); }
  const occupants = i => G.players.filter(p => p.pos === i && p.onBoard);
  function reslot(i, except){ const occ = occupants(i); occ.forEach((p,k) => { if (p !== except) p.pawn.place(slotPos(i, k, occ.length)); }); }
  const outward = i => v3(Math.cos(TA(i)), 0, Math.sin(TA(i)));
  const tangent = i => v3(-Math.sin(TA(i)), 0, Math.cos(TA(i)));

  // ---------- caméra ----------
  let camMode = null; const camGoal = { pos:new THREE.Vector3(), tgt:new THREE.Vector3(), k:2 };
  const drive = (pos, tgt, k=2) => { A.cancelCam(); camMode = 'drive'; camGoal.pos.copy(pos); camGoal.tgt.copy(tgt); camGoal.k = k; controls.enabled = false; };
  const release = () => { camMode = null; controls.enabled = true; };
  function viewLocker(){ const c = lockerPos(G.edit, G.players.length); A.flyTo(v3(Math.cos(.04)*19.5, c.y + 2.2, Math.sin(.04)*19.5), v3(c.x, c.y + .8, c.z), 1.4); }
  function viewPawn(p, dur=1.6){ const i = p.pos, a = TA(i) + .32, r = tileR(i) + 11, pp = p.pawn.group.position; A.flyTo(v3(Math.cos(a)*r, pp.y + 5.5, Math.sin(a)*r), pp.clone().add(v3(0,.6,0)), dur); }

  // ---------- joueurs ----------
  const defaults = k => ({ name:'Joueur ' + (k+1), avatar:AVATARS[k % 6].id, colorId:['pumpkin','viridian','ucla','indigo','peach','uranian'][k % 6], accessory:ACCESSORIES[(k*2) % 6].id, pet:PETS[(k+1) % 5].id, seed:k*1.7 });
  function addPlayer(){ if (G.players.length >= 6) return; const k = G.players.length, o = defaults(k);
    const pawn = createPawn(scene, fx, o); pawn.group.scale.setScalar(PAWN_S); if (pawn.pet) pawn.pet.scale.setScalar(PAWN_S);
    G.players.push(prog.init({ ...o, pos:0, finished:false, onBoard:false, seeds:0, xp:0, notes:[], pawn })); layoutLocker(); G.edit = k; if (G.phase === 'setup'){ renderSetup(); viewLocker(); } }
  function removePlayer(k){ if (G.players.length <= 2) return; const p = G.players.splice(k,1)[0]; scene.remove(p.pawn.group); if (p.pawn.pet) scene.remove(p.pawn.pet);
    G.edit = Math.min(G.edit, G.players.length-1); layoutLocker(); renderSetup(); viewLocker(); }
  const layoutLocker = () => G.players.forEach((p,k) => p.pawn.place(lockerPos(k, G.players.length)));
  const updatePawn = p => { p.pawn.set({ name:p.name, avatar:p.avatar, colorId:p.colorId, accessory:p.accessory, pet:p.pet }); if (p.pawn.pet){ p.pawn.pet.scale.setScalar(PAWN_S); p.pawn.pet.position.copy(p.pawn.group.position); } };

  // ---------- écran de mise en place ----------
  const setup = $('#setup');
  function renderSetup(){
    const p = G.players[G.edit], col = id => (COLORS.find(c => c.id === id) || COLORS[0]).hex;
    G.players.forEach((q,k) => q.pawn.setActive(k === G.edit));
    setup.innerHTML = `<div class="su-body"><div class="su-head"><span class="su-kicker">Étape 1 · Les joueurs</span><h2>Qui entre dans l'Arbre ?</h2></div>
      <div class="su-tabs">${G.players.map((q,k) => `<button class="su-tab${k===G.edit?' on':''}" data-k="${k}" style="--pc:${col(q.colorId)}"><i></i>${esc(q.name)}</button>`).join('')}
        ${G.players.length < 6 ? '<button class="su-tab su-add" id="su-add">+ Ajouter</button>' : ''}</div>
      <label class="su-lbl">Prénom<input id="su-name" maxlength="16" value="${esc(p.name)}"></label>
      <div class="su-lbl">Avatar<div class="su-grid">${AVATARS.map(a => `<button class="su-opt${a.id===p.avatar?' on':''}" data-f="avatar" data-v="${a.id}">${a.name}</button>`).join('')}</div></div>
      <div class="su-lbl">Couleur<div class="su-colors">${COLORS.map(c => `<button class="su-col${c.id===p.colorId?' on':''}" data-f="colorId" data-v="${c.id}" style="background:${c.hex}" aria-label="${c.name}"></button>`).join('')}</div></div>
      <div class="su-lbl">Accessoire<div class="su-grid">${ACCESSORIES.map(a => `<button class="su-opt${a.id===p.accessory?' on':''}" data-f="accessory" data-v="${a.id}">${a.name}</button>`).join('')}</div></div>
      <div class="su-lbl">Familier<div class="su-grid su-grid5">${PETS.map(a => `<button class="su-opt${a.id===p.pet?' on':''}" data-f="pet" data-v="${a.id}">${a.name}</button>`).join('')}</div></div>
      </div><div class="su-foot">${G.players.length > 2 ? `<button class="su-del" id="su-del">Retirer ${esc(p.name)}</button>` : '<span></span>'}<button class="su-go" id="su-go">Entrer dans l'Arbre ▶</button></div>`;
    setup.querySelectorAll('.su-tab[data-k]').forEach(b => b.onclick = () => { G.edit = +b.dataset.k; renderSetup(); viewLocker(); });
    const add = $('#su-add'); if (add) add.onclick = addPlayer;
    const del = $('#su-del'); if (del) del.onclick = () => removePlayer(G.edit);
    $('#su-name').oninput = e => { p.name = e.target.value.trim() || ('Joueur ' + (G.edit+1)); updatePawn(p); p.pawn.setActive(true); setup.querySelector('.su-tab.on').lastChild.textContent = p.name; };
    setup.querySelectorAll('[data-f]').forEach(b => b.onclick = () => { p[b.dataset.f] = b.dataset.v; updatePawn(p); renderSetup(); fx.burst(p.pawn.group.position.clone().add(v3(0,.8,0)), col(p.colorId), 14); });
    $('#su-go').onclick = startGame;
  }

  // ---------- partie ----------
  const hud = $('#game-hud'), turnBox = $('#turn'), toastEl = $('#toast'), big = $('#bigroll');
  let toastT = 0;
  function toast(html, ms=2600){ toastEl.innerHTML = html; toastEl.classList.add('show'); clearTimeout(toastT); toastT = setTimeout(() => toastEl.classList.remove('show'), ms); }
  function renderChips(){ $('#chips').innerHTML = G.players.map((p,k) => `<div class="chip${k===G.cur?' on':''}${p.finished?' done':''}" style="--pc:${(COLORS.find(c=>c.id===p.colorId)||COLORS[0]).hex}"><i></i><b>${esc(p.name)}</b><small>${p.finished ? 'arrivé·e' : 'case ' + (p.pos+1)} · ${p.seeds} graine${p.seeds>1?'s':''}</small></div>`).join(''); }
  const sleep = ms => new Promise(r => setTimeout(r, reduced.on ? ms*.4 : ms));
  async function startGame(){
    setup.classList.remove('show'); document.body.classList.remove('setup-on'); document.body.classList.add('in-game'); G.phase = 'entering';
    G.players.forEach(p => p.pawn.setActive(false));
    // saut en parachute : les pions disparaissent de la clairière et tombent du ciel sur le Départ
    const t0 = W.tiles[0].pos, n = G.players.length;
    G.players.forEach(p => { fx.puff(p.pawn.group.position.clone(), 8); p.pawn.group.visible = false; if (p.pawn.pet) p.pawn.pet.visible = false; });
    drive(v3(Math.cos(.42)*17, t0.y + 2.5, Math.sin(.42)*17), t0.clone().add(v3(0,11,0)), 1.6); G.entryTgt = t0.clone().add(v3(0,.8,0));
    await sleep(500);
    await Promise.all(G.players.map((p,k) => new Promise(res => setTimeout(async () => { p.onBoard = true; p.pos = 0;
      await p.pawn.parachute(slotPos(0, k, n), 3.2, reduced.on); if (p.pawn.pet){ p.pawn.pet.visible = true; p.pawn.pet.position.copy(p.pawn.group.position); fx.puff(p.pawn.pet.position, 4); } res(); }, reduced.on ? k*150 : k*450))));
    await sleep(600);
    hud.classList.add('show'); renderChips(); G.cur = 0; prog.render(G.players[0]); prog.show(true); await sleep(300); beginTurn();
  }
  function beginTurn(){
    const p = G.players[G.cur]; G.phase = 'turn'; release(); toastEl.classList.remove('show');
    G.players.forEach((q,k) => q.pawn.setActive(k === G.cur)); renderChips();
    $('#turn-dot').style.background = p.pawn.color; $('#turn-name').textContent = p.name; $('#turn-hint').textContent = `Case ${p.pos+1} · ${BIOMES[Math.floor(p.pos/8)].name}`;
    turnBox.classList.add('show'); $('#btn-roll').disabled = false; viewPawn(p); prog.render(p); prog.setSpendable(true);
  }
  async function roll(power = 1, angle = 0){
    if (G.phase !== 'turn' || prog.isOpen) return; G.phase = 'rolling'; prog.setSpendable(false); $('#btn-roll').disabled = true; turnBox.classList.remove('show');
    const p = G.players[G.cur], i = p.pos, value = prog.reroll(p, 1 + Math.floor(Math.random()*6));
    const center = W.tiles[i].pos.clone().addScaledVector(outward(i), 4.6).add(v3(0,.4,0)), side = tangent(i);
    p.pawn.lockFace = true; p.pawn.face(center);
    drive(center.clone().addScaledVector(outward(i), 7.5).addScaledVector(side, -2).add(v3(0,4.2,0)), center, 3);
    dice.onResult = v => { p.pawn.emote(v === 6 ? 'joie' : v === 1 ? 'surprise' : null, 1.5); big.textContent = v; big.classList.remove('show'); void big.offsetWidth; big.classList.add('show'); };
    const v = await dice.roll(value, center, { side, power, angle, reduced:reduced.on });
    big.classList.remove('show'); p.pawn.lockFace = false;
    await move(p, v);
  }
  async function move(p, steps, fromCard=false){
    G.phase = 'moving'; const from = p.pos, dest = Math.max(0, Math.min(LAST, p.pos + steps)), dir = dest >= from ? 1 : -1;
    for (let s = from + dir; dir > 0 ? s <= dest : s >= dest; s += dir){
      const prev = p.pos; p.pos = s; const occ = occupants(s), k = occ.indexOf(p);
      const a = TA(s) + .55, r = tileR(s) + 10.5; drive(v3(Math.cos(a)*r, TY(s) + 5, Math.sin(a)*r), W.tiles[s].pos.clone().add(v3(0,.6,0)), reduced.on ? 8 : 2.6);
      await p.pawn.hop(slotPos(s, k, occ.length), .42, reduced.on); reslot(prev); reslot(s);
      renderChips();
    }
    // plongée sur la case d'arrivée
    const a = TA(dest) + .16, r = tileR(dest) + 4.8, t = W.tiles[dest]; release(); A.flyTo(v3(Math.cos(a)*r, t.pos.y + 6.2, Math.sin(a)*r), t.pos.clone(), 1.3);
    fx.burst(t.pos.clone().add(v3(0,.4,0)), TS[t.type].edge, 20);
    await sleep(900); return land(p, fromCard);
  }
  const nextElan = i => { for (let k=i+1;k<=LAST;k++) if (TILES[k] === 'elan') return k; return LAST; };
  async function land(p, fromCard=false){
    G.phase = 'landed'; const t = TILES[p.pos];
    if (t === 'arrivee'){ p.finished = true; const rank = G.players.filter(q => q.finished).length, occ = occupants(p.pos); release(); G.phase = 'finale';
      await sp.arrivee(p, rank, slotPos(p.pos, occ.indexOf(p), occ.length)); reslot(p.pos); prog.badge(p, 'cime'); if (rank === 1) prog.badge(p, 'premier'); }
    else if (t === 'passerelle'){ const z = zoneOf(p.pos + 1); release(); await sp.passerelle(p, z, ZONES[z]); prog.badge(p, z === 2 ? 'racines' : 'tronc'); await sleep(400); }
    else if (!fromCard && ['quiz','rencontre','elan','piege'].includes(t)){
      p.pawn.emote(t === 'piege' ? 'surprise' : 'joie', 1.2); controls.enabled = false; G.phase = 'card'; await sleep(250);
      const r = await cards.open({ type:t, player:p, pos:p.pos, biome:Math.floor(p.pos/8), pawnPos:p.pawn.group.position.clone(), before: t === 'rencontre' ? card => cine.maybe(card, p) : null });
      prog.card(p, t, r); if (r.note) p.notes.push({ pos:p.pos, type:t, note:r.note });
      p.pawn.emote(r.good || t === 'elan' || t === 'rencontre' ? 'joie' : t === 'quiz' ? 'surprise' : null, 1.6); renderChips(); controls.enabled = true;
      if (r.move){ const target = r.move === 'saut' ? nextElan(p.pos) : Math.max(0, Math.min(LAST, p.pos + r.move)); await sleep(350); if (target !== p.pos){ await move(p, target - p.pos, true); return; } }
      await sleep(500);
    }
    else await sleep(900);
    renderChips();
    const left = G.players.filter(q => !q.finished); if (!left.length){ toast('Tout le monde est arrivé au sommet ! <small>Écran de fin : étape 8</small>', 5000); G.phase = 'over'; release(); return; }
    do { G.cur = (G.cur + 1) % G.players.length; } while (G.players[G.cur].finished);
    beginTurn();
  }
  $('#btn-roll').onclick = () => roll();
  A.__debug = { G, move, sp, prog };
  addEventListener('keydown', e => { if (e.target.closest && e.target.closest('input,textarea,select')) return; if (e.code === 'Space' && G.phase === 'turn' && !prog.isOpen){ e.preventDefault(); roll(); }
    if (e.code === 'KeyT' && G.players[G.cur] && document.body.classList.contains('in-game') && !document.body.classList.contains('card-open')){ if (prog.isOpen) prog.close(); else prog.open(G.players[G.cur], G.phase === 'turn'); } });

  // ---------- boucle ----------
  A.onFrame((t, dt) => {
    G.players.forEach(p => p.pawn.update(t, dt, camera)); fx.update(dt); dice.update(dt); cards.update(dt);
    if (camMode === 'drive'){
      if (G.phase === 'rolling' && dice.playing){ const dp = dice.mesh.position;
        if (dice.phase === 'slow' || dice.phase === 'result'){ const i = G.players[G.cur].pos; camGoal.pos.copy(dp).addScaledVector(outward(i), 3.2).add(v3(0,2.3,0)); camGoal.tgt.copy(dp); camGoal.k = 2.2; }
        else camGoal.tgt.lerp(dp, Math.min(1, dt*2)); }
      if (G.phase === 'entering' && G.entryTgt){ camGoal.tgt.lerp(G.entryTgt, Math.min(1, dt*.55)); }
      if (G.phase === 'moving'){ const pp = G.players[G.cur].pawn.group.position; camGoal.tgt.lerp(pp.clone().add(v3(0,.6,0)), Math.min(1, dt*3)); }
      const k = Math.min(1, dt*camGoal.k); camera.position.lerp(camGoal.pos, k); controls.target.lerp(camGoal.tgt, k); camera.lookAt(controls.target);
    }
  });

  // ---------- aperçu des cinématiques (validation du style) ----------
  { const bar = $('#controls'), b = document.createElement('button'); b.id = 'btn-cine'; b.textContent = 'Cinématiques'; bar.insertBefore(b, bar.children[1]);
    const pop = document.createElement('div'); pop.id = 'cine-pop'; pop.className = 'card';
    pop.innerHTML = '<small>Aperçu · Rencontre</small>' + Object.entries(SECTORS).map(([k, s]) => { const c = CARDS_DATA.rencontre.find(x => x.num === s.sample); return `<button data-k="${k}"><i style="background:${s.color}"></i><b>${s.label}</b><span>${esc(c.identity)} · ${esc(c.job.split('.')[0])}</span></button>`; }).join('');
    document.getElementById('stage').appendChild(pop);
    b.onclick = e => { e.stopPropagation(); pop.classList.toggle('show'); };
    addEventListener('pointerdown', e => { if (!pop.contains(e.target) && e.target !== b) pop.classList.remove('show'); });
    pop.querySelectorAll('button').forEach(x => x.onclick = async () => { pop.classList.remove('show'); if (cine.playing) return; const s = SECTORS[x.dataset.k], card = CARDS_DATA.rencontre.find(c => c.num === s.sample);
      const pl = G.players[G.phase === 'setup' ? G.edit : G.cur] || G.players[0]; const was = controls.enabled; controls.enabled = false; await cine.play(x.dataset.k, card, pl); controls.enabled = was; }); }

  // ---------- lancement ----------
  addPlayer(); addPlayer(); G.edit = 0;
  const waitIntro = () => { if (A.isFlying()) return setTimeout(waitIntro, 200); G.phase = 'setup'; renderSetup(); setup.classList.add('show'); document.body.classList.add('setup-on'); viewLocker(); };
  waitIntro();
}
if (window.ArbreMonde) start(); else addEventListener('arbremonde:ready', start, { once:true });

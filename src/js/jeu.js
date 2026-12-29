import * as THREE from 'three';
import { CARDS_DATA } from '../data/cartes.js';
import { UNIVERS, ETAGES } from '../data/etages.js';
import { borner, etageDe, estPorte } from './regles.js';
import { creerPorte } from './porte.js';
import { creerPortesMonde } from './portes-monde.js';
import { montrerBut } from './but.js';
import { creerRuban } from './ruban.js';
import { creerEcranBilan } from './ecran-bilan.js';
import { adresseApi, creerSauvegarde, restaurer, lireArbre } from './sauvegarde.js';
import { ACCUEIL, MISSIONS_JOUEES } from '../data/application.js';
// L'Arbre-Monde — étape 2 : mise en place des joueurs, tour de jeu, dé, déplacement cinématique
import { TILES, TS, TY, TA, tileR, BIOMES } from './monde-scene.js';
import { groundH } from './monde-paysage.js';
import { AVATARS, estFeminin, animalDe, avatarDe, COLORS, ACCESSORIES, PETS, createPawn, createFX } from './pions.js';
import { createDice } from './de.js';
import { createCards } from './cartes.js';
import { createCinema, SECTORS, sectorOf } from './cinematiques.js';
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
  const stageEl = document.getElementById('stage'), // dans l'application, le compte dit si le jeune est suivi par Arbre de Vie ; sans réponse de sa part, pas d'invitation
    inviter = () => !base || !!partie?.invitation, porte = creerPorte({ stage:stageEl, reduced, inviter }), ecranBilan = creerEcranBilan({ stage:stageEl, reduced, inviter });
  // dans l'application Educ'Orizon : la partie en solo est reprise et enregistrée ; ailleurs, compte vaut null
  const base = adresseApi(location, window.JEU_API); let compte = null, partie = null, avis = '';
  const enregistre = () => G.solo && compte;
  const etatCompte = e => toast(e === 'enregistre' ? 'Ta partie est de nouveau enregistrée.' : e === 'attente' ? 'Connexion perdue. Ta partie sera enregistrée à son retour.' : 'Tu n’es plus connecté à ton compte. La suite n’est pas enregistrée.', 5000);
  const portesMonde = creerPortesMonde({ scene, W, TA, tileR, reduced }), ruban = creerRuban({ hud:document.getElementById('game-hud'), aller:A.goBiome });
  const G = { phase:'intro', players:[], cur:0, edit:0, solo:true, onglet:'avatar' };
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
  function viewLocker(){ const c = lockerPos(G.edit, G.players.length);
    camera.aspect < 1 ? A.decaler(0, setup.offsetHeight/innerHeight*.45) : A.decaler(.2, 0);
    A.flyTo(v3(Math.cos(.04)*18.3, c.y + 1.9, Math.sin(.04)*18.3), v3(c.x, c.y + .75, c.z), 1.4); }
  function viewPawn(p, dur=1.6){ const i = p.pos, a = TA(i) + .32, r = tileR(i) + 11, pp = p.pawn.group.position; A.flyTo(v3(Math.cos(a)*r, pp.y + 5.5, Math.sin(a)*r), pp.clone().add(v3(0,.6,0)), dur); }

  // ---------- joueurs ----------
  const nomDefaut = k => G.solo ? 'Toi' : 'Joueur ' + (k+1);
  const defaults = k => ({ name:nomDefaut(k), avatar:avatarDe(AVATARS[k % 6].id, k % 2), colorId:['pumpkin','viridian','ucla','indigo','peach','uranian'][k % 6], accessory:['echarpe','casque','aucun','fleurs','lunettes','sac'][k % 6], pet:PETS[(k+4) % 5].id, seed:k*1.7 });
  function addPlayer(){ if (G.players.length >= 6) return; const k = G.players.length, o = defaults(k);
    const pawn = createPawn(scene, fx, o); pawn.group.scale.setScalar(PAWN_S); if (pawn.pet) pawn.pet.scale.setScalar(PAWN_S);
    G.players.push(prog.init({ ...o, pos:0, finished:false, onBoard:false, seeds:0, xp:0, notes:[], journal:[], reponses:{}, portes:new Set(), nomme:false, solo:G.solo, pawn })); layoutLocker(); G.edit = k; if (G.phase === 'setup'){ renderSetup(); viewLocker(); } }
  const retirer = k => { const p = G.players.splice(k,1)[0]; scene.remove(p.pawn.group); if (p.pawn.pet) scene.remove(p.pawn.pet); };
  function setMode(solo){ if (G.solo === solo) return; G.solo = solo;
    if (solo){ while (G.players.length > 1) retirer(1); G.edit = 0; layoutLocker(); }
    else addPlayer();
    G.players.forEach((p,k) => { p.solo = solo; if (!p.nomme){ p.name = nomDefaut(k); updatePawn(p); } }); G.edit = 0; }
  function removePlayer(k){ if (G.players.length <= 2) return; retirer(k);
    G.edit = Math.min(G.edit, G.players.length-1); layoutLocker(); renderSetup(); viewLocker(); }
  const layoutLocker = () => G.players.forEach((p,k) => p.pawn.place(lockerPos(k, G.players.length)));
  const updatePawn = p => { p.pawn.set({ name:p.name, avatar:p.avatar, colorId:p.colorId, accessory:p.accessory, pet:p.pet }); if (p.pawn.pet){ p.pawn.pet.scale.setScalar(PAWN_S); p.pawn.pet.position.copy(p.pawn.group.position); } };

  // ---------- ouverture : l'arbre entier, et le choix de jouer seul ou à plusieurs ----------
  const setup = $('#setup');
  function ouverture(){
    const reprise = partie?.etat, fini = reprise && reprise.pos === LAST && partie.portes.has(5), p = G.players[0];
    G.phase = 'ouverture'; setup.classList.add('ouvre'); document.body.classList.add('ouverture');
    setup.innerHTML = `<div class="ou-corps"><h1>L’arbre des possibles</h1>
      <p>${fini ? 'Tu as atteint le sommet. Ton bilan t’attend.' : reprise ? `Te revoilà ! Ton pion t’attend case ${reprise.pos + 1}, étage ${etageDe(reprise.pos) + 1} sur 6 : ${ETAGES[etageDe(reprise.pos)].nom}.` : `Grimpe, ouvre six portes, et repars avec ton arbre.${avis}`}</p></div>
      <div class="ou-choix"><button type="button" class="ou-seul" data-solo="1">${fini ? 'Voir mon bilan' : reprise ? 'Reprendre ma partie' : 'Jouer seul'}</button><button type="button" class="ou-groupe" data-solo="">À plusieurs<small>de 2 à 6${compte ? ', sans enregistrer' : ''}</small></button></div>`;
    controls.autoRotate = !reduced.on; controls.autoRotateSpeed = .5; vueArbre();
    const suite = () => { controls.autoRotate = false; setup.classList.remove('ouvre'); document.body.classList.remove('ouverture'); };
    setup.querySelector('.ou-seul').onclick = () => { setMode(true); suite();
      if (fini){ setup.classList.remove('show'); document.body.classList.add('solo'); G.phase = 'over'; Object.assign(p, reprise, { portes:partie.portes, journal:partie.journal, notes:partie.notes }); return montrerBilan(); }
      if (reprise) return startGame();
      G.phase = 'setup'; renderSetup(); viewLocker(); };
    setup.querySelector('.ou-groupe').onclick = () => { setMode(false); suite(); G.phase = 'setup'; renderSetup(); viewLocker(); };
  }
  // l'arbre du sol au fruit doré, dans la partie de l'image que le panneau ne couvre pas
  function vueArbre(){ const portrait = camera.aspect < 1, r = portrait ? 84 : 82, y = 33; portrait ? A.decaler(0, .2) : A.decaler(.2, 0); A.flyTo(v3(Math.cos(.5)*r, y + 8, Math.sin(.5)*r), v3(0, y, 0), 2); }

  // ---------- écran de mise en place ----------
  function renderSetup(){
    const p = G.players[G.edit], fem = estFeminin(p.avatar), col = id => (COLORS.find(c => c.id === id) || COLORS[0]).hex;
    G.players.forEach((q,k) => q.pawn.setActive(k === G.edit));
    setup.innerHTML = `<div class="su-body"><div class="su-head"><button type="button" class="su-retour">Retour</button><h2>${G.solo ? 'Qui es-tu ?' : 'Qui joue ?'}</h2></div>
      <div class="su-tabs"${G.solo ? ' hidden' : ''}>${G.players.map((q,k) => `<button class="su-tab${k===G.edit?' on':''}" data-k="${k}" style="--pc:${col(q.colorId)}"><i></i>${esc(q.name)}</button>`).join('')}
        ${G.players.length < 6 ? '<button class="su-tab su-add" id="su-add">+ Ajouter</button>' : ''}</div>
      <label class="su-lbl">Prénom<input id="su-name" maxlength="16" value="${p.nomme ? esc(p.name) : ''}" placeholder="${G.solo ? 'Ton prénom' : nomDefaut(G.edit)}" autocomplete="off"></label>
      <div class="su-onglets" role="group" aria-label="Personnaliser">${[['avatar','Animal'],['couleur','Couleur'],['accessoire','Accessoire'],['familier','Familier']].map(([v,l]) => `<button type="button" data-onglet="${v}" aria-pressed="${G.onglet===v}">${l}</button>`).join('')}</div>
      ${G.onglet === 'couleur' ? `<div class="su-colors">${COLORS.map(c => `<button class="su-col${c.id===p.colorId?' on':''}" aria-pressed="${c.id===p.colorId}" data-f="colorId" data-v="${c.id}" style="background:${c.hex}" aria-label="${c.name}"></button>`).join('')}</div>`
        : (([f, l]) => `${f === 'avatar' ? `<div class="su-version" role="group" aria-label="Version du personnage">${[['Masculin', false],['Féminin', true]].map(([n, v]) => `<button type="button" class="su-opt" aria-pressed="${v === fem}" data-f="avatar" data-v="${avatarDe(p.avatar, v)}">${n}</button>`).join('')}</div>` : ''}<div class="su-grid">${l.map(a => `<button class="su-opt" aria-pressed="${a.id===p[f]}" data-f="${f}" data-v="${a.id}">${a.name}</button>`).join('')}</div>`)({ avatar:['avatar', AVATARS.map(a => ({ id:avatarDe(a.id, fem), name:fem && a.nomF || a.name }))], accessoire:['accessory', ACCESSORIES], familier:['pet', PETS] }[G.onglet])}
      </div><div class="su-foot">${G.players.length > 2 ? `<button class="su-del" id="su-del">Retirer ${esc(p.name)}</button>` : '<span></span>'}<button class="su-go" id="su-go">Entrer dans l’arbre</button></div>`;
    const rangee = setup.querySelector('.su-tabs'), actif = rangee.querySelector('.on'); if (actif) rangee.scrollLeft = actif.offsetLeft - rangee.offsetLeft - 60; // le joueur en cours reste visible
    setup.querySelectorAll('.su-tab[data-k]').forEach(b => b.onclick = () => { G.edit = +b.dataset.k; renderSetup(); viewLocker(); });
    setup.querySelector('.su-retour').onclick = ouverture;
    setup.querySelectorAll('[data-onglet]').forEach(b => b.onclick = () => { G.onglet = b.dataset.onglet; renderSetup(); setup.querySelector(`[data-onglet="${G.onglet}"]`).focus(); });
    const add = $('#su-add'); if (add) add.onclick = addPlayer;
    const del = $('#su-del'); if (del) del.onclick = () => removePlayer(G.edit);
    $('#su-name').oninput = e => { const v = e.target.value.trim(); p.nomme = !!v; p.name = v || nomDefaut(G.edit); updatePawn(p); p.pawn.setActive(true); setup.querySelector('.su-tab.on').lastChild.textContent = p.name; };
    setup.querySelectorAll('[data-f]').forEach(b => b.onclick = () => { const rang = [...setup.querySelectorAll('[data-f]')].indexOf(b); p[b.dataset.f] = b.dataset.v; updatePawn(p); renderSetup(); setup.querySelectorAll('[data-f]')[rang]?.focus({ preventScroll:true }); fx.burst(p.pawn.group.position.clone().add(v3(0,.8,0)), col(p.colorId), 14); });
    $('#su-go').onclick = startGame;
  }

  // ---------- partie ----------
  const hud = $('#game-hud'), turnBox = $('#turn'), toastEl = $('#toast'), big = $('#bigroll');
  let toastT = 0;
  function toast(html, ms=2600){ toastEl.innerHTML = html; toastEl.classList.add('show'); clearTimeout(toastT); toastT = setTimeout(() => toastEl.classList.remove('show'), ms); }
  function renderChips(){ $('#chips').innerHTML = G.players.map((p,k) => `<div class="chip${k===G.cur?' on':''}${p.finished?' done':''}" style="--pc:${(COLORS.find(c=>c.id===p.colorId)||COLORS[0]).hex}"><i></i><b>${esc(p.name)}</b><small>${p.finished ? 'arrivé·e' : 'case ' + (p.pos+1)} · ${p.seeds} graine${p.seeds>1?'s':''}</small></div>`).join(''); }
  const sleep = ms => new Promise(r => setTimeout(r, reduced.on ? ms*.4 : ms));
  async function startGame(){
    if (G.solo && partie?.etat) Object.assign(G.players[0], partie.etat);
    if (G.solo && partie){ G.players[0].portes = partie.portes; G.players[0].journal = partie.journal; G.players[0].notes = partie.notes; }
    const depart = G.players[0].pos;
    if (G.solo && !partie?.etat){ setup.classList.remove('show'); await montrerBut({ stage:stageEl }); }
    setup.classList.remove('show'); document.body.classList.remove('setup-on'); document.body.classList.add('in-game'); document.body.classList.toggle('solo', G.solo); G.phase = 'entering'; controls.autoRotate = false; A.decaler(0, 0); portesMonde.montrer(G.solo); portesMonde.regler(G.players[0].portes);
    G.players.forEach(p => p.pawn.setActive(false));
    // saut en parachute : les pions disparaissent de la clairière et tombent du ciel sur le Départ
    const t0 = W.tiles[depart].pos, n = G.players.length, vue = TA(depart) - TA(0) + .42, loin = tileR(depart) - tileR(0) + 17;
    G.players.forEach(p => { fx.puff(p.pawn.group.position.clone(), 8); p.pawn.group.visible = false; if (p.pawn.pet) p.pawn.pet.visible = false; });
    drive(v3(Math.cos(vue)*loin, t0.y + 2.5, Math.sin(vue)*loin), t0.clone().add(v3(0,11,0)), 1.6); G.entryTgt = t0.clone().add(v3(0,.8,0));
    await sleep(500);
    await Promise.all(G.players.map((p,k) => new Promise(res => setTimeout(async () => { p.onBoard = true; p.pos = depart;
      await p.pawn.parachute(slotPos(depart, k, n), 3.2, reduced.on); if (p.pawn.pet){ p.pawn.pet.visible = true; p.pawn.pet.position.copy(p.pawn.group.position); fx.puff(p.pawn.pet.position, 4); } res(); }, reduced.on ? k*150 : k*450))));
    await sleep(600);
    hud.classList.add('show'); renderChips(); G.cur = 0; prog.render(G.players[0]); prog.show(!G.solo); await sleep(300);
    // partie reprise devant une porte encore fermée : on revient d'abord à la porte
    if (G.solo && estPorte(depart) && !G.players[0].portes.has(etageDe(depart))) land(G.players[0], true); else beginTurn();
  }
  function beginTurn(){
    const p = G.players[G.cur]; G.phase = 'turn'; release(); toastEl.classList.remove('show');
    G.players.forEach((q,k) => q.pawn.setActive(k === G.cur)); renderChips();
    $('#turn-dot').style.background = p.pawn.color; $('#turn-name').textContent = p.name; $('#turn-hint').textContent = `Case ${p.pos+1} · ${BIOMES[Math.floor(p.pos/8)].name}`;
    if (G.solo){ const but = borner(p.pos, LAST, p.portes), reste = but - p.pos, e = etageDe(but); $('#turn small').textContent = `Étage ${e+1} sur 6`; $('#turn-name').textContent = ETAGES[e].nom; $('#turn-hint').textContent = `Porte dans ${reste} case${reste > 1 ? 's' : ''}`;
      const c = p.pos % 8; $('#pas').innerHTML = [...Array(8)].map((_, i) => `<i class="${i === 7 ? 'porte' : ''}${e === etageDe(p.pos) && i <= c ? ' fait' : ''}${e === etageDe(p.pos) && i === c ? ' ici' : ''}"></i>`).join(''); }
    ruban.montrer(G.solo ? p.portes : null, etageDe(p.pos)); turnBox.style.setProperty('--fait', G.solo ? (p.portes.has(etageDe(p.pos)) ? 0 : (p.pos % 8 + 1)/8) : (p.pos + 1)/48);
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
  // seul, une porte fermée arrête le pion et un Piège ne fait pas changer d'étage
  const limiter = (p, i) => G.solo ? borner(p.pos, i, p.portes) : Math.max(0, Math.min(LAST, i));
  async function move(p, steps, fromCard=false){
    G.phase = 'moving'; const from = p.pos, dest = limiter(p, p.pos + steps), dir = dest >= from ? 1 : -1;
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
  // la caméra se place derrière le pion, face à la porte
  function vuePorte(p, e){
    const but = portesMonde.position(e), pion = p.pawn.group.position, d = pion.clone().sub(but).setY(0).normalize(), o = outward(p.pos);
    p.pawn.face(but); A.flyTo(but.clone().addScaledVector(d, camera.aspect < 1 ? 8.5 : 7).addScaledVector(o, 3).add(v3(0, 2.6, 0)), but.clone().add(v3(0, 1.3, 0)), 1.2);
    return sleep(1900);
  }
  async function montrerBilan(){
    if (!enregistre()) return ecranBilan.ouvrir(G.players, G.solo);
    const p = G.players[0], arbre = await lireArbre(compte);
    ecranBilan.ouvrir(G.players, true, { arbre, enregistre:() => compte.etat === 'enregistre',
      // une nouvelle montée repart du Départ ; les portes ouvertes et les réponses restent dans le compte
      async recommencer(){ Object.assign(p, prog.init(p), { pos:0, xp:0, seeds:0 }); await compte.progression(p); location.reload(); } });
  }
  const nextElan = i => { for (let k=i+1;k<=LAST;k++) if (TILES[k] === 'elan') return k; return LAST; };
  async function land(p, fromCard=false){
    G.phase = 'landed'; const t = TILES[p.pos], etage = etageDe(p.pos), devantPorte = G.solo && estPorte(p.pos) && !p.portes.has(etage);
    if (devantPorte){ G.phase = 'porte'; release(); await vuePorte(p, etage);
      if (enregistre()){ await compte.progression(p); const id = ETAGES[etage].id, ouvrir = () => compte.porte(id);
        // la mission se joue à la porte ; si elle est déjà faite, ou si le compte ne répond pas, la porte le dit
        const m = MISSIONS_JOUEES ? await compte.mission(id).catch(() => null) : null;
        if (m) await porte.ouvrir(etage, {}, m, async rep => { await compte.accomplir(id, rep); return !!(await ouvrir()).find(x => x.etape === id)?.ouverteLe; });
        else await porte.mission(etage, ouvrir); }
      else p.reponses[ETAGES[etage].id] = await porte.ouvrir(etage, p.reponses);
      p.portes.add(etage); portesMonde.ouvrir(etage); ruban.montrer(p.portes, etage, etage);
      p.pawn.emote('joie', 1.8); fx.burst(p.pawn.group.position.clone().add(v3(0,1,0)), '#FFD58A', 44); p.seeds += 2; prog.gain(p, 20); await sleep(1500); }
    if (t === 'arrivee'){ p.finished = true; const rank = G.players.filter(q => q.finished).length, occ = occupants(p.pos); release(); G.phase = 'finale';
      await sp.arrivee(p, rank, slotPos(p.pos, occ.indexOf(p), occ.length), G.solo); reslot(p.pos); prog.badge(p, 'cime'); if (rank === 1 && !G.solo) prog.badge(p, 'premier'); }
    else if (t === 'passerelle'){ const z = zoneOf(p.pos + 1); release(); await sp.passerelle(p, z, ZONES[z]); prog.badge(p, z === 2 ? 'racines' : 'tronc'); await sleep(400); }
    else if (!fromCard && !devantPorte && ['quiz','rencontre','elan','piege'].includes(t)){
      p.pawn.emote(t === 'piege' ? 'surprise' : 'joie', 1.2); controls.enabled = false; G.phase = 'card'; await sleep(250);
      const r = await cards.open({ type:t, player:p, pos:p.pos, biome:Math.floor(p.pos/8), pawnPos:p.pawn.group.position.clone(), before: t === 'rencontre' ? card => cine.maybe(card, p) : null, solo:G.solo, partage:!!enregistre() });
      const deja = p.journal.find(j => j.type === t && j.carte.num === r.card.num); p.journal = p.journal.filter(j => j !== deja); // une carte revue remplace l'ancienne réponse
      if (enregistre()) compte.reponse(t, r, r.partage);
      p.journal.push({ pos:p.pos, type:t, carte:r.card, good:r.good, note:r.note || deja?.note || '', avis:r.avis, univers:t === 'rencontre' ? UNIVERS[sectorOf(r.card.num)] || null : null });
      prog.card(p, t, r); if (r.note) p.notes.push({ pos:p.pos, type:t, note:r.note });
      p.pawn.emote(r.good || t === 'elan' || t === 'rencontre' ? 'joie' : t === 'quiz' ? 'surprise' : null, 1.6); renderChips(); controls.enabled = true;
      if (r.move){ const target = r.move === 'saut' ? limiter(p, nextElan(p.pos)) : limiter(p, p.pos + r.move); await sleep(350); if (target !== p.pos){ await move(p, target - p.pos, true); return; } }
      await sleep(500);
    }
    else await sleep(900);
    renderChips(); if (enregistre()) compte.progression(p);
    const left = G.players.filter(q => !q.finished); if (!left.length){ G.phase = 'over'; release(); montrerBilan(); return; }
    do { G.cur = (G.cur + 1) % G.players.length; } while (G.players[G.cur].finished);
    beginTurn();
  }
  $('#btn-roll').onclick = () => roll();
  A.__debug = { G, move, sp, prog, cine, SECTORS };
  addEventListener('keydown', e => { if (e.target.closest && e.target.closest('input,textarea,select')) return; if (e.code === 'Space' && G.phase === 'turn' && !prog.isOpen){ e.preventDefault(); roll(); }
    if (e.code === 'KeyT' && !G.solo && G.players[G.cur] && document.body.classList.contains('in-game') && !document.body.classList.contains('card-open')){ if (prog.isOpen) prog.close(); else prog.open(G.players[G.cur], G.phase === 'turn'); } });

  // ---------- boucle ----------
  A.onFrame((t, dt) => {
    G.players.forEach(p => p.pawn.update(t, dt, camera)); portesMonde.update(dt); fx.update(dt); dice.update(dt); cards.update(dt);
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
  addPlayer();
  async function ouvrirCompte(){
    if (!base) return;
    const s = creerSauvegarde({ base, onEtat:etatCompte });
    try {
      const [donnees, moi] = await Promise.all([s.charger(), s.lire('/orizon/moi').catch(() => null)]);
      partie = restaurer(donnees, CARDS_DATA, num => UNIVERS[sectorOf(num)] || null); compte = s; addEventListener('online', s.synchroniser);
      const p = G.players[0], connu = (l, v) => l.some(x => x.id === v), h = partie.personnage;
      if (h && connu(AVATARS, animalDe(h.avatar)) && connu(COLORS, h.colorId) && connu(ACCESSORIES, h.accessory) && connu(PETS, h.pet)) Object.assign(p, h);
      if (moi?.firstName){ p.name = moi.firstName.slice(0, 16); p.nomme = true; }
      updatePawn(p);
      const retour = document.createElement('a'); retour.id = 'btn-retour'; retour.href = ACCUEIL; retour.textContent = 'Quitter'; $('#controls').append(retour);
    } catch (e){ avis = e.statut === 401 || e.statut === 403 ? ' Tu n’es pas connecté : cette partie ne sera pas enregistrée.' : ' Ton compte ne répond pas : cette partie ne sera pas enregistrée.'; }
  }
  const compteLu = ouvrirCompte();
  const waitIntro = async () => { if (A.isFlying()) return setTimeout(waitIntro, 200); await compteLu; setup.classList.add('show'); document.body.classList.add('setup-on'); ouverture(); };
  waitIntro();
}
if (window.ArbreMonde) start(); else addEventListener('arbremonde:ready', start, { once:true });

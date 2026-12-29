// L'Arbre-Monde — étape 6 : HUD (XP, graines), badges, arbre des talents
const esc = s => String(s).replace(/[&<>"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const LEVELS = [0, 30, 70, 120, 180, 250, 330, 420];
const BRANCHES = [
  { id:'curio', name:'Curiosité', card:'Quiz', col:'#056391', nodes:[
    { n:'Œil vif', d:'+5 XP à chaque carte Quiz' },
    { n:'Mémoire', d:'+1 graine par bonne réponse' },
    { n:'Savoir partagé', d:'Même un indice rapporte 1 graine' } ] },
  { id:'lien', name:'Liens', card:'Rencontre', col:'#007052', nodes:[
    { n:'Écoute', d:'+5 XP à chaque Rencontre' },
    { n:'Réseau', d:'+1 graine par Rencontre' },
    { n:'Carnet', d:'Une idée notée rapporte +5 XP' } ] },
  { id:'elan', name:'Élan', card:'Élan', col:'#D9731A', nodes:[
    { n:'Souffle', d:'+5 XP à chaque carte Élan' },
    { n:'Foulée', d:'Les Élans font avancer d\'1 case de plus' },
    { n:'Seconde chance', d:'Un 1 au dé est relancé une fois' } ] },
  { id:'rac', name:'Racines', card:'Piège', col:'#8A3F03', nodes:[
    { n:'Ancrage', d:'+5 XP à chaque Piège' },
    { n:'Résistance', d:'Les Pièges font reculer d\'1 case de moins' },
    { n:'Humus', d:'Chaque Piège rapporte 1 graine' } ] }
];
const BADGES = [
  { id:'racines', n:'Racines explorées', d:'Franchir la première Passerelle', g:'R', col:'#8A5A2B' },
  { id:'tronc', n:'Tronc gravi', d:'Franchir la seconde Passerelle', g:'T', col:'#6B7A2E' },
  { id:'cime', n:'Cime atteinte', d:'Cueillir le fruit d\'or', g:'C', col:'#C98A12' },
  { id:'premier', n:'Premier fruit', d:'Arriver le premier au sommet', g:'1', col:'#B85F0E' },
  { id:'quiz', n:'Esprit vif', d:'3 bonnes réponses au Quiz', g:'Q', col:'#056391' },
  { id:'lien', n:'Tisseur de liens', d:'3 Rencontres', g:'L', col:'#007052' },
  { id:'elan', n:'Porté par l\'élan', d:'3 cartes Élan', g:'É', col:'#D9731A' },
  { id:'piege', n:'Résilient·e', d:'Traverser 3 Pièges', g:'P', col:'#8A3F03' },
  { id:'notes', n:'Carnet d\'idées', d:'Noter 3 idées', g:'I', col:'#4A4A4A' }
];
const STAT_BADGE = { quizGood:'quiz', rencontre:'lien', elan:'elan', piege:'piege', notes:'notes' };
const badgesDe = p => p.solo ? BADGES.filter(b => b.id !== 'premier') : BADGES; // seul, on arrive toujours premier
const levelOf = xp => LEVELS.filter(v => xp >= v).length;

const CSS = `
#prog{display:none;flex-direction:column;gap:10px;padding:12px 12px 12px;border-bottom:1px solid #e3ddcd;width:min(250px,26cqw);min-width:210px;pointer-events:auto}
#prog.show{display:flex}
#game-hud.show #prog{pointer-events:auto}
.pg-row{display:flex;align-items:center;justify-content:space-between;gap:10px}
.pg-who{display:flex;align-items:center;gap:8px;white-space:nowrap}
.pg-who i{width:14px;height:14px;border-radius:50%;box-shadow:0 0 0 2px #fff,0 0 0 3px var(--pc)}
.pg-who b{font-family:'Noto Serif KR',Georgia,serif;font-weight:900;font-size:17px}
.pg-lv{font-size:11px;font-weight:700;letter-spacing:.1em;text-transform:uppercase;background:var(--ink);color:#FFF5A9;border-radius:999px;padding:3px 9px}
.pg-xp{display:flex;flex-direction:column;gap:4px}
.pg-xp small{display:flex;justify-content:space-between;font-size:11px;font-weight:700;color:var(--graphite)}
.pg-bar{height:8px;border-radius:4px;background:#e6dfcd;overflow:hidden}
.pg-bar b{display:block;height:100%;width:0;border-radius:4px;background:linear-gradient(90deg,#DFEABB,#F38F30);transition:width .9s cubic-bezier(.3,.8,.3,1)}
.pg-seeds{display:flex;align-items:center;gap:6px;font-weight:700;font-size:17px;white-space:nowrap}
.pg-seed{width:12px;height:16px;border-radius:50% 50% 50% 50%/62% 62% 38% 38%;background:#8A5A2B;box-shadow:inset -2px -2px 0 rgba(0,0,0,.2),inset 2px 2px 0 rgba(255,255,255,.25);transform:rotate(18deg)}
.pg-seeds small{font-size:11px;font-weight:400;color:var(--graphite)}
.pg-badges{display:flex;flex-wrap:wrap;gap:4px}
.pg-md{width:18px;height:18px;border-radius:50%;display:grid;place-items:center;font-size:9px;font-weight:700;color:#fff;background:#dcd5c3;color:#b9b2a0}
.pg-md.on{background:var(--bc);color:#fff;box-shadow:0 0 0 2px #FFD58A}
#pg-tal{font:inherit;font-size:13px;font-weight:700;border:0;border-radius:10px;min-height:44px;padding:0 14px;background:#fff;color:var(--ink);cursor:pointer;display:flex;align-items:center;gap:8px;box-shadow:inset 0 0 0 2px #e3ddcd}
#pg-tal:hover{box-shadow:inset 0 0 0 2px var(--ink)}
#pg-tal em{font-style:normal;min-width:20px;height:20px;border-radius:10px;background:#F38F30;color:#fff;display:none;place-items:center;font-size:11px;padding:0 5px}
#pg-tal.pts em{display:grid}#pg-tal.pts{animation:pgPulse 1.6s ease-in-out infinite}
@keyframes pgPulse{50%{box-shadow:inset 0 0 0 2px #F38F30,0 0 0 5px rgba(243,143,48,.25)}}
#pg-feed{position:absolute;left:50%;top:calc(2.2cqw + 70px);transform:translateX(-50%);display:flex;flex-direction:column;align-items:center;gap:8px;pointer-events:none;z-index:6}
.pg-note{display:flex;align-items:center;gap:12px;padding:10px 18px 10px 10px;border-radius:14px;background:var(--ink);color:var(--cream);box-shadow:0 10px 30px rgba(0,0,0,.3);animation:pgIn .5s cubic-bezier(.2,.9,.3,1.2)}
.pg-note.out{animation:pgOut .45s ease-in forwards}
.pg-note .pg-md{width:40px;height:40px;font-size:18px;font-family:'Noto Serif KR',Georgia,serif;font-weight:900}
.pg-note span{display:flex;flex-direction:column;line-height:1.25}
.pg-note small{font-size:11px;font-weight:700;letter-spacing:.14em;text-transform:uppercase;color:#FFD58A}
.pg-note b{font-size:16px}.pg-note i{font-style:normal;font-size:12px;color:#cfc9b8}
@keyframes pgIn{from{opacity:0;transform:translateY(-14px) scale(.9)}}
@keyframes pgOut{to{opacity:0;transform:translateY(-10px)}}
#tree{position:absolute;inset:0;z-index:9;display:grid;place-items:center;background:radial-gradient(ellipse at center,rgba(8,20,28,.35),rgba(8,20,28,.75));opacity:0;pointer-events:none;transition:opacity .35s}
#tree.show{opacity:1;pointer-events:auto}
.tr-card{width:min(92cqw,1040px);max-height:90cqh;overflow:auto;padding:26px 28px 22px;display:flex;flex-direction:column;gap:18px;transform:translateY(16px) scale(.97);transition:transform .45s cubic-bezier(.2,.9,.3,1.1)}
#tree.show .tr-card{transform:none}
.tr-head{display:flex;justify-content:space-between;align-items:flex-end;gap:16px;flex-wrap:wrap}
.tr-head small{font-size:11px;font-weight:700;letter-spacing:.2em;text-transform:uppercase;color:var(--viridian)}
.tr-head h2{font-family:'Noto Serif KR',Georgia,serif;font-weight:900;font-size:clamp(22px,2.2cqw,34px);letter-spacing:-.02em;line-height:1.1}
.tr-pts{font-weight:700;font-size:14px;display:flex;align-items:center;gap:10px}
.tr-pts b{font-size:22px;min-width:36px;height:36px;border-radius:18px;background:#F38F30;color:#fff;display:grid;place-items:center}
.tr-pts.zero b{background:#d9d3c3}
.tr-cols{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:14px}
.tr-col{display:flex;flex-direction:column;gap:10px;background:#fff;border-radius:14px;padding:14px;position:relative}
.tr-col h3{font-family:'Noto Serif KR',Georgia,serif;font-weight:900;font-size:20px;color:var(--bc)}
.tr-col>small{font-size:11px;font-weight:700;letter-spacing:.1em;text-transform:uppercase;color:var(--graphite);margin-top:-8px}
.tr-node{font:inherit;text-align:left;display:grid;grid-template-columns:34px 1fr;gap:10px;align-items:center;border:2px solid #e3ddcd;background:#FAF7EF;border-radius:12px;padding:10px;min-height:64px;color:var(--ink);position:relative;cursor:default}
.tr-node+.tr-node::before{content:'';position:absolute;left:26px;top:-12px;width:2px;height:10px;background:#d9d3c3}
.tr-node.own+.tr-node::before{background:var(--bc)}
.tr-node i{width:34px;height:34px;border-radius:50%;display:grid;place-items:center;font-style:normal;font-weight:700;font-size:14px;background:#e6dfcd;color:#9d9684}
.tr-node span{display:flex;flex-direction:column;gap:2px;line-height:1.3}
.tr-node b{font-size:14px}.tr-node em{font-style:normal;font-size:12px;color:var(--graphite)}
.tr-node.own{border-color:var(--bc);background:#fff}
.tr-node.own i{background:var(--bc);color:#fff}
.tr-node.can{cursor:pointer;border-style:dashed;border-color:var(--bc)}
.tr-node.can:hover{background:#fff;transform:translateY(-1px)}
.tr-node.can i{background:#fff;color:var(--bc);box-shadow:inset 0 0 0 2px var(--bc)}
.tr-node.lock{opacity:.55}
.tr-node.just{animation:trJust .7s ease-out}
@keyframes trJust{30%{transform:scale(1.04);box-shadow:0 0 0 6px rgba(255,213,138,.7)}}
.tr-foot{display:flex;justify-content:space-between;align-items:center;gap:16px;flex-wrap:wrap;border-top:1px solid #e3ddcd;padding-top:14px}
.tr-lvls{display:flex;gap:6px;align-items:center;font-size:12px;color:var(--graphite);flex-wrap:wrap}
.tr-lvls span{border-radius:999px;padding:3px 9px;background:#ece6d6;font-weight:700}
.tr-lvls span.on{background:var(--ink);color:#FFF5A9}
.tr-bdg{display:flex;gap:8px;flex-wrap:wrap}
.tr-bdg div{display:flex;align-items:center;gap:6px;font-size:12px;font-weight:700;color:#9d9684}
.tr-bdg div.on{color:var(--ink)}
.tr-close{font:inherit;font-weight:700;font-size:15px;background:var(--blue);color:#fff;border:0;border-radius:12px;padding:0 20px;min-height:46px;cursor:pointer}
.tr-close:hover{background:#044f74}
body.card-open #prog,body.card-open #pg-feed{opacity:0;pointer-events:none}
body.in-game #toast{top:auto;bottom:calc(2.2cqw + 96px)}
@container (max-width:900px){.tr-cols{grid-template-columns:repeat(2,minmax(0,1fr))}}
@media (prefers-reduced-motion:reduce){#pg-tal.pts{animation:none}.pg-note{animation-duration:.2s}}`;

function createProgression({ stage, onLevel, onBadge }){
  const st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);
  const hud = document.createElement('div'); hud.id = 'prog'; const host = document.getElementById('game-hud'); host ? host.prepend(hud) : stage.appendChild(hud);
  let lastPct = 0, lastWho = null;
  const feed = document.createElement('div'); feed.id = 'pg-feed'; stage.appendChild(feed);
  const tree = document.createElement('div'); tree.id = 'tree'; tree.setAttribute('role','dialog'); tree.setAttribute('aria-label','Arbre des talents'); stage.appendChild(tree);
  let cur = null, canSpend = false, onClose = null;

  const init = p => Object.assign(p, { skills:{ curio:0, lien:0, elan:0, rac:0 }, spent:0, badges:new Set(), stats:{ quizGood:0, rencontre:0, elan:0, piege:0, notes:0 }, rerolled:false });
  const level = p => levelOf(p.xp);
  const points = p => level(p) - 1 - p.spent;
  const has = (p, b, k) => p.skills[b] >= k;

  // seul, ni niveaux, ni talents, ni badges : le but est la porte suivante, rien ne doit en distraire
  function notify(md, kicker, title, sub){
    if (cur?.solo) return;
    const el = document.createElement('div'); el.className = 'pg-note';
    el.innerHTML = `${md}<span><small>${kicker}</small><b>${title}</b>${sub ? `<i>${sub}</i>` : ''}</span>`;
    feed.appendChild(el); setTimeout(() => { el.classList.add('out'); setTimeout(() => el.remove(), 500); }, 3600);
  }
  const medal = (b, on=true) => `<span class="pg-md${on?' on':''}" style="--bc:${b.col}">${b.g}</span>`;

  function badge(p, id){ if (p.badges.has(id)) return false; const b = BADGES.find(x => x.id === id); if (!b) return false;
    p.badges.add(id); notify(medal(b), 'Badge débloqué · ' + esc(p.name), b.n, b.d); onBadge && onBadge(p, b); render(p); return true; }
  function stat(p, k, n=1){ p.stats[k] += n; if (p.stats[k] >= 3 && STAT_BADGE[k]) badge(p, STAT_BADGE[k]); }
  function gain(p, xp){ const before = level(p); p.xp += xp; const after = level(p);
    if (after > before){ notify(`<span class="pg-md on" style="--bc:#F38F30">${after}</span>`, 'Niveau ' + after + ' · ' + esc(p.name), after - before > 1 ? `${after-before} points de talent` : '1 point de talent', 'Ouvre l\'arbre des talents (T)'); onLevel && onLevel(p, after); }
    render(p); }

  // applique les talents au résultat d'une carte (mute r.move), renvoie les gains finaux
  function card(p, type, r){
    let xp = r.xp, seeds = r.seeds; const bonus = [];
    const add = (x, s, why) => { xp += x; seeds += s; bonus.push(why); };
    if (type === 'quiz'){ if (has(p,'curio',1)) add(5,0,'Œil vif'); if (r.good && has(p,'curio',2)) add(0,1,'Mémoire'); if (!r.good && has(p,'curio',3)) add(0,1,'Savoir partagé'); if (r.good) stat(p,'quizGood'); }
    if (type === 'rencontre'){ if (has(p,'lien',1)) add(5,0,'Écoute'); if (has(p,'lien',2)) add(0,1,'Réseau'); if (r.note && has(p,'lien',3)) add(5,0,'Carnet'); stat(p,'rencontre'); }
    if (type === 'elan'){ if (has(p,'elan',1)) add(5,0,'Souffle'); if (typeof r.move === 'number' && r.move > 0 && has(p,'elan',2)){ r.move += 1; bonus.push('Foulée +1 case'); } stat(p,'elan'); }
    if (type === 'piege'){ if (has(p,'rac',1)) add(5,0,'Ancrage'); if (typeof r.move === 'number' && r.move < 0 && has(p,'rac',2)){ r.move += 1; bonus.push('Résistance −1 recul'); } if (has(p,'rac',3)) add(0,1,'Humus'); stat(p,'piege'); }
    if (r.note) stat(p,'notes');
    if (bonus.length){ const ex = [xp - r.xp ? `+${xp - r.xp} XP` : '', seeds - r.seeds ? `+${seeds - r.seeds} graine${seeds - r.seeds > 1 ? 's' : ''}` : ''].filter(Boolean).join(' · ');
      const b = BRANCHES.find(x => x.card.toLowerCase().startsWith(type.slice(0,3))) || BRANCHES[0];
      notify(`<span class="pg-md on" style="--bc:${b.col}">✦</span>`, 'Talent · ' + b.name, bonus.join(' · '), ex); }
    p.seeds += seeds; gain(p, xp); return { xp, seeds };
  }
  // Seconde chance : relance un 1 une fois par tour
  const reroll = (p, v) => (v === 1 && has(p,'elan',3)) ? (notify('<span class="pg-md on" style="--bc:#D9731A">✦</span>', 'Talent · Élan', 'Seconde chance', 'Le 1 est relancé'), 1 + Math.floor(Math.random()*6)) : v;

  function render(p){ if (p) cur = p; p = cur; if (!p) return;
    const lv = level(p), lo = LEVELS[lv-1], hi = LEVELS[lv], pct = hi ? (p.xp - lo) / (hi - lo) * 100 : 100, pts = points(p);
    hud.innerHTML = `<div class="pg-row"><div class="pg-who" style="--pc:${p.pawn.color}"><i style="background:${p.pawn.color}"></i><b>${esc(p.name)}</b></div><span class="pg-lv">Niv. ${lv}</span></div>
      <div class="pg-xp"><small><span>${p.xp} XP</span><span>${hi ? hi + ' XP · niv. ' + (lv+1) : 'max'}</span></small><div class="pg-bar"><b></b></div></div>
      <div class="pg-row"><div class="pg-seeds" title="Graines"><span class="pg-seed"></span>${p.seeds}<small>graine${p.seeds>1?'s':''}</small></div><button id="pg-tal" class="${pts>0?'pts':''}">Talents<em>${pts}</em></button></div>
      <div class="pg-badges">${badgesDe(p).map(b => `<span class="pg-md${p.badges.has(b.id)?' on':''}" style="--bc:${b.col}" title="${esc(b.n)} : ${esc(b.d)}">${b.g}</span>`).join('')}</div>`;
    const bar = hud.querySelector('.pg-bar b'), from = lastWho === p ? lastPct : pct; bar.style.width = from + '%'; void bar.offsetWidth; bar.style.width = pct + '%'; lastPct = pct; lastWho = p;
    hud.querySelector('#pg-tal').onclick = () => open(p, canSpend);
    if (tree.classList.contains('show')) renderTree(p);
  }

  function renderTree(p, just){
    const pts = points(p), lv = level(p), spend = canSpend && pts > 0;
    tree.innerHTML = `<div class="tr-card card"><div class="tr-head"><div><small>Arbre des talents · ${esc(p.name)}</small><h2>Fais pousser tes branches</h2></div>
      <div class="tr-pts${pts?'':' zero'}"><b>${pts}</b>point${pts>1?'s':''} à planter${!canSpend && pts ? ' · au début de ton tour' : ''}</div></div>
      <div class="tr-cols">${BRANCHES.map(B => `<div class="tr-col" style="--bc:${B.col}"><h3>${B.name}</h3><small>Cartes ${B.card}</small>
        ${B.nodes.map((nd,k) => { const own = p.skills[B.id] > k, can = !own && spend && p.skills[B.id] === k;
          return `<button class="tr-node${own?' own':can?' can':' lock'}${just===B.id+k?' just':''}" data-b="${B.id}" data-k="${k}" ${can?'':'tabindex="-1"'}><i>${own?'✓':k+1}</i><span><b>${nd.n}</b><em>${nd.d}</em></span></button>`; }).join('')}</div>`).join('')}</div>
      <div class="tr-foot"><div style="display:flex;flex-direction:column;gap:10px"><div class="tr-lvls">Niveaux ${LEVELS.slice(1).map((v,k) => `<span class="${lv>=k+2?'on':''}">${k+2} · ${v} XP</span>`).join('')}</div>
        <div class="tr-bdg">${badgesDe(p).map(b => `<div class="${p.badges.has(b.id)?'on':''}" title="${esc(b.d)}">${medal(b, p.badges.has(b.id))}${b.n}</div>`).join('')}</div></div>
        <button class="tr-close">Retour au jeu</button></div></div>`;
    tree.querySelectorAll('.tr-node.can').forEach(n => n.onclick = () => { const b = n.dataset.b, k = +n.dataset.k; p.skills[b] = k + 1; p.spent++;
      const B = BRANCHES.find(x => x.id === b); notify(`<span class="pg-md on" style="--bc:${B.col}">✦</span>`, 'Talent planté · ' + B.name, B.nodes[k].n, B.nodes[k].d); render(p); renderTree(p, b + k); });
    tree.querySelector('.tr-close').onclick = close;
  }
  function open(p, spendable){ canSpend = !!spendable; renderTree(p); tree.classList.add('show'); }
  function close(){ tree.classList.remove('show'); onClose && onClose(); }
  tree.addEventListener('pointerdown', e => { if (e.target === tree) close(); });
  addEventListener('keydown', e => { if (!tree.classList.contains('show')) return; if (e.code === 'Escape'){ e.preventDefault(); close(); } });

  return { init, gain, card, badge, stat, reroll, render, level, points, open, close,
    show:v => hud.classList.toggle('show', v), setSpendable:v => { canSpend = v; if (cur) render(cur); },
    get isOpen(){ return tree.classList.contains('show'); }, set onClose(f){ onClose = f; } };
}

export { LEVELS, BRANCHES, BADGES, createProgression };

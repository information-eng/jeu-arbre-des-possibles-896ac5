// L'Arbre-Monde — obstacles simples (sphères + tronc + sol) pour que rien ne traverse l'arbre
const CELL = 4, PAD = 2.6, grid = new Map();
let trunk = null, trunkTop = 0, ground = null;
const M_WORLD = 1, M_TILE = 2, M_ALL = 3;
const key = (x,y,z) => x + ',' + y + ',' + z;
function setTrunk(fn, top){ trunk = fn; trunkTop = top; }
function setGround(fn){ ground = fn; }
function addOb(x, y, z, r, m = M_WORLD){
  const s = { x, y, z, r, m }, R = r + PAD;
  for (let i = Math.floor((x-R)/CELL); i <= Math.floor((x+R)/CELL); i++)
    for (let j = Math.floor((y-R)/CELL); j <= Math.floor((y+R)/CELL); j++)
      for (let k = Math.floor((z-R)/CELL); k <= Math.floor((z+R)/CELL); k++){ const kk = key(i,j,k); let a = grid.get(kk); if (!a) grid.set(kk, a = []); a.push(s); }
}
function addCurve(curve, r0, r1, m = M_WORLD, step = .7){
  const n = Math.max(2, Math.ceil(curve.getLength()/step)), p = curve.getPointAt(0).clone();
  for (let i = 0; i <= n; i++){ const t = i/n; curve.getPointAt(t, p); addOb(p.x, p.y, p.z, r0 + (r1-r0)*Math.pow(t,.8), m); }
}
const near = p => grid.get(key(Math.floor(p.x/CELL), Math.floor(p.y/CELL), Math.floor(p.z/CELL)));
function blocked(p, r = .3, m = M_ALL, useTrunk = true){
  if (useTrunk && trunk && p.y < trunkTop && Math.hypot(p.x, p.z) < trunk(p.y) + r) return true;
  const a = near(p); if (!a) return false;
  for (const s of a) if ((s.m & m) && (p.x-s.x)**2 + (p.y-s.y)**2 + (p.z-s.z)**2 < (s.r + r)**2) return true;
  return false;
}
// pousse le point hors des obstacles (glisse le long des surfaces, sans téléportation)
function resolve(p, r = .3, m = M_ALL, opts = {}){
  for (let it = 0; it < 3; it++){
    let moved = false;
    if (trunk && p.y < trunkTop){ const d = Math.hypot(p.x, p.z), R = trunk(p.y) + r; if (d < R){ if (d < 1e-4){ p.x = R; } else { p.x *= R/d; p.z *= R/d; } moved = true; } }
    const a = near(p);
    if (a) for (const s of a){ if (!(s.m & m)) continue; const dx = p.x-s.x, dy = p.y-s.y, dz = p.z-s.z, d2 = dx*dx+dy*dy+dz*dz, R = s.r + r;
      if (d2 < R*R){ const d = Math.sqrt(d2); if (d < 1e-4){ p.y = s.y + R; } else { const k = R/d; p.x = s.x + dx*k; p.y = s.y + dy*k; p.z = s.z + dz*k; } moved = true; } }
    if (opts.ground !== false && ground){ const g = ground(p.x, p.z) + (opts.lift ?? r); if (p.y < g){ p.y = g; moved = true; } }
    if (!moved) break;
  }
  return p;
}

export { M_WORLD, M_ALL, setTrunk, setGround, addOb, addCurve, blocked, resolve };

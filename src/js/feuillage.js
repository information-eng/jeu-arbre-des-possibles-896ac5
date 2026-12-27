// Feuillage à facettes en SVG : la même forme que les feuillages du jeu 3D (icosaèdre subdivisé), éclairée puis mise à plat.
const PHI = (1 + Math.sqrt(5)) / 2;
const SOMMETS = [[-1,PHI,0],[1,PHI,0],[-1,-PHI,0],[1,-PHI,0],[0,-1,PHI],[0,1,PHI],[0,-1,-PHI],[0,1,-PHI],[PHI,0,-1],[PHI,0,1],[-PHI,0,-1],[-PHI,0,1]];
const FACES = [[0,11,5],[0,5,1],[0,1,7],[0,7,10],[0,10,11],[1,5,9],[5,11,4],[11,10,2],[10,7,6],[7,1,8],[3,9,4],[3,4,2],[3,2,6],[3,6,8],[3,8,9],[4,9,5],[2,4,11],[6,2,10],[8,6,7],[9,8,1]];
// de l'ombre à la lumière : les tons de l'accueil (design.md), sans les deux verts les plus sombres, invisibles sur le fond vert nuit
export const VERTS = ['#186649', '#2a7d4f', '#45924c', '#66a64e', '#8abb56', '#b3d168', '#dbe88c'];
export const DORES = ['#a85c0b', '#bd7410', '#d28f1b', '#e4aa2d', '#f4c542', '#f7d264', '#fadf86', '#fde9a4', '#fff1bd'];

const unit = v => { const n = Math.hypot(...v); return v.map(c => c / n); };
const milieu = (a, b) => unit([(a[0]+b[0])/2, (a[1]+b[1])/2, (a[2]+b[2])/2]);
const tourner = ([x, y, z], a, b) => { const X = x*Math.cos(a) + z*Math.sin(a), Z = -x*Math.sin(a) + z*Math.cos(a); return [X, y*Math.cos(b) - Z*Math.sin(b), y*Math.sin(b) + Z*Math.cos(b)]; };
const LUMIERE = unit([-.45, .8, .5]);

// une boule de feuilles, centrée en (cx, cy)
export function boule(cx, cy, r, graine = 0, teintes = VERTS){
  const pts = SOMMETS.map(unit), out = [];
  for (const [i, j, k] of FACES){ const [a, b, c] = [pts[i], pts[j], pts[k]], ab = milieu(a,b), bc = milieu(b,c), ca = milieu(c,a);
    for (const tri of [[a,ab,ca],[ab,b,bc],[ca,bc,c],[ab,bc,ca]]){
      const t = tri.map(v => tourner(v, graine * 1.7 + .4, graine * .9 + .3)), n = unit([0,1,2].map(q => t[0][q] + t[1][q] + t[2][q]));
      if (n[2] <= 0) continue;
      const l = n[0]*LUMIERE[0] + n[1]*LUMIERE[1] + n[2]*LUMIERE[2], teinte = teintes[Math.max(0, Math.min(teintes.length - 1, Math.round((l + .35) * .74 * (teintes.length - 1))))];
      out.push(`<path fill="${teinte}" stroke="${teinte}" stroke-width=".6" stroke-linejoin="round" d="M${t.map(v => (cx + v[0]*r).toFixed(1) + ' ' + (cy - v[1]*r).toFixed(1)).join('L')}Z"/>`);
    } }
  return out.join('');
}
// un bouquet de trois boules dans une boîte de 120 × 100
export const bouquet = (graine, teintes) => boule(40, 62, 32, graine, teintes) + boule(84, 64, 30, graine + 1, teintes) + boule(62, 38, 35, graine + 2, teintes);

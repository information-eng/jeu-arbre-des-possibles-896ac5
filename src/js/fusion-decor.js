// Tablette — fusionne les objets immobiles du décor qui partagent la même matière, pour réduire le nombre d'appels de dessin
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const defaultCompile = THREE.Material.prototype.onBeforeCompile, defaultRender = THREE.Object3D.prototype.onBeforeRender;
const geoVersion = m => Object.values(m.geometry.attributes).map(a => a.version).join(',');

// deux matières de même signature donnent le même rendu
function signature(mat){
  const parts = [mat.type];
  for (const k of Object.keys(mat).sort()){
    if (/^(uuid|name|id|version|userData|_.*)$/.test(k)) continue;
    const v = mat[k];
    if (v == null || ['number','string','boolean'].includes(typeof v)) parts.push(k + '=' + v);
    else if (v.isColor) parts.push(k + '=' + v.getHex());
    else if (v.isTexture) parts.push(k + '=' + v.uuid);
    else if (v.toArray) parts.push(k + '=' + v.toArray().join(','));
    else if (typeof v === 'function') parts.push(k + '=' + (v === defaultCompile ? '' : mat.uuid));
    else parts.push(k + '=' + mat.uuid);
  }
  return parts.join(';');
}

function mergeStatic(scene, W, camera){
  scene.updateMatrixWorld(true);
  const keep = new Set(), protect = o => o && o.traverse && o.traverse(c => keep.add(c));
  [W.tileMeshes, W.lowHide, W.particles].forEach(list => (list || []).forEach(protect));
  if (W.fruit){ protect(W.fruit.group); protect(W.fruit.mesh); }
  if (W.haze && W.haze.isObject3D) protect(W.haze);
  const meshes = []; scene.traverse(o => { if (o.isMesh && !o.isInstancedMesh && !o.isSkinnedMesh && !keep.has(o)) meshes.push(o); });

  // on fait tourner le monde à plusieurs instants : ce qui a bougé n'est pas fusionné
  const before = new Map(meshes.map(m => [m, { e:m.matrixWorld.elements.slice(), v:m.visible, g:geoVersion(m) }]));
  [.4, 1.3, 2.9, 5.7, 9.1].forEach(t => W.update(t, .03, camera)); scene.updateMatrixWorld(true);

  const groups = new Map(), sigs = new Map(), sig = m => { if (!sigs.has(m)) sigs.set(m, signature(m)); return sigs.get(m); };
  for (const m of meshes){
    const b = before.get(m), mat = m.material, geo = m.geometry;
    if (m.matrixWorld.elements.some((x, i) => Math.abs(x - b.e[i]) > 1e-6) || m.visible !== b.v || geoVersion(m) !== b.g) continue;
    let shown = true; for (let o = m; o; o = o.parent) if (!o.visible){ shown = false; break; }
    if (!shown || Array.isArray(mat) || mat.transparent || mat.isShaderMaterial || mat.onBeforeCompile !== defaultCompile || m.onBeforeRender !== defaultRender
      || Object.keys(geo.morphAttributes || {}).length || m.matrixWorld.determinant() < 0 || Object.keys(m.userData || {}).length) continue;
    const key = [sig(mat), Object.keys(geo.attributes).sort().join(','), geo.index ? 1 : 0, m.renderOrder].join('|');
    (groups.get(key) || groups.set(key, []).get(key)).push(m);
  }
  for (const list of groups.values()){
    if (list.length < 2) continue;
    const geos = list.map(m => { const g = m.geometry.clone(); g.morphAttributes = {}; g.clearGroups(); g.applyMatrix4(m.matrixWorld); return g; });
    const merged = mergeGeometries(geos, false); geos.forEach(g => g.dispose()); if (!merged) continue;
    const mesh = new THREE.Mesh(merged, list[0].material);
    mesh.castShadow = list.some(m => m.castShadow); mesh.receiveShadow = list.some(m => m.receiveShadow);
    mesh.renderOrder = list[0].renderOrder; mesh.matrixAutoUpdate = false; mesh.name = 'decor-fusionne';
    scene.add(mesh); list.forEach(m => m.visible = false);
  }
}

export { mergeStatic };

import * as THREE from 'three';
// L'Arbre-Monde — construction procédurale de la scène (étape 1)
import { buildLandscape, buildFriends } from './monde-paysage.js';
import { setTrunk, addOb, addCurve, blocked, resolve, M_WORLD, M_ALL } from './collide.js';

const TILES = [
  'depart','quiz','piege','quiz','rencontre','quiz','elan','quiz','rencontre','elan','quiz','piege','quiz','rencontre','quiz','passerelle',
  'quiz','rencontre','elan','quiz','piege','quiz','elan','rencontre','quiz','piege','quiz','elan','quiz','rencontre','quiz','passerelle',
  'quiz','rencontre','piege','quiz','elan','quiz','quiz','elan','rencontre','quiz','piege','elan','quiz','rencontre','quiz','arrivee'
];
const TS = {
  quiz:{label:'Quiz',fill:'#FFF3C4',edge:'#C96F14',txt:'#8A3F03'},
  rencontre:{label:'Rencontre',fill:'#E4EFC9',edge:'#00543E',txt:'#00432F'},
  piege:{label:'Piège',fill:'#F3CE8B',edge:'#8A3F03',txt:'#5A2B02'},
  elan:{label:'Élan',fill:'#D2E8DC',edge:'#0B7A5A',txt:'#00543E'},
  passerelle:{label:'Passerelle',fill:'#DAE0F3',edge:'#5B5CA0',txt:'#3A3B7A'},
  depart:{label:'Départ',fill:'#FFF5A9',edge:'#D97B1B',txt:'#8A3F03'},
  arrivee:{label:'Arrivée',fill:'#FFE38A',edge:'#B8860B',txt:'#6B4A00'}
};
const BIOMES = [
  {name:'Les Racines',theme:'Connaissance de soi',lieu:'Clairière des racines',color:'#8081BD',zone:'Les Racines'},
  {name:'Le Tronc',theme:'Compétences & savoir-être',lieu:'Atelier-forge',color:'#F38F30',zone:'Les Racines'},
  {name:'Branches basses',theme:'Métiers',lieu:'Ville verticale néon',color:'#056391',zone:'Le Tronc'},
  {name:'Branches hautes',theme:'Formations & études',lieu:'Bibliothèque flottante',color:'#5FA8D8',zone:'Le Tronc'},
  {name:'La Canopée',theme:"Projet d'avenir",lieu:'Cabanes-studios',color:'#007052',zone:'La Cime'},
  {name:'Le Sommet',theme:'Arrivée',lieu:'Plein soleil · fruit doré',color:'#D9A21B',zone:'La Cime'}
];
const TY = i => 1.4 + i*1.16;
const TA = i => i*0.62;
const pathAngleAt = y => (y-1.4)/1.16*0.62;
// tronc conique : large empattement au pied, s'affine progressivement jusqu'à une fine branche centrale
const TRUNK_TOP = 61.6;
function rad(y){ const yy=THREE.MathUtils.clamp(y,0,TRUNK_TOP); return 0.12 + 4.2*Math.pow(1-yy/TRUNK_TOP,1.35) + 4*Math.exp(-yy/3.2); }
setTrunk(rad, TRUNK_TOP + .2);
const tileR = i => rad(TY(i)) + 2.3;
function tilePos(i, v=new THREE.Vector3()){ const a=TA(i), r=tileR(i); return v.set(Math.cos(a)*r, TY(i), Math.sin(a)*r); }

let seed = 11; const rnd = () => (seed = (seed*16807)%2147483647)/2147483647;
const rr = (a,b) => a + (b-a)*rnd();
const P = (a,r,y) => new THREE.Vector3(Math.cos(a)*r, y, Math.sin(a)*r);

function taperTube(curve, r0, r1, seg=40, rs=10){
  const g = new THREE.TubeGeometry(curve, seg, 1, rs, false), p = g.attributes.position, c = new THREE.Vector3(), v = new THREE.Vector3();
  for (let j=0;j<=seg;j++){ const t=j/seg; curve.getPointAt(t,c); const r=r0+(r1-r0)*Math.pow(t,0.8);
    for (let k=0;k<=rs;k++){ const idx=j*(rs+1)+k; v.fromBufferAttribute(p,idx).sub(c).multiplyScalar(r).add(c); p.setXYZ(idx,v.x,v.y,v.z); } }
  g.computeVertexNormals(); return g;
}
function canvasTex(w,h,draw){ const c=document.createElement('canvas'); c.width=w; c.height=h; draw(c.getContext('2d'),w,h); const t=new THREE.CanvasTexture(c); t.colorSpace=THREE.SRGBColorSpace; t.anisotropy=4; return t; }

const PV = `attribute float seed; uniform float uT,uS,uA,uR,uH,uPR; varying float vA;
void main(){ vec3 p=position; float t=uT*(0.3+seed*0.7)+seed*50.;
 p.x+=sin(t*1.3)*uA; p.z+=cos(t*1.1)*uA; p.y+=sin(t*0.9)*uA*0.6;
 if(uR>0.){ float k=mod(uT*uR*(0.5+seed)+seed*uH,uH); p.y=position.y+k; vA=1.-k/uH; } else vA=0.55+0.45*sin(t*2.);
 vec4 mv=modelViewMatrix*vec4(p,1.); gl_PointSize=uS*uPR*(300./-mv.z); gl_Position=projectionMatrix*mv; }`;
const PF = `uniform vec3 uC; uniform float uO; varying float vA;
void main(){ float d=length(gl_PointCoord-.5); float a=smoothstep(.5,.0,d); gl_FragColor=vec4(uC,a*vA*uO);
 #include <colorspace_fragment>
}`;
const particleMats = [];
function particles(n, gen, o){
  const g = new THREE.BufferGeometry(), pos = new Float32Array(n*3), sd = new Float32Array(n);
  for (let i=0;i<n;i++){ const p=gen(i); pos.set(p,i*3); sd[i]=rnd(); }
  g.setAttribute('position', new THREE.BufferAttribute(pos,3)); g.setAttribute('seed', new THREE.BufferAttribute(sd,1));
  const m = new THREE.ShaderMaterial({uniforms:{uT:{value:0},uC:{value:new THREE.Color(o.color)},uS:{value:o.size||0.3},uA:{value:o.amp??0.5},uR:{value:o.rise||0},uH:{value:o.h||8},uO:{value:1},uPR:{value:1}},
    vertexShader:PV, fragmentShader:PF, transparent:true, depthWrite:false, blending:THREE.AdditiveBlending});
  particleMats.push(m); const pts = new THREE.Points(g,m); pts.frustumCulled=false; pts.userData.n=n; return pts;
}

function buildWorld(scene){
  const W = { tiles:[], tileMeshes:[], anim:[], particles:[] };
  const glowTex = canvasTex(64,64,(x,w)=>{ const g=x.createRadialGradient(32,32,0,32,32,32); g.addColorStop(0,'rgba(255,255,255,1)'); g.addColorStop(.25,'rgba(255,255,255,.45)'); g.addColorStop(1,'rgba(255,255,255,0)'); x.fillStyle=g; x.fillRect(0,0,64,64); });
  const glow = (color, size, pos, op=0.8) => { const s=new THREE.Sprite(new THREE.SpriteMaterial({map:glowTex,color,transparent:true,opacity:op,blending:THREE.AdditiveBlending,depthWrite:false})); s.scale.setScalar(size); s.position.copy(pos); scene.add(s); return s; };
  const barkMat = new THREE.MeshStandardMaterial({name:'ecorce',color:'#5e4029',roughness:.95});
  const woodMat = new THREE.MeshStandardMaterial({name:'bois',color:'#8a5d35',roughness:.8});
  const vineMat = new THREE.MeshStandardMaterial({name:'liane',color:'#3f5c25',roughness:.85});
  const addMesh = (geo, mat, pos, cast=true) => { const m=new THREE.Mesh(geo,mat); if(pos) m.position.copy(pos); m.castShadow=cast; m.receiveShadow=true; scene.add(m); return m; };
  const branchPts = (a, y0, len, rise) => { const R=rad(y0); return [P(a,R*0.5,y0-0.6), P(a+0.08,R+len*0.35,y0+rise*0.25), P(a-0.06,R+len*0.7,y0+rise*0.7), P(a+0.05,R+len,y0+rise)]; };
  function branch(a, y0, len, rise, r0){
    r0=Math.min(r0, rad(y0)*0.6); const pts=branchPts(a,y0,len,rise), c=new THREE.CatmullRomCurve3(pts);
    addMesh(taperTube(c,r0,r0*0.28,36,10),barkMat); addCurve(c,r0,r0*0.28); return pts[3];
  }
  // tuiles réservées d'avance (+ couloir de parachute au départ) : rien ne doit y pousser
  for (let i=0;i<TILES.length;i++){ const p=tilePos(i); addOb(p.x,p.y+.7,p.z,1.9);
    if (i<TILES.length-1){ const q=tilePos(i+1); addOb((p.x+q.x)/2,(p.y+q.y)/2+1.2,(p.z+q.z)/2,1.5); } }
  { const p=tilePos(0); for (let y=3;y<40;y+=2) addOb(p.x,y,p.z,2.2); }

  // ---------- Tronc ----------
  const pts=[]; for (let k=0;k<=160;k++){ const y=-1.5+k*((TRUNK_TOP+1.5)/160); pts.push(new THREE.Vector2(rad(y), y)); } pts.push(new THREE.Vector2(0.001, TRUNK_TOP+0.12));
  const tg = new THREE.LatheGeometry(pts, 84), tp = tg.attributes.position, cols = new Float32Array(tp.count*3);
  const cBark=new THREE.Color('#6b4a2e'), cDark=new THREE.Color('#2e1d12'), cMoss=new THREE.Color('#56732c'), cLight=new THREE.Color('#8b6a48'), tmp=new THREE.Color();
  for (let i=0;i<tp.count;i++){ const x=tp.getX(i), y=tp.getY(i), z=tp.getZ(i), a=Math.atan2(z,x);
    const ridge = 0.07*Math.sin(a*17+y*0.22+2*Math.sin(y*0.13)) + 0.03*Math.sin(a*43+y*1.1) + 0.015*Math.sin(y*3.7+a*5);
    const s = 1+ridge; tp.setX(i,x*s); tp.setZ(i,z*s);
    tmp.copy(cBark).lerp(cDark, THREE.MathUtils.clamp(0.5-ridge*6,0,1)*0.8);
    if (y>36) tmp.lerp(cLight,0.3);
    const moss = THREE.MathUtils.clamp((Math.sin(a+0.6)+Math.sin(y*0.4)*0.4-0.2)*1.2,0,1)*THREE.MathUtils.clamp(1-(y-2)/14,0,1);
    tmp.lerp(cMoss, moss*0.85); cols.set([tmp.r,tmp.g,tmp.b], i*3); }
  tg.setAttribute('color', new THREE.BufferAttribute(cols,3)); tg.computeVertexNormals();
  addMesh(tg, new THREE.MeshStandardMaterial({name:'tronc',vertexColors:true,roughness:.93}));

  // ---------- Sol + racines ----------
  buildLandscape(scene, W);
  for (let k=0;k<11;k++){ let a=k/11*Math.PI*2+rr(-.2,.2); const r1=rr(13,20);
    const w=Math.atan2(Math.sin(a),Math.cos(a)); if (Math.abs(w)<.75) a = w<0 ? -.75 : .75; // dégage l'aire de préparation des joueurs
    const c=new THREE.CatmullRomCurve3([P(a,3,4.5), P(a+0.05,7.5,1.2), P(a+0.12,r1*0.7,-0.3), P(a+0.2,r1,-1.6)]);
    const r0=rr(1.1,1.6); addMesh(taperTube(c, r0, 0.12, 40, 10), barkMat); addCurve(c, r0, 0.12, M_WORLD, .5); }
  const rockMat = new THREE.MeshStandardMaterial({name:'roche',color:'#9a9c92',roughness:.9,flatShading:true});
  for (let k=0;k<16;k++){ const m=addMesh(new THREE.DodecahedronGeometry(rr(1.2,3.2),0), rockMat, P(rr(0,6.28),rr(20,38),-0.8)); m.scale.set(1,rr(.5,1.4),1); m.rotation.set(rnd()*3,rnd()*3,0); addOb(m.position.x,m.position.y,m.position.z,m.geometry.parameters.radius); }

  // ---------- Biome 1 : grotte bioluminescente ----------
  const crystGeo = new THREE.OctahedronGeometry(0.35,0);
  [['#B5DEF8','#58c8ff'],['#8081BD','#9d86ff']].forEach(([c,e],ci)=>{
    const mat = new THREE.MeshStandardMaterial({name:'cristal',color:c,emissive:e,emissiveIntensity:2.2,roughness:.15,metalness:.1,transparent:true,opacity:.92});
    const im = new THREE.InstancedMesh(crystGeo, mat, 70), o=new THREE.Object3D();
    for (let k=0;k<14;k++){ const a=rr(0,6.28), r=rr(9,24), cx=Math.cos(a)*r, cz=Math.sin(a)*r;
      for (let j=0;j<5;j++){ o.position.set(cx+rr(-.8,.8), -0.6, cz+rr(-.8,.8)); o.rotation.set(rr(-.5,.5),rr(0,3),rr(-.5,.5)); o.scale.set(rr(.6,1.1),rr(2,4.5),rr(.6,1.1)); o.updateMatrix(); im.setMatrixAt(k*5+j,o.matrix); }
      addOb(cx,0.6,cz,1.5); if (k%2===ci) glow(e, 5, new THREE.Vector3(cx,0.4,cz), .5); }
    im.castShadow=false; scene.add(im); W.anim.push(t=>{ mat.emissiveIntensity = 1.8+0.5*Math.sin(t*0.8+ci*2); });
  });
  [['#58c8ff',P(0.8,12,3)],['#9d86ff',P(3.1,13,2.5)],['#58c8ff',P(4.9,11,3)]].forEach(([c,p])=>{ const l=new THREE.PointLight(c,60,26,1.6); l.position.copy(p); scene.add(l); });
  W.particles.push(particles(260, ()=>{ const a=rr(0,6.28), r=rr(6,24); return [Math.cos(a)*r, rr(0,13), Math.sin(a)*r]; }, {color:'#FFF5A9',size:.22,amp:.9}));

  // ---------- Biome 2 : atelier-forge ----------
  const brass = new THREE.MeshStandardMaterial({name:'laiton',color:'#b8873e',metalness:.9,roughness:.32});
  const copper = new THREE.MeshStandardMaterial({name:'cuivre',color:'#a4583a',metalness:.85,roughness:.38});
  function gearGeo(R,teeth,depth){ const s=new THREE.Shape(), n=teeth*4; for (let k=0;k<n;k++){ const a=k/n*Math.PI*2, r=(k%4<2)?R:R*0.8; k?s.lineTo(Math.cos(a)*r,Math.sin(a)*r):s.moveTo(Math.cos(a)*r,Math.sin(a)*r); }
    const h=new THREE.Path(); h.absarc(0,0,R*0.28,0,Math.PI*2,true); s.holes.push(h);
    return new THREE.ExtrudeGeometry(s,{depth,bevelEnabled:true,bevelSize:.04,bevelThickness:.04,bevelSegments:1,curveSegments:20}).center(); }
  for (let k=0;k<8;k++){ const y=10.2+k*1.15, a=pathAngleAt(y)+Math.PI+rr(-.9,.9), r=rad(y)+0.12, R=rr(.7,1.5);
    const grp=new THREE.Group(); grp.position.copy(P(a,r,y)); grp.lookAt(P(a,r+5,y)); scene.add(grp);
    const m=new THREE.Mesh(gearGeo(R,Math.round(R*9),0.25), k%3?brass:copper); m.castShadow=true; grp.add(m); addOb(grp.position.x,grp.position.y,grp.position.z,R);
    const sp=(k%2?1:-1)*0.5/R; W.anim.push((t,dt)=>{ m.rotation.z += dt*sp; }); }
  { const y=13.2, a=pathAngleAt(y)+Math.PI, end=branch(a, y-0.5, 5.5, 0.6, 0.8);
    const plat=addMesh(new THREE.CylinderGeometry(2.6,2.3,0.45,28), woodMat, end.clone().add(new THREE.Vector3(0,0.1,0)));
    const top=plat.position.y+0.22; addOb(end.x,top+.4,end.z,2.8);
    const iron = new THREE.MeshStandardMaterial({name:'fonte',color:'#2b2b2e',metalness:.7,roughness:.5});
    const braz=addMesh(new THREE.CylinderGeometry(.75,.5,.9,20), iron, new THREE.Vector3(end.x-0.8,top+0.45,end.z));
    const ember=addMesh(new THREE.CircleGeometry(.68,20), new THREE.MeshStandardMaterial({name:'braise',color:'#ff7a1a',emissive:'#ff5a00',emissiveIntensity:4}), new THREE.Vector3(braz.position.x,top+0.91,braz.position.z), false); ember.rotation.x=-Math.PI/2;
    addMesh(new THREE.BoxGeometry(1.1,.35,.5), iron, new THREE.Vector3(end.x+0.9,top+0.75,end.z+0.3));
    addMesh(new THREE.BoxGeometry(.5,.6,.4), iron, new THREE.Vector3(end.x+0.9,top+0.3,end.z+0.3));
    const fl=new THREE.PointLight('#ff8a33',70,20,1.6); fl.position.set(braz.position.x,top+2,braz.position.z); scene.add(fl);
    W.anim.push(t=>{ fl.intensity = 60+12*Math.sin(t*3.1)+6*Math.sin(t*7.3); });
    glow('#ff7a1a',4,new THREE.Vector3(braz.position.x,top+1.1,braz.position.z),.7);
    const bp=braz.position; W.particles.push(particles(90, ()=>[bp.x+rr(-.4,.4), top+0.9, bp.z+rr(-.4,.4)], {color:'#ffb35a',size:.12,amp:.25,rise:.8,h:5}));
  }

  // ---------- Biome 3 : ville verticale néon ----------
  const winTex = canvasTex(64,128,(x,w,h)=>{ x.fillStyle='#000'; x.fillRect(0,0,w,h); const pal=['#FFD58A','#B5DEF8','#DAE0F3','#F38F30'];
    for (let r=0;r<12;r++) for (let c=0;c<4;c++){ if (Math.random()<.55){ x.fillStyle=pal[(Math.random()*pal.length)|0]; x.fillRect(4+c*15,4+r*10,9,6);} } });
  const bMat = new THREE.MeshStandardMaterial({name:'immeuble',color:'#262b4d',emissive:'#ffffff',emissiveMap:winTex,emissiveIntensity:1.3,roughness:.45,metalness:.35});
  const neonCols=['#8081BD','#B5DEF8','#F38F30'];
  const neonMats=neonCols.map(c=>new THREE.MeshStandardMaterial({name:'neon',color:c,emissive:c,emissiveIntensity:3.5}));
  const cityCenters=[];
  [[20.6,-0.8],[23.4,0.35],[26.6,1.3]].forEach(([y,off],bi)=>{
    const a=pathAngleAt(y)+Math.PI+off, end=branch(a,y,10+bi,2.4,0.95);
    const plat=addMesh(new THREE.CylinderGeometry(3.1,2.6,0.4,28), new THREE.MeshStandardMaterial({name:'dalle',color:'#3a3f5c',roughness:.6,metalness:.3}), end); const top=end.y+0.2;
    cityCenters.push(end.clone()); addOb(end.x,top+.6,end.z,3.3); addOb(end.x,top+3.2,end.z,2.6);
    for (let k=0;k<8;k++){ const ba=rr(0,6.28), br=rr(0,2.2), w=rr(.55,1.05), h=rr(1.2,4.8), d=rr(.55,1.05);
      const b=addMesh(new THREE.BoxGeometry(w,h,d), bMat, new THREE.Vector3(end.x+Math.cos(ba)*br, top+h/2, end.z+Math.sin(ba)*br)); b.rotation.y=rr(0,3);
      if (k%2===0){ const n=new THREE.Mesh(new THREE.BoxGeometry(w+0.06,.07,d+0.06), neonMats[k%3]); n.position.set(0,h/2-0.05,0); b.add(n); } }
    const ring=new THREE.Mesh(new THREE.TorusGeometry(3.1,.05,6,48), neonMats[bi]); ring.rotation.x=Math.PI/2; ring.position.set(end.x,top,end.z); scene.add(ring);
    glow(neonCols[bi],9,new THREE.Vector3(end.x,top+1.5,end.z),.35);
  });
  const droneBody=new THREE.BoxGeometry(.5,.12,.5), rotorGeo=new THREE.CylinderGeometry(.17,.17,.02,12), darkMat=new THREE.MeshStandardMaterial({name:'drone',color:'#1b1e2c',metalness:.6,roughness:.4});
  const ledMat=new THREE.MeshStandardMaterial({name:'led',color:'#B5DEF8',emissive:'#58c8ff',emissiveIntensity:5});
  const scanMat=new THREE.MeshBasicMaterial({color:'#58c8ff',transparent:true,opacity:.12,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide});
  for (let k=0;k<7;k++){ const g=new THREE.Group(), b=new THREE.Mesh(droneBody,darkMat); b.castShadow=true; g.add(b);
    [[-1,-1],[1,-1],[-1,1],[1,1]].forEach(([x,z])=>{ const r=new THREE.Mesh(rotorGeo,ledMat); r.position.set(x*.3,.08,z*.3); g.add(r); });
    if (k<2){ const cone=new THREE.Mesh(new THREE.ConeGeometry(1.3,3.2,24,1,true),scanMat); cone.position.y=-1.7; g.add(cone); }
    scene.add(g); const r0=rr(9,15), y0=rr(21,29.5), a0=rr(0,6.28), sp=rr(.12,.25)*(k%2?1:-1), raw=new THREE.Vector3();
    W.anim.push(t=>{ const a=a0+t*sp; raw.set(Math.cos(a)*r0, y0+Math.sin(t*.7+k)*.6, Math.sin(a)*r0); resolve(raw,.8); g.position.lerp(raw, g.userData.init ? .25 : 1); g.userData.init=true; g.rotation.y=-a; }); }

  // ---------- Biome 4 : bibliothèque flottante ----------
  const bookGeo=new THREE.BoxGeometry(.5,.13,.72), bookMat=new THREE.MeshStandardMaterial({name:'livre',roughness:.7});
  const books=new THREE.InstancedMesh(bookGeo,bookMat,80), bookCols=['#007052','#056391','#8081BD','#F38F30','#FFF5A9','#DFEABB','#B5DEF8'], bk=[];
  for (let k=0;k<80;k++){ books.setColorAt(k,new THREE.Color(bookCols[k%7])); bk.push({a:rr(0,6.28),r:rr(6.5,15),y:rr(29,38),sp:rr(.04,.12),rx:rr(0,6),ry:rr(0,6),s:rr(.8,1.5)}); }
  books.castShadow=true; scene.add(books);
  const pageMat=new THREE.MeshStandardMaterial({name:'page',color:'#F7F4EC',side:THREE.DoubleSide,roughness:.9});
  const pages=new THREE.InstancedMesh(new THREE.PlaneGeometry(.36,.48),pageMat,40), pg=[]; for (let k=0;k<40;k++) pg.push({a:rr(0,6.28),r:rr(5,13),y:rr(29,39),sp:rr(.1,.25)}); scene.add(pages);
  const o3=new THREE.Object3D();
  W.anim.push((t)=>{ bk.forEach((b,k)=>{ const a=b.a+t*b.sp; o3.position.set(Math.cos(a)*b.r, b.y+Math.sin(t*.6+k)*.35, Math.sin(a)*b.r); o3.rotation.set(b.rx+t*.1, b.ry+t*.15, Math.sin(t*.4+k)*.3); o3.scale.setScalar(b.s); resolve(o3.position,.45*b.s); o3.updateMatrix(); books.setMatrixAt(k,o3.matrix); }); books.instanceMatrix.needsUpdate=true;
    pg.forEach((p,k)=>{ const a=p.a+t*p.sp; o3.position.set(Math.cos(a)*p.r, p.y+Math.sin(t*.9+k)*.8, Math.sin(a)*p.r); o3.rotation.set(Math.sin(t*2+k)*.9, -a, Math.cos(t*1.7+k)*.6); o3.scale.setScalar(1); resolve(o3.position,.3); o3.updateMatrix(); pages.setMatrixAt(k,o3.matrix); }); pages.instanceMatrix.needsUpdate=true; });
  [[31.2,-0.6],[34.8,0.7]].forEach(([y,off])=>{ const a=pathAngleAt(y)+Math.PI+off, end=branch(a,y-1,8,1.5,0.8);
    const g=new THREE.Group(); g.position.copy(end); g.lookAt(0,end.y,0); scene.add(g); addOb(end.x,end.y+1.9,end.z,2.5);
    const frame=new THREE.Mesh(new THREE.BoxGeometry(3.2,3.4,.9),woodMat); frame.position.y=1.8; frame.castShadow=true; g.add(frame);
    for (let s=0;s<3;s++) for (let b=0;b<9;b++){ const h=rr(.55,.85); const m=new THREE.Mesh(new THREE.BoxGeometry(.28,h,.6),new THREE.MeshStandardMaterial({color:bookCols[(b+s)%7],roughness:.7})); m.position.set(-1.25+b*.31,.55+s*1.05+h/2,-0.5); g.add(m); }
    const lampPos=end.clone().add(new THREE.Vector3(0,4.2,0)); glow('#FFD58A',3,lampPos,.8); const l=new THREE.PointLight('#FFD58A',25,14,1.6); l.position.copy(lampPos); scene.add(l); });

  // ---------- Biome 5 : canopée, cabanes-studios ----------
  const leafCols=['#2f6b33','#3d7f3a','#4f8f3f','#6aa24a','#2a5a33'], leafMats=leafCols.map(c=>new THREE.MeshStandardMaterial({name:'feuillage',color:c,roughness:.85,flatShading:true}));
  const leafGeo=new THREE.IcosahedronGeometry(1,1);
  const foliage=(c,n,spread,smin,smax)=>{ for (let k=0;k<n;k++){ const m=addMesh(leafGeo,leafMats[(rnd()*5)|0],c.clone().add(new THREE.Vector3(rr(-spread,spread),rr(-spread*.4,spread*.6),rr(-spread,spread)))); const s=rr(smin,smax); m.scale.setScalar(s); m.rotation.set(rnd()*3,rnd()*3,0); addOb(m.position.x,m.position.y,m.position.z,s*.92); } };
  const cabins=[];
  [[38.6,-0.5,11],[41.4,0.9,12],[44.2,-1.2,10.5],[46.6,0.2,11.5]].forEach(([y,off,len],bi)=>{
    const a=pathAngleAt(y)+Math.PI+off, end=branch(a,y,len,3.2,0.85);
    foliage(end.clone().add(new THREE.Vector3(0,2.6,0)),4,2,.9,1.6);
    if (bi<3){ const plat=addMesh(new THREE.CylinderGeometry(2.2,2,.35,24),woodMat,end); const top=end.y+.18;
      const g=new THREE.Group(); g.position.set(end.x,top,end.z); g.lookAt(0,top,0); scene.add(g);
      const body=new THREE.Mesh(new THREE.BoxGeometry(2,1.6,1.7),new THREE.MeshStandardMaterial({name:'cabane',color:'#9a6a3c',roughness:.8})); body.position.y=.8; body.castShadow=true; g.add(body);
      const roof=new THREE.Mesh(new THREE.ConeGeometry(1.75,1.2,4),new THREE.MeshStandardMaterial({name:'toit',color:'#00543E',roughness:.7})); roof.position.y=2.2; roof.rotation.y=Math.PI/4; roof.castShadow=true; g.add(roof);
      const win=new THREE.Mesh(new THREE.PlaneGeometry(.7,.5),new THREE.MeshStandardMaterial({color:'#FFD58A',emissive:'#FFB04a',emissiveIntensity:2.5})); win.position.set(-.45,.95,-.86); win.rotation.y=Math.PI; g.add(win);
      const scr=new THREE.Mesh(new THREE.PlaneGeometry(.55,.4),new THREE.MeshStandardMaterial({color:'#B5DEF8',emissive:'#58c8ff',emissiveIntensity:2})); scr.position.set(.5,.95,-.86); scr.rotation.y=Math.PI; g.add(scr);
      cabins.push(new THREE.Vector3(end.x,top+.1,end.z)); addOb(end.x,top+1.2,end.z,2.2); }
    for (let h=0;h<3;h++){ const s=end.clone().lerp(P(a,rad(y)+2,y),rr(.2,.8)); s.y-=0.2; const L=rr(2.5,5.5);
      addMesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([s,s.clone().add(new THREE.Vector3(rr(-.3,.3),-L*.5,rr(-.3,.3))),s.clone().add(new THREE.Vector3(0,-L,0))]),12,.04,5),vineMat,null,false); }
  });
  const plankGeo=new THREE.BoxGeometry(.9,.06,.28);
  for (let k=0;k<cabins.length-1;k++){ const A=cabins[k], B=cabins[k+1], M=A.clone().lerp(B,.5); M.y-=2.2;
    const c=new THREE.QuadraticBezierCurve3(A,M,B), side=new THREE.Vector3().subVectors(B,A).cross(new THREE.Vector3(0,1,0)).normalize().multiplyScalar(.45);
    [-1,1].forEach(s=>{ const off=side.clone().multiplyScalar(s), up=new THREE.Vector3(0,.7,0); const c2=new THREE.QuadraticBezierCurve3(A.clone().add(off).add(up),M.clone().add(off).add(up),B.clone().add(off).add(up)); addMesh(new THREE.TubeGeometry(c2,30,.035,5),vineMat,null,false); });
    const n=Math.round(c.getLength()/0.4), pl=new THREE.InstancedMesh(plankGeo,woodMat,n), o=new THREE.Object3D();
    for (let j=0;j<n;j++){ const t=(j+.5)/n; c.getPointAt(t,o.position); o.lookAt(o.position.clone().add(side)); o.updateMatrix(); pl.setMatrixAt(j,o.matrix); } pl.castShadow=true; scene.add(pl); }

  // ---------- Silhouette : grosses branches feuillues en bas, de plus en plus fines et clairsemées en montant ----------
  function limb(y, len, rise, r0, lf){
    const base=pathAngleAt(y+rise*.5)+Math.PI;
    for (let k=0;k<30;k++){ const a=base+(k%2?1:-1)*Math.ceil(k/2)*0.14, r=Math.min(r0,rad(y)*0.6), pts=branchPts(a,y,len,rise), c=new THREE.CatmullRomCurve3(pts);
      let ok=true; for (let j=6;j<=20&&ok;j++){ const t=j/20; if (blocked(c.getPointAt(t), Math.min(2.4, r*(1-.72*Math.pow(t,.8))+.6), M_ALL, false)) ok=false; }
      const fc=pts[3].clone().add(new THREE.Vector3(0,lf.spread*.45,0));
      if (ok) for (const [dx,dy,dz] of [[0,0,0],[1,0,0],[-1,0,0],[0,0,1],[0,0,-1],[0,.6,0]]) if (blocked(fc.clone().add(new THREE.Vector3(dx*lf.spread,dy*lf.spread,dz*lf.spread)), Math.min(2.4,lf.smax*.8), M_ALL, false)){ ok=false; break; }
      if (!ok) continue;
      addMesh(taperTube(c,r,r*0.28,36,10),barkMat); addCurve(c,r,r*0.28);
      foliage(fc, lf.n, lf.spread, lf.smin, lf.smax);
      if (lf.mid){ const m=c.getPointAt(.62).add(new THREE.Vector3(0,r+lf.mid*.5,0)); foliage(m, 4, lf.mid, lf.mid*.6, lf.mid); }
      return pts[3]; }
    return null;
  }
  [[8.8,15,2.6,1.9],[11.2,14,3,1.8],[13.8,16,2.8,1.8],[16.2,13,3,1.6],[18.4,14,3.2,1.5]].forEach(([y,l,rs,r])=>limb(y,l,rs,r,{n:13,spread:3.2,smin:1.5,smax:2.8,mid:1.8}));
  [[22,11,2.6,1.1],[25.5,10,2.4,1],[29,10.5,2.4,.95],[33,9,2.2,.85]].forEach(([y,l,rs,r])=>limb(y,l,rs,r,{n:8,spread:2.3,smin:1.1,smax:2,mid:1.1}));
  [[40,6.5,2,.5],[44,6,1.8,.45],[48.5,5.5,1.6,.4],[52.5,4.5,1.4,.32]].forEach(([y,l,rs,r])=>limb(y,l,rs,r,{n:4,spread:1.3,smin:.7,smax:1.3}));
  [[57,2.4,1.2,.16],[59,1.8,1,.12]].forEach(([y,l,rs,r])=>limb(y,l,rs,r,{n:2,spread:.45,smin:.35,smax:.55}));

  // ---------- Biome 6 : sommet, fruit doré en lévitation au-dessus de la dernière branche ----------
  const fruitPos=new THREE.Vector3(0,TRUNK_TOP+2.8,0), fg=new THREE.Group(); fg.position.copy(fruitPos); scene.add(fg);
  const fruit=new THREE.Mesh(new THREE.SphereGeometry(1.5,48,32),new THREE.MeshPhysicalMaterial({name:'fruit_dore',color:'#f5c64a',metalness:.35,roughness:.3,clearcoat:1,emissive:'#F3B030',emissiveIntensity:.6})); fruit.scale.set(1,1.12,1); fruit.castShadow=true; fg.add(fruit);
  const lf=new THREE.Mesh(new THREE.SphereGeometry(.7,16,8),leafMats[2]); lf.position.set(.6,1.6,0); lf.scale.set(1,.18,.5); lf.rotation.z=.5; fg.add(lf);
  addOb(fruitPos.x,fruitPos.y,fruitPos.z,1.8); W.fruit={ group:fg, mesh:fruit, pos:fruitPos };
  const halo=glow('#FFD58A',9,fruitPos,.6), tipGlow=glow('#FFE38A',2.2,new THREE.Vector3(0,TRUNK_TOP+.2,0),.55);
  const fl2=new THREE.PointLight('#FFD58A',60,24,1.4); fl2.position.copy(fruitPos); scene.add(fl2);
  W.anim.push(t=>{ fg.rotation.y=t*.3; fg.position.y=fruitPos.y+Math.sin(t*.8)*.3; halo.position.y=fg.position.y; halo.material.opacity=.5+.15*Math.sin(t*1.2); tipGlow.material.opacity=.35+.25*Math.sin(t*.8+1.5); });
  W.particles.push(particles(160, ()=>{ const a=rr(0,6.28), r=rr(2,9); return [Math.cos(a)*r, rr(48,68), Math.sin(a)*r]; }, {color:'#FFE38A',size:.2,amp:1.2}));
  // ---------- Parcours : 48 cases ----------
  const fillMats={}, edgeMats={};
  Object.entries(TS).forEach(([k,v])=>{ fillMats[k]=new THREE.MeshStandardMaterial({name:'case_'+k,color:v.fill,emissive:v.fill,emissiveIntensity:.22,roughness:.55,fog:false}); edgeMats[k]=new THREE.MeshStandardMaterial({name:'bord_'+k,color:v.edge,roughness:.6,fog:false}); });
  fillMats.arrivee.emissive=new THREE.Color('#F38F30'); fillMats.arrivee.emissiveIntensity=.35; fillMats.arrivee.metalness=.4;
  const vinePts=[];
  TILES.forEach((type,i)=>{
    const pos=tilePos(i), big=(type==='depart'||type==='arrivee')?1.3:type==='passerelle'?1.12:1;
    const g=new THREE.Group(); g.position.copy(pos); g.lookAt(0,pos.y,0); scene.add(g);
    const geo=new THREE.CylinderGeometry(1.15*big,1.28*big,.42,36,1), gp=geo.attributes.position, ph=rr(0,6);
    for (let v=0;v<gp.count;v++){ const x=gp.getX(v), z=gp.getZ(v), a=Math.atan2(z,x), s=1+.06*Math.sin(a*3+ph)+.03*Math.sin(a*5+ph*2); gp.setX(v,x*s); gp.setZ(v,z*s*.9); }
    geo.computeVertexNormals();
    const m=new THREE.Mesh(geo,[edgeMats[type],fillMats[type],edgeMats[type]]); m.castShadow=true; m.receiveShadow=true; m.userData={i,type}; g.add(m);
    const beam=new THREE.Mesh(new THREE.BoxGeometry(.38,.28,2.8),woodMat); beam.position.set(0,-.36,1.35); beam.castShadow=true; g.add(beam);
    const ts=TS[type], tex=canvasTex(256,256,(x,w,h)=>{ x.fillStyle=ts.txt; x.textAlign='center'; x.textBaseline='middle';
      const special=type==='depart'||type==='arrivee'||type==='passerelle';
      x.font=`900 ${special?54:118}px 'Noto Serif KR', Georgia, serif`; x.fillText(special?ts.label.toUpperCase():String(i+1), w/2, special?h/2-18:h/2-14);
      x.font=`700 ${special?40:30}px 'Noto Sans KR', sans-serif`; x.fillText(special?String(i+1):ts.label.toUpperCase(), w/2, special?h/2+42:h/2+64); });
    const dec=new THREE.Mesh(new THREE.PlaneGeometry(1.75*big,1.75*big),new THREE.MeshStandardMaterial({map:tex,emissiveMap:tex,emissive:'#ffffff',emissiveIntensity:.35,fog:false,transparent:true,roughness:.6,polygonOffset:true,polygonOffsetFactor:-2}));
    dec.rotation.set(-Math.PI/2,0,Math.PI); dec.position.y=.215; g.add(dec);
    if (type==='passerelle'||type==='arrivee'||type==='depart'){ const ring=new THREE.Mesh(new THREE.TorusGeometry(1.45*big,.05,8,64),new THREE.MeshStandardMaterial({color:ts.edge,emissive:type==='passerelle'?'#8081BD':'#F38F30',emissiveIntensity:2.5})); ring.rotation.x=Math.PI/2; ring.position.y=.05; g.add(ring);
      W.anim.push(t=>{ ring.scale.setScalar(1+.04*Math.sin(t*1.5+i)); }); }
    W.tiles.push({i,type,biome:Math.floor(i/8),pos:pos.clone(),group:g,mesh:m}); W.tileMeshes.push(m);
    vinePts.push(pos.clone().add(new THREE.Vector3(0,-.3,0)));
  });
  const vc=new THREE.CatmullRomCurve3(vinePts); addMesh(new THREE.TubeGeometry(vc,700,.07,6),vineMat,null,false);
  const leaves=new THREE.InstancedMesh(new THREE.PlaneGeometry(.3,.16),new THREE.MeshStandardMaterial({name:'feuille',color:'#4f8f3f',side:THREE.DoubleSide,roughness:.8}),260), o=new THREE.Object3D();
  for (let k=0;k<260;k++){ vc.getPointAt(k/260,o.position); o.position.x+=rr(-.1,.1); o.position.y+=rr(-.12,.05); o.rotation.set(rr(0,6),rr(0,6),rr(0,6)); o.updateMatrix(); leaves.setMatrixAt(k,o.matrix); } scene.add(leaves);

  W.particles.forEach(p=>scene.add(p));
  buildFriends(scene, W, W.tiles[0].pos);
  W.update=(t,dt,cam)=>{ W.anim.forEach(f=>f(t,dt,cam)); particleMats.forEach(m=>m.uniforms.uT.value=t); };
  W.setParticleDensity=f=>{ W.particles.forEach(p=>p.geometry.setDrawRange(0,Math.round(p.userData.n*f))); (W.lowHide||[]).forEach(o=>o.visible=f>.5); };
  return W;
}

export { TILES, TS, BIOMES, TY, TA, pathAngleAt, TRUNK_TOP, rad, tileR, tilePos, canvasTex, particleMats, particles, buildWorld };

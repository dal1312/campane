/* eslint-disable @typescript-eslint/ban-ts-comment */
// @ts-nocheck -- scena three.js portata dalla bozza approvata
import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { asset } from "@/lib/asset";
import { BOWLS, bowlLevel, type BowlId, type MalletKind } from "@/lib/bowls";

export type StrikePart = "bordo" | "pancia" | "fondo";

const V = (x, y) => new THREE.Vector2(x, y);

const textures = new Map<string, THREE.Texture>();
const pending: Promise<unknown>[] = [];
/** Superficie presa dalle foto originali; le immagini sono simmetriche, quindi la ripetizione non ha giunture. */
function skin(id) {
  let t = textures.get(id);
  if (!t) {
    let done;
    pending.push(new Promise((resolve) => (done = resolve)));
    t = new THREE.TextureLoader().load(asset(`/bowls/skin-${id}.jpg`), done, undefined, done);
    t.colorSpace = THREE.SRGBColorSpace;
    t.wrapS = THREE.MirroredRepeatWrapping;
    t.repeat.set(2, 1);
    t.anisotropy = 8;
    textures.set(id, t);
  }
  return t;
}

/** Ottone o bronzo vissuto: macchie morbide, puntini scuri e graffi sottili. */
const patinas = new Map<string, THREE.Texture>();
function patina(id, base, dark, light) {
  let t = patinas.get(id);
  if (t) return t;
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 1024;
  const g = canvas.getContext("2d");
  g.fillStyle = base;
  g.fillRect(0, 0, 1024, 1024);
  let seed = id.length * 97;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const blot = (count, min, max, color, alpha) => {
    for (let i = 0; i < count; i++) {
      const x = random() * 1024, y = random() * 1024, r = min + random() * (max - min);
      for (const dx of [-1024, 0, 1024]) {
        const q = g.createRadialGradient(x + dx, y, 0, x + dx, y, r);
        q.addColorStop(0, color + alpha);
        q.addColorStop(1, color + "00");
        g.fillStyle = q;
        g.fillRect(x + dx - r, y - r, r * 2, r * 2);
      }
    }
  };
  blot(90, 60, 170, dark, "66");
  blot(70, 50, 150, light, "55");
  blot(900, 6, 24, dark, "77");
  blot(2200, 1, 4, dark, "cc");
  t = new THREE.CanvasTexture(canvas);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 8;
  patinas.set(id, t);
  return t;
}

/** Finiture dell'interno, viste dall'alto: martellata, tornita, vissuta. */
const interiors = new Map<string, { map: THREE.Texture; bump: THREE.Texture; bs: number; rough: number }>();
function interior(kind) {
  let found = interiors.get(kind);
  if (found) return found;
  const N=1024,C=N/2;let seed=7;const R=()=>(seed=(seed*16807)%2147483647)/2147483647;
  function canvas(fill){const c=document.createElement('canvas');c.width=c.height=N;const g=c.getContext('2d');g.fillStyle=fill;g.fillRect(0,0,N,N);return[c,g]}
  function blot(g,x,y,r,a,b){const q=g.createRadialGradient(x,y,0,x,y,r);q.addColorStop(0,a);q.addColorStop(1,b);g.fillStyle=q;g.fillRect(x-r,y-r,r*2,r*2)}
  function dimples(g,b,count,rmin,rmax,amp){for(let i=0;i<count;i++){const px=R()*N,py=R()*N,r=rmin+R()*(rmax-rmin);const q=b.createRadialGradient(px,py,0,px,py,r);q.addColorStop(0,`rgba(255,255,255,${amp})`);q.addColorStop(.5,`rgba(255,255,255,${amp*.4})`);q.addColorStop(.85,`rgba(255,255,255,${amp*.05})`);q.addColorStop(1,'rgba(128,128,128,0)');b.fillStyle=q;b.fillRect(px-r,py-r,r*2,r*2);blot(g,px-r*.25,py-r*.25,r*.8,'rgba(40,22,6,.05)','rgba(40,22,6,0)');blot(g,px+r*.3,py+r*.3,r*.6,'rgba(255,228,170,.05)','rgba(255,228,170,0)')}}
  // le texture sono viste dall'alto: il centro dell'immagine è il fondo della campana
  function hammered(){const[c,g]=canvas('#b98a50'),[h,b]=canvas('#808080');dimples(g,b,170,55,125,.32);return{map:c,bump:h,bs:1.2,rough:.3}}
  function peened(){const[c,g]=canvas('#b08a58'),[h,b]=canvas('#808080');for(let i=0;i<26;i++)blot(g,R()*N,R()*N,120+R()*160,'rgba(255,235,190,.07)','rgba(255,235,190,0)');for(let i=0;i<46;i++)blot(g,R()*N,R()*N,90+R()*200,'rgba(42,26,10,.2)','rgba(42,26,10,0)');for(let i=0;i<10;i++)blot(g,R()*N,R()*N,40+R()*90,'rgba(70,95,70,.13)','rgba(70,95,70,0)');const sp=30;for(let y=-sp;y<N+sp;y+=sp*.87)for(let x=-sp;x<N+sp;x+=sp){const row=Math.round(y/(sp*.87)),px=x+(row%2)*sp/2+(R()-.5)*4,py=y+(R()-.5)*4,r=sp*.62;const q=b.createRadialGradient(px,py,0,px,py,r);q.addColorStop(0,'rgba(255,255,255,.26)');q.addColorStop(.6,'rgba(255,255,255,.09)');q.addColorStop(1,'rgba(128,128,128,0)');b.fillStyle=q;b.fillRect(px-r,py-r,r*2,r*2);blot(g,px-r*.2,py-r*.2,r*.7,'rgba(40,22,6,.07)','rgba(40,22,6,0)')}
    // usura: annerimento sul fondo, striature circolari dello sfregamento, graffi sottili, aloni di dita, puntini di ossido
    {const q=g.createRadialGradient(C,C,0,C,C,C*.62);q.addColorStop(0,'rgba(30,18,6,.3)');q.addColorStop(1,'rgba(30,18,6,0)');g.fillStyle=q;g.fillRect(0,0,N,N)}
    for(let i=0;i<150;i++){const rr=60+R()*400,a0=R()*7,len=.3+R()*1.4;g.strokeStyle=R()>.4?'rgba(255,230,180,.16)':'rgba(30,18,6,.2)';g.lineWidth=.6+R()*1.4;g.beginPath();g.arc(C,C,rr,a0,a0+len);g.stroke();b.strokeStyle=R()>.5?'rgba(255,255,255,.07)':'rgba(0,0,0,.07)';b.lineWidth=1;b.beginPath();b.arc(C,C,rr,a0,a0+len);b.stroke()}
    for(let i=0;i<120;i++){const x=R()*N,y=R()*N,an=R()*7,l=10+R()*60;g.strokeStyle=R()>.5?'rgba(255,235,195,.22)':'rgba(25,15,5,.25)';g.lineWidth=.6+R()*.8;g.beginPath();g.moveTo(x,y);g.lineTo(x+Math.cos(an)*l,y+Math.sin(an)*l);g.stroke()}
    for(let i=0;i<14;i++)blot(g,R()*N,R()*N,30+R()*60,'rgba(20,12,4,.16)','rgba(20,12,4,0)');
    for(let i=0;i<260;i++){g.fillStyle=R()>.3?'rgba(25,15,5,.45)':'rgba(90,120,85,.35)';g.beginPath();g.arc(R()*N,R()*N,.6+R()*1.6,0,7);g.fill()}
    return{map:c,bump:h,bs:1.5,rough:.36}}
  function turned(){const[c,g]=canvas('#b58a52'),[h,b]=canvas('#808080');for(let r=6;r<C*1.4;r+=5+R()*7){g.lineWidth=1+R()*3;g.strokeStyle=R()>.5?'rgba(255,230,180,.28)':'rgba(70,40,10,.3)';g.beginPath();g.arc(C,C,r,0,7);g.stroke();b.lineWidth=2;b.strokeStyle=R()>.5?'#999':'#666';b.beginPath();b.arc(C,C,r,0,7);b.stroke()}for(let i=0;i<60;i++)blot(g,R()*N,R()*N,40+R()*90,'rgba(60,40,15,.22)','rgba(60,40,15,0)');return{map:c,bump:h,bs:2,rough:.24}}
  function aged(){const[c,g]=canvas('#9c7640'),[h,b]=canvas('#808080');for(let i=0;i<130;i++)blot(g,R()*N,R()*N,40+R()*130,'rgba(45,30,12,.5)','rgba(45,30,12,0)');for(let i=0;i<60;i++)blot(g,R()*N,R()*N,30+R()*110,'rgba(240,210,140,.35)','rgba(240,210,140,0)');for(let i=0;i<40;i++)blot(g,R()*N,R()*N,20+R()*50,'rgba(70,110,80,.28)','rgba(70,110,80,0)');for(let i=0;i<500;i++){const x=R()*N,y=R()*N,a=R()*7,l=8+R()*40;g.strokeStyle='rgba(255,232,185,.3)';g.lineWidth=1;g.beginPath();g.moveTo(x,y);g.lineTo(x+Math.cos(a)*l,y+Math.sin(a)*l);g.stroke()}dimples(g,b,170,55,125,.3);return{map:c,bump:h,bs:1.2,rough:.34}}
  
  const s = { martellato: hammered, tornito: turned, vissuto: aged, battuto: peened }[kind]();
  const texture = (source, colour) => {
    const t = new THREE.CanvasTexture(source);
    t.anisotropy = 8;
    if (colour) t.colorSpace = THREE.SRGBColorSpace;
    return t;
  };
  found = { map: texture(s.map, true), bump: texture(s.bump, false), bs: s.bs, rough: s.rough };
  interiors.set(kind, found);
  return found;
}

/** Scena comune: campana, luci, riflessi. Usata per lo strumento e per le miniature. */
/** Aspetto della testa del battacchio: feltro rosso, legno opaco o lana chiara. */
function paintMallet(mallet, kind) {
  const look = { legno: ["#7a4420", 0.85], feltro: ["#d40000", 0.95], morbido: ["#d8cdb8", 1] }[kind];
  const material = mallet.children[0].material;
  material.color.set(look[0]);
  material.roughness = look[1];
  material.sheen = kind === "legno" ? 0 : 0.4;
  material.envMapIntensity = 0.2;
  material.sheenColor.set(kind === "morbido" ? "#fff6e6" : kind === "feltro" ? "#ff2a1c" : "#d06050");
  mallet.children[0].scale.set(kind === "morbido" ? 1.3 : 1, 1, kind === "morbido" ? 1.3 : 1);
}

/** Posa il battacchio accanto a una campana (unità della campana): pendolo dalla mano, gap = distanza della testa dal fianco. */
function poseMallet(mallet, angle, RM, H, gap, lean, soft) {
  const SX = 1.3, SY = 0.72;
  const th = Math.asin(Math.min(0.5, gap / (1.05 * SY)));
  const r = RM + (soft ? 0.114 : 0.088) + 0.085 * (SX - 1) + Math.sin(th) * SY, t = 0.004 - th + lean;
  mallet.scale.set(SX, SY, SX);
  mallet.position.set(Math.cos(angle) * r, H + 0.2, Math.sin(angle) * r);
  mallet.rotation.set(Math.sin(angle) * t, 0, -Math.cos(angle) * t);
}

/** Forza del tocco 0..1 se il dispositivo la dà: pressione vera, altrimenti area di contatto del dito; null se non disponibile. */
function touchForce(e) {
  if (e.pointerType === "mouse") return null;
  if (e.pressure > 0 && e.pressure !== 0.5) return Math.min(1, 0.12 + 1.25 * e.pressure);
  const a = Math.max(e.width || 0, e.height || 0);
  if (a > 3) return Math.min(1, 0.12 + (0.88 * Math.max(0, a - 8)) / 34);
  return null;
}

function createScene(canvas) {
const rd = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, preserveDrawingBuffer: true });
rd.setPixelRatio(Math.min(devicePixelRatio, 2));
rd.toneMapping = THREE.ACESFilmicToneMapping;
rd.toneMappingExposure = 1.25;
const sc = new THREE.Scene();
{const env=new THREE.Scene();env.background=new THREE.Color('#34302b');const box=(c,i,w,h,x,y,z)=>{const m=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({color:new THREE.Color(c).multiplyScalar(i),side:THREE.DoubleSide}));m.position.set(x,y,z);m.lookAt(0,0,0);env.add(m)};
box('#fff0dc',5,3,5,-6,3,2);box('#fff2dc',3,8,1.5,0,7,1);box('#ffe4c4',3.5,1.2,6,6,1.5,-2);box('#fff4e6',2.4,9,2.2,0,1.2,7);box('#b9a690',1.1,14,2,0,-3,5);box('#6e6256',1.5,16,16,0,-8,0);box('#f2e6d8',2,2.5,3,-7,.5,0);box('#ffffff',2,.5,4,3,3,5);
sc.environment=new THREE.PMREMGenerator(rd).fromScene(env,.02).texture}
const cam=new THREE.PerspectiveCamera(28,1,.1,50);
const key=new THREE.DirectionalLight('#fff1de',2.2);key.position.set(-3,5,3);sc.add(key);const fill=new THREE.DirectionalLight('#fdf3e6',1.1);fill.position.set(-2,.4,6);sc.add(fill);const rim=new THREE.DirectionalLight('#f4ead8',2.6);rim.position.set(3,2,-4);sc.add(rim);
function tex(draw,w=1024,h=512){const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);const t=new THREE.CanvasTexture(c);t.wrapS=THREE.RepeatWrapping;return t}
const shade=tex((g,w,h)=>{const q=g.createRadialGradient(w/2,h/2,0,w/2,h/2,w/2);q.addColorStop(0,'rgba(0,0,0,.8)');q.addColorStop(.55,'rgba(0,0,0,.45)');q.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=q;g.fillRect(0,0,w,h)},256,256);
const floor=new THREE.Mesh(new THREE.PlaneGeometry(3.6,3.6),new THREE.MeshBasicMaterial({map:shade,transparent:true,depthWrite:false}));floor.rotation.x=-Math.PI/2;sc.add(floor);
const SH=[
 {h:.88,s:1,base:.14,col:'#c9a67c',o:[[.42,.02],[.68,.08],[.9,.26],[1,.52],[.99,.72],[.965,.88]]},
 {h:.82,s:1.04,base:.13,col:'#f0dcbc',o:[[.44,.02],[.7,.09],[.9,.27],[.985,.52],[1,.74],[1,.88]]},
 {h:.92,s:.96,base:.13,col:'#ffd9a4',o:[[.4,.02],[.64,.07],[.86,.26],[.965,.52],[.995,.74],[1,.9]]},
 {h:1.08,s:.95,base:.1,col:'#e6cfa8',o:[[.38,.015],[.64,.07],[.87,.23],[.99,.46],[1.015,.68],[.975,.86]]},
 {h:.6,s:1.12,base:.1,col:'#e6cfa8',o:[[.45,.015],[.68,.065],[.85,.18],[.95,.33],[.99,.46],[1,.55]]},
 {h:.74,s:1.03,base:.11,col:'#f2e3b4',o:[[.36,.015],[.52,.06],[.7,.2],[.85,.38],[.94,.55],[1,.69]]},
{h:1.36,s:.86,base:.5,col:'#e8cd8a',o:[[.6,.015],[.59,.08],[.52,.3],[.51,.37],[.74,.46],[.96,.62],[1.06,.84],[1.07,1.02],[1.03,1.2],[1,1.3]]}];
const bowlG = new THREE.Group();
sc.add(bowlG);
function build(i){const {h,s,base,o}=SH[i],top=o[o.length-1][0];
 const out=new THREE.SplineCurve([...o,[top,h]].map(p=>V(...p))).getPoints(110);
 const lip=new THREE.SplineCurve([V(top,h),V(top+.008,h+.04),V(top-.03,h+.065),V(top-.07,h+.04),V(top-.075,h)]).getPoints(20);
 // parete interna: segue l'esterno, sopra il fondo
 const wall=o.filter(p=>p[1]>base+.06&&p[0]-.08>.3).map(([r,y])=>V(r-.075,y));
 const inner=new THREE.SplineCurve([V(top-.075,h),...wall.reverse(),V(wall[wall.length-1].x*.72,base+.035),V(.001,base)]).getPoints(90);
 // una finitura per campana, ricavata dalle foto: tinta, opacità, rilievo, luce, bordo, interno
 const F = [
  { tint: "#eaddcc", r: 0.46, bm: 5, env: 0.75, lip: "#d6a566", inner: "#6e4c2a", skin: "ultabati" },
  { tint: "#fff1dc", r: 0.3, bm: 9, env: 1.15, lip: "#d9bd94", inner: "#8d7455", skin: "jambati" },
  { tint: "#ffe6cc", r: 0.13, bm: 0.3, env: 1.25, lip: "#ffc078", inner: "#b56a30", skin: "lingam" },
  { tint: "#ffffff", r: 0.46, bm: 0.8, env: 0.95, lip: "#b9a264", inner: "#ffffff", aged: ["#a58c50", "#4a3b18", "#c9b477"], thin: true, lines: [0.86, 0.765, 0.735] },
  { tint: "#ffffff", r: 0.4, bm: 1.6, env: 1.0, lip: "#c4ac84", inner: "#ffffff", aged: ["#b39873", "#4a3a28", "#e6d2ac"], lines: [0.84, 0.8, 0.76], thin: true },
  { tint: "#ffffff", r: 0.3, bm: 0.9, env: 1.1, lip: "#cdbb7a", inner: "#ffffff", aged: ["#b7a262", "#55471f", "#e8d996"], lines: [0.8], thin: true },
  { tint: "#ffffff", r: 0.3, bm: 0.5, env: 1.15, lip: "#c9b064", inner: "#b9a05c", aged: ["#bfa355", "#5a4618", "#ecd78e"], lines: [0.93, 0.905, 0.88], thin: true },
 ][i];
 const m = (color, roughness, map = null, bm = 0) =>
  new THREE.MeshPhysicalMaterial({ color, map, metalness: 0.92, roughness, bumpMap: bm ? map : null, bumpScale: bm, envMapIntensity: F.env, clearcoat: roughness < 0.3 ? 0.6 : 0.15, clearcoatRoughness: 0.22, side: THREE.DoubleSide });
 const g = new THREE.Group();
 const worn = F.aged ? patina(BOWLS[i].id, ...F.aged) : null;
 g.add(new THREE.Mesh(new THREE.LatheGeometry([V(0.001, o[0][1]), ...out], 192), m(F.tint, F.r, worn ?? skin(F.skin), F.bm)));
 const lm = m(F.lip, Math.max(0.12, F.r - 0.2));
 const rimShape = F.thin ? lip.map((p) => V(top - (top - p.x) * 0.9, h + (p.y - h) * 0.55)) : lip;
 g.add(new THREE.Mesh(new THREE.LatheGeometry(rimShape, 128), lm));
 const insideGeo = new THREE.LatheGeometry(inner, 192);
 const pos = insideGeo.attributes.position, uv = insideGeo.attributes.uv;
 for (let v = 0; v < pos.count; v++) {
  const x = pos.getX(v), z = pos.getZ(v), r = Math.hypot(x, z) || 1;
  // proiezione dall'alto, con la parete "srotolata": niente raggiera sul fondo
  const k = ((r + Math.max(0, pos.getY(v) - base) * 0.8) / r) * 0.34;
  uv.setXY(v, x * k + 0.5, z * k + 0.5);
 }
 const [kind, tone] = [
  ["battuto", "#705a40"], ["battuto", "#cdbf9c"], ["tornito", "#cf8254"], ["battuto", "#ab8a60"],
  ["battuto", "#d8b868"], ["battuto", "#c0977c"], ["battuto", "#9a9660"],
 ][i];
 const look = interior(kind);
 const inside = new THREE.Mesh(insideGeo, new THREE.MeshPhysicalMaterial({ color: tone, map: look.map, bumpMap: look.bump, bumpScale: look.bs, metalness: 0.95, roughness: look.rough, envMapIntensity: F.env, side: THREE.DoubleSide }));
 inside.userData = { rest: pos.array.slice(), edge: top - 0.075 };
 g.add(inside);
 if (F.ring) {
  // cerchietto inciso al centro del fondo
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.004, 6, 90), new THREE.MeshStandardMaterial({ color: "#5c4a22", metalness: 0.9, roughness: 0.5 }));
  ring.rotation.x = Math.PI / 2;
  ring.position.y = base + 0.012;
  g.add(ring);
 }
 const band = (y, t) => {
  const r = out.reduce((a, p) => (Math.abs(p.y - y) < Math.abs(a.y - y) ? p : a)).x;
  const q = new THREE.Mesh(new THREE.TorusGeometry(r + 0.002, t, 8, 160), lm);
  q.rotation.x = Math.PI / 2;
  q.position.y = y;
  g.add(q);
 };
 if (F.dots) {
  // riga punteggiata incisa sotto il bordo, come sulle campane antiche
  const dot = new THREE.SphereGeometry(0.006, 6, 4), silver = m("#e8e4d4", 0.3);
  const r = out.reduce((a, p) => (Math.abs(p.y - h * 0.74) < Math.abs(a.y - h * 0.74) ? p : a)).x;
  const marks = new THREE.InstancedMesh(dot, silver, 190), at = new THREE.Matrix4();
  for (let n = 0; n < 190; n++) {
   const a = (n / 190) * Math.PI * 2;
   marks.setMatrixAt(n, at.makeTranslation(Math.cos(a) * r, h * 0.74, Math.sin(a) * r));
  }
  g.add(marks);
 }
 if (F.lines) {
  const groove = m("#3b2f17", 0.45);
  for (const y of F.lines) {
   const r = out.reduce((a, p) => (Math.abs(p.y - h * y) < Math.abs(a.y - h * y) ? p : a)).x;
   const q = new THREE.Mesh(new THREE.TorusGeometry(r + 0.001, 0.0028, 6, 180), groove);
   q.rotation.x = Math.PI / 2;
   q.position.y = h * y;
   g.add(q);
  }
 } else {
  band(h * 0.9, 0.006);
  band(h * 0.72, 0.006);
 }
 if (i === 0) {
  const p = out.filter((p) => p.y > h * 0.72);
  g.add(new THREE.Mesh(new THREE.LatheGeometry(p.map((q) => V(q.x + 0.004, q.y)), 128), lm));
 }
 g.scale.setScalar(s);return{g,h:h*s,r:top*s}}
const mallet=new THREE.Group();sc.add(mallet);
{const wood=new THREE.MeshPhysicalMaterial({color:'#5a2d14',roughness:.62,clearcoat:.08}),felt=new THREE.MeshPhysicalMaterial({color:'#d40000',roughness:1,envMapIntensity:.2,sheen:.4,sheenColor:'#ff2a1c'});
const c=(r1,r2,l,mat,y)=>{const m=new THREE.Mesh(new THREE.CylinderGeometry(r1,r2,l,40),mat);m.position.y=y;mallet.add(m);return m};
c(.085,.085,.7,felt,-.05);{const grain=document.createElement('canvas');grain.width=128;grain.height=512;const gg=grain.getContext('2d');gg.fillStyle='#5b2c14';gg.fillRect(0,0,128,512);for(let i=0;i<220;i++){const x=Math.random()*128,w=.6+Math.random()*2.4;gg.fillStyle=Math.random()>.5?'rgba(255,190,130,.10)':'rgba(25,8,0,.22)';gg.fillRect(x,0,w,512)}for(let i=0;i<40;i++){const x=Math.random()*128,y=Math.random()*512;gg.strokeStyle='rgba(20,6,0,.25)';gg.lineWidth=1;gg.beginPath();gg.ellipse(x,y,2+Math.random()*3,10+Math.random()*26,0,0,7);gg.stroke()}for(let i=0;i<44;i++){const x=Math.random()*128,y=Math.random()*512,r=6+Math.random()*22;const gr=gg.createRadialGradient(x,y,0,x,y,r);const pale=Math.random()>.45;gr.addColorStop(0,pale?'rgba(226,176,122,.6)':'rgba(16,6,0,.62)');gr.addColorStop(1,'rgba(0,0,0,0)');gg.fillStyle=gr;gg.fillRect(x-r,y-r,r*2,r*2)}for(let i=0;i<70;i++){const x=Math.random()*128,y=Math.random()*512,l=8+Math.random()*40;gg.strokeStyle=Math.random()>.5?'rgba(230,180,130,.35)':'rgba(10,3,0,.4)';gg.lineWidth=.6;gg.beginPath();gg.moveTo(x,y);gg.lineTo(x+(Math.random()-.5)*6,y+l);gg.stroke()}gg.fillStyle='rgba(12,5,0,.55)';gg.fillRect(0,470,128,42);const gt=new THREE.CanvasTexture(grain);gt.colorSpace=THREE.SRGBColorSpace;gt.wrapS=THREE.RepeatWrapping;gt.repeat.set(3,1);wood.map=gt;wood.color.set('#ffffff');wood.roughness=.9;wood.clearcoat=0;wood.envMapIntensity=.25;wood.metalness=0;wood.needsUpdate=true}{const fc=document.createElement('canvas');fc.width=fc.height=128;const fg=fc.getContext('2d');fg.fillStyle='#d2c6c6';fg.fillRect(0,0,128,128);for(let i=0;i<60;i++){const x=Math.random()*128,y=Math.random()*128,r=6+Math.random()*24;const gr=fg.createRadialGradient(x,y,0,x,y,r);gr.addColorStop(0,Math.random()>.5?'rgba(60,30,30,.6)':'rgba(255,235,225,.5)');gr.addColorStop(1,'rgba(0,0,0,0)');fg.fillStyle=gr;fg.fillRect(x-r,y-r,r*2,r*2)}for(let i=0;i<220;i++){const x=Math.random()*128,y=Math.random()*128;fg.strokeStyle='rgba(30,10,10,.32)';fg.lineWidth=.7;fg.beginPath();fg.moveTo(x,y);fg.lineTo(x+(Math.random()-.5)*20,y+(Math.random()-.5)*4);fg.stroke()}const ft=new THREE.CanvasTexture(fc);ft.colorSpace=THREE.SRGBColorSpace;ft.wrapS=ft.wrapT=THREE.RepeatWrapping;felt.map=ft;felt.needsUpdate=true}
const prof=[[.078,.3],[.082,.33],[.07,.35],[.086,.38],[.088,.405],[.074,.425],[.087,.445],[.085,.47],[.07,.5],[.066,.53],[.071,.58],[.072,1.02],[.07,1.05],[.058,1.065],[0,1.065]].map(q=>new THREE.Vector2(q[0],q[1]));
const handle=new THREE.Mesh(new THREE.LatheGeometry(prof,56),wood);mallet.add(handle);
}
return { rd, sc, cam, bowlG, mallet, build };
}

let thumbs: string[] | null = null;
/** Miniature delle sette campane, rese dallo stesso 3D. */
export function useBowlThumbs() {
  const [list, setList] = useState<string[]>([]);
  useEffect(() => {
    let active = true;
    const render = async () => {
    if (!thumbs) {
      try {
        const canvas = document.createElement("canvas");
        const { rd, sc, cam, bowlG, mallet, build } = createScene(canvas);
        rd.setPixelRatio(1);
        rd.setSize(220, 150, false);
        mallet.visible = false;
        BOWLS.forEach((_, i) => build(i));
        await Promise.all(pending);
        thumbs = BOWLS.map((_, i) => {
          const b = build(i);
          bowlG.clear();
          bowlG.add(b.g);
          const dist = 4.9;
          cam.position.set(0, b.h * 0.5 + Math.sin(0.52) * dist, Math.cos(0.52) * dist);
          cam.lookAt(0, b.h * 0.5, 0);
          cam.aspect = 220 / 150;
          cam.updateProjectionMatrix();
          rd.render(sc, cam);
          return canvas.toDataURL();
        });
        rd.dispose();
        rd.forceContextLoss();
      } catch {
        thumbs = [];
      }
    }
    if (active) setList(thumbs);
    };
    void render();
    return () => {
      active = false;
    };
  }, []);
  return list;
}

let topThumbs: string[] | null = null;
/** Le sette campane viste dall'alto, rese dallo stesso 3D: ognuna riempie il quadro allo stesso modo, così le immagini hanno tutte la stessa dimensione. */
export function useTopThumbs() {
  const [list, setList] = useState<string[]>([]);
  useEffect(() => {
    let active = true;
    const render = async () => {
      if (!topThumbs) {
        try {
          const canvas = document.createElement("canvas");
          const { rd, sc, cam, bowlG, mallet, build } = createScene(canvas);
          rd.setPixelRatio(1);
          rd.setSize(320, 320, false);
          mallet.visible = false;
          BOWLS.forEach((_, i) => build(i));
          await Promise.all(pending);
          topThumbs = BOWLS.map((_, i) => {
            const b = build(i);
            bowlG.clear();
            bowlG.add(b.g);
            const dist = Math.max(1.2, b.r * 1.12) / Math.tan((14 * Math.PI) / 180) + b.h * 0.4;
            cam.position.set(0, dist, 0.001);
            cam.lookAt(0, b.h * 0.4, 0);
            cam.aspect = 1;
            cam.updateProjectionMatrix();
            rd.render(sc, cam);
            return canvas.toDataURL();
          });
          rd.dispose();
          rd.forceContextLoss();
        } catch {
          topThumbs = [];
        }
      }
      if (active) setList(topThumbs);
    };
    void render();
    return () => {
      active = false;
    };
  }, []);
  return list;
}

const art = new Map<string, string>();
/** Illustrazioni delle schede: le campane di ogni percorso o brano, rese insieme. */
export function useGroupArt(groups: BowlId[][]) {
  const key = groups.map((group) => group.join("+")).join("|");
  const [, setReady] = useState(0);
  useEffect(() => {
    let active = true;
    const render = async () => {
      const missing = [...new Set(key.split("|"))].filter((id) => id && !art.has(id));
      if (!missing.length) return;
      try {
        const canvas = document.createElement("canvas");
        const { rd, sc, cam, bowlG, mallet, build } = createScene(canvas);
        rd.setPixelRatio(1);
        rd.setSize(320, 260, false);
        mallet.visible = false;
        BOWLS.forEach((_, i) => build(i));
        await Promise.all(pending);
        // davanti al centro la prima, le altre due più indietro ai lati
        // [verso x, verso z, scala]: la distanza dal centro dipende dai raggi, così non si compenetrano
        const spots = [[0, 0, 1], [-0.64, -0.77, 0.86], [0.64, -0.77, 0.8]];
        for (const id of missing) {
          bowlG.clear();
          let front = 0, width = 0;
          id.split("+").forEach((bowlId, n) => {
            const b = build(BOWLS.findIndex((item) => item.id === bowlId));
            const [x, z, s] = spots[n];
            const radius = b.r * s * 1.07;
            if (n === 0) front = radius;
            const gap = n === 0 ? 0 : front + radius + 0.06;
            b.g.position.set(x * gap, 0, 0.7 + z * gap);
            b.g.scale.multiplyScalar(s);
            bowlG.add(b.g);
            width = Math.max(width, Math.abs(x * gap) + radius);
          });
          cam.aspect = 320 / 260;
          const dist = Math.max(6.6, width / 0.3);
          cam.position.set(0, 0.35 + dist * 0.42, dist * 0.9);
          cam.lookAt(0, 0.35, 0);
          cam.updateProjectionMatrix();
          rd.render(sc, cam);
          art.set(id, canvas.toDataURL());
        }
        rd.dispose();
        rd.forceContextLoss();
      } catch {
        /* senza 3D le schede restano senza illustrazione */
      }
      if (active) setReady((n) => n + 1);
    };
    void render();
    return () => {
      active = false;
    };
  }, [key]);
  return groups.map((group) => art.get(group.join("+")));
}

export function Stage3D(props: {
  bowl: BowlId;
  hits: number;
  mallet: boolean;
  malletKind: MalletKind;
  water: boolean;
  /** Cresce a ogni richiesta di colpo dall'esterno (icona della campana). */
  request: number;
  angleRef: { current: number };
  onStrike: (level: number, part: StrikePart) => void;
  onRubStart: () => void;
  onRub: (speed: number, angle: number, pressure: number) => void;
  onRubEnd: () => void;
  onDamp: () => void;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  // senza 3D (memoria scarsa, grafica disattivata, contesto perso) resta la foto della campana
  const [flat, setFlat] = useState(false);
  const live = useRef(props);
  live.current = props;

  useEffect(() => {
    const cv = canvasRef.current;
    if (!cv) return;
    let three;
    try {
      three = createScene(cv);
    } catch {
      setFlat(true);
      return;
    }
    const { rd, sc, cam, bowlG, mallet, build } = three;
    let H = 0.7, RM = 1, cur = "", size = "";
    let az = 0, el = 0.52, zoom = 1, hitT = -9, hitV = 0, seenHits = live.current.hits, ownHit = false;
    let dressed = "", lastFrame = 0;
    let seenRequest = live.current.request;
    const built = new Map();
    // acqua limpida, solo su richiesta: disco largo quanto l'interno alla quota del pelo libero
    // acqua limpida e leggera: un velo appena azzurro, più i riflessi sommati sopra (senza passaggi grafici extra)
    const waterMaterial = new THREE.MeshBasicMaterial({ color: "#1c2a2c", transparent: true, opacity: 0.22, depthWrite: false });
    const glintMaterial = new THREE.MeshStandardMaterial({ color: "#000000", metalness: 0, roughness: 0.04, envMapIntensity: 7, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false });
    let water = null, waterRest = null, waterRadius = 1, loud = 0;
    // gocce che saltano dai quattro ventri della vibrazione
    const DROPS = 140;
    const dropPos = new Float32Array(DROPS * 3), dropSpeed = new Float32Array(DROPS * 3);
    const dropGeo = new THREE.BufferGeometry();
    dropGeo.setAttribute("position", new THREE.BufferAttribute(dropPos, 3));
    const drops = new THREE.Points(dropGeo, new THREE.PointsMaterial({ color: "#d8ecf0", size: 0.03, transparent: true, opacity: 0.9, depthWrite: false }));
    drops.frustumCulled = false;
    sc.add(drops);
    dropPos.fill(-50);
    function splash(strength, dt) {
      const surface = water.position.y, radius = waterRadius * water.scale.x;
      let spawn = strength > 0.3 ? Math.round((strength - 0.3) * 9) : 0;
      for (let n = 0; n < DROPS; n++) {
        const o = n * 3;
        if (dropPos[o + 1] > surface - 0.001) {
          dropSpeed[o + 1] -= 3.2 * dt;
          for (let a = 0; a < 3; a++) dropPos[o + a] += dropSpeed[o + a] * dt;
        } else if (spawn > 0) {
          spawn -= 1;
          const angle = Math.floor(Math.random() * 4) * (Math.PI / 2) + (Math.random() - 0.5) * 0.5;
          const r = radius * (0.78 + Math.random() * 0.16);
          dropPos.set([Math.cos(angle) * r, surface, Math.sin(angle) * r], o);
          dropSpeed.set([-Math.cos(angle) * 0.18 * Math.random(), (0.35 + Math.random() * 0.55) * strength, -Math.sin(angle) * 0.18 * Math.random()], o);
        } else dropPos[o + 1] = -50;
      }
      dropGeo.attributes.position.needsUpdate = true;
    }
    function fillWater(group) {
      water?.geometry.dispose();
      water = null;
      const inside = group.g.children.find((o) => o.userData.rest);
      if (!inside) return;
      const rest = inside.userData.rest;
      let low = Infinity, high = -Infinity;
      for (let v = 1; v < rest.length; v += 3) {
        low = Math.min(low, rest[v]);
        high = Math.max(high, rest[v]);
      }
      const level = low + (high - low) * 0.6;
      // raggio della parete interna alla quota dell'acqua
      let radius = 0, gap = Infinity;
      for (let v = 0; v < rest.length; v += 3) {
        const d = Math.abs(rest[v + 1] - level);
        if (d < gap) {
          gap = d;
          radius = Math.hypot(rest[v], rest[v + 2]);
        }
      }
      waterRadius = radius;
      const disc = new THREE.RingGeometry(0.001, radius * 0.995, 160, 56);
      waterRest = disc.attributes.position.array.slice();
      water = new THREE.Mesh(disc, waterMaterial);
      water.rotation.x = -Math.PI / 2;
      water.position.y = level * group.g.scale.y;
      water.scale.set(group.g.scale.x, group.g.scale.x, 1);
      water.add(new THREE.Mesh(disc, glintMaterial));
      bowlG.add(water);
    }
    let lean = 0, gap = 0.06, swing = null, rubbing = false, speed = 0, lastMove = 0;


    function setBowl(id) {
      cur = id;
      const i = BOWLS.findIndex((b) => b.id === id);
      // ogni campana si costruisce una volta sola: il cambio non blocca più lo schermo
      bowlG.clear();
      let b = built.get(id);
      if (!b) built.set(id, (b = build(i)));
      H = b.h;
      RM = b.r;
      bowlG.add(b.g);
      fillWater(b);
      // l'acqua segue solo il suono di questa campana: se non l'hai toccata resta ferma, se risuona ancora si muove
      loud = 0;
      hitV = 0;
      size = "";
    }
    // la testa del battente cambia materiale: legno lucido, feltro rosso, lana chiara
    function dressMallet(kind) {
      paintMallet(mallet, kind);
      dressed = kind;
    }
    function place() {
      const angle = live.current.angleRef.current;
      // sfregando, il manico segue l'inclinazione del fianco: la cima si china verso la campana come la parete
      lean += ((rubbing ? -0.34 : 0) - lean) * 0.12;
      poseMallet(mallet, angle, RM, H, gap, lean, dressed === "morbido");
    }
    function fit() {
      const w = cv.clientWidth, h = cv.clientHeight, a = w / h;
      size = `${w}x${h}`;
      rd.setSize(w, h, false);
      const dist = (a < 1 ? 5.4 / Math.max(0.62, a) : 5.4) / zoom;
      cam.position.set(Math.sin(az) * Math.cos(el) * dist, H * 0.5 + Math.sin(el) * dist, Math.cos(az) * Math.cos(el) * dist);
      cam.lookAt(0, H * 0.72, 0);
      cam.aspect = a;
      cam.updateProjectionMatrix();
    }
    const now = () => performance.now() / 1000;
    function ring(level) {
      hitT = now();
      hitV = level;
    }

    rd.setAnimationLoop(() => {
      const p = live.current, t = now(), w = cv.clientWidth, h = cv.clientHeight;
      if (!w || !h) return;
      if (cur !== p.bowl) setBowl(p.bowl);
      if (size !== `${w}x${h}`) fit();
      if (p.request !== seenRequest) {
        seenRequest = p.request;
        // rincorsa completa: il suono parte quando il battente tocca il bordo
        if (p.mallet) swing = { t, done: false, level: 0.8, part: "pancia" };
        else {
          ownHit = true;
          ring(0.8);
          p.onStrike(0.8, "pancia");
        }
      }
      if (p.hits !== seenHits) {
        seenHits = p.hits;
        // colpi da tastiera, miniature o percorsi: il suono è già partito, il battente tocca subito
        if (ownHit) ownHit = false;
        else {
          ring(0.8);
          swing = { t: t - 0.4, done: true };
        }
      }
      if (swing) {
        const k = t - swing.t;
        // gesto più lento e naturale: carica 0,24 s, affondo 0,16 s, rimbalzo 0,6 s
        if (k < 0.24) gap = 0.06 + 0.34 * Math.sin((k / 0.24) * (Math.PI / 2));
        else if (k < 0.4) gap = 0.4 * (1 - ((k - 0.24) / 0.16) ** 2);
        else {
          if (!swing.done) {
            swing.done = true;
            ownHit = true;
            ring(swing.level);
            p.onStrike(swing.level, swing.part);
          }
          gap = Math.max(0, 0.13 * Math.sin(Math.min(1, (k - 0.4) / 0.6) * Math.PI * 0.6));
          if (k > 1.3) swing = null;
        }
      } else gap += ((rubbing ? 0 : 0.06) - gap) * 0.15;
      mallet.visible = p.mallet;
      if (dressed !== p.malletKind) dressMallet(p.malletKind);
      place();
      if (rubbing) {
        if (performance.now() - lastMove > 80) speed *= 0.9;
        p.onRub(speed, p.angleRef.current, 0.5);
      }
      const k = t - hitT, energy = Math.exp(-k * 0.9) * hitV;
            // onde che corrono dal bordo verso il fondo, finché la campana vibra
      // acqua e vibrazione sono la risposta al colpo: si muovono anche con le animazioni di sistema ridotte
      const shake = Math.min(1, energy + (rubbing ? 0.6 : 0));
      if (water) {
        water.visible = p.water;
        // segue il suono reale: sale subito al colpo, cala con la risonanza
        // radice: anche la coda debole del suono resta visibile
        // curva più larga: anche la coda debole della risonanza muove ancora l'acqua
        const heard = Math.max(bowlLevel(cur) ** 0.35, rubbing ? 0.8 : 0);
        loud += (heard - loud) * (heard > loud ? 0.5 : 0.04);
        drops.visible = p.water;
        if (p.water) {
          const position = water.geometry.attributes.position;
          for (let v = 0; v < position.count; v++) {
            const x = waterRest[v * 3], y = waterRest[v * 3 + 1];
            const r = Math.hypot(x, y) / waterRadius, angle = Math.atan2(y, x);
            const edge = Math.min(1, (1 - r) * 8);
            const lobes = Math.cos(angle * 4) * r ** 3 * Math.sin(t * 23);
            const ripples = Math.sin(r * 34 - t * 17) * (1 - r * 0.5);
            const fine = Math.sin(r * 55 + angle * 8) * Math.sin(t * 31) * r * r;
            // vibrazione fitta che nasce dalle pareti, dove il metallo si muove nei quattro ventri
            const buzz = Math.sin(r * 52 - t * 38) * Math.abs(Math.cos(angle * 2)) * r ** 4 + Math.sin(angle * 28) * Math.sin(t * 44) * r ** 8;
            const wave = 3.2 * loud * edge * (0.05 * lobes + 0.024 * Math.sin(r * 24 - t * 13) * (1 - r * 0.4) + 0.006 * ripples + 0.014 * buzz + 0.006 * fine);
            position.array[v * 3 + 2] = 0.002 * Math.sin(r * 12 - t * 2) + wave;
          }
          position.needsUpdate = true;
          water.geometry.computeVertexNormals();
          splash(loud, Math.min(0.05, t - lastFrame));
        }
      } else drops.visible = false;
      lastFrame = t;

      bowlG.traverse((o) => {
        const rest = o.userData.rest;
        // il metallo non ondeggia: la superficie si muove solo quando c'è l'acqua
        const amp = p.water ? shake : 0;
        if (rest && (amp > 0.01 || o.userData.moved)) {
          const position = o.geometry.attributes.position, edge = o.userData.edge;
          for (let v = 0; v < position.count; v++) {
            const x = rest[v * 3], z = rest[v * 3 + 2], r = Math.hypot(x, z), a = Math.atan2(z, x);
            const wave = Math.sin(r * 30 + t * 16) * (0.35 + 0.65 * Math.abs(Math.cos(a * 2))) * Math.max(0, Math.min(1, (edge - r) * 6));
            position.array[v * 3 + 1] = rest[v * 3 + 1] + (amp > 0.01 ? amp * 0.018 * wave : 0);
          }
          position.needsUpdate = true;
          o.geometry.computeVertexNormals();
          o.userData.moved = amp > 0.01;
        }
      });
      rd.render(sc, cam);
    });

    // trascinare la campana = sfregare; lo sfondo = ruotare; rotella o due dita = zoom
    const ray = new THREE.Raycaster();
    const aim = (e) => {
      const r = cv.getBoundingClientRect();
      ray.setFromCamera(new THREE.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1), cam);
    };
    const angleAt = (e) => {
      aim(e);
      const q = ray.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0, 1, 0), -H), new THREE.Vector3());
      return q ? Math.atan2(q.z, q.x) : live.current.angleRef.current;
    };
    const pick = (e) => {
      aim(e);
      const hit = ray.intersectObject(bowlG, true).find((x) => x.object !== water && x.object.parent !== water);
      if (!hit) return null;
      lastHeight = hit.point.y / H;
      return hit.point.y > H * 0.86 ? "bordo" : hit.point.y < H * 0.3 ? "fondo" : "pancia";
    };
    // forza del colpo: la pressione vera se il dispositivo la dà, altrimenti il punto toccato (bordo forte, fianco basso piano)
    let lastHeight = 0.7, hitLevel = 0.75, peak = 0;
    const levelFor = (e) => {
      const f = Math.max(touchForce(e) ?? 0, peak);
      if (f > 0) return Math.max(0.15, f);
      const k = Math.min(1, Math.max(0, (lastHeight - 0.2) / 0.7));
      return 0.28 + 0.72 * k;
    };
    const pts = new Map();
    let mode = null, part = "pancia", px = 0, py = 0, pinch = 0, moved = 0, dampTimer = 0;
    const clamp = (z) => Math.min(1.8, Math.max(0.7, z));
    const stopRubbing = () => {
      if (!rubbing) return;
      rubbing = false;
      live.current.onRubEnd();
    };
    const distance = () => {
      const [a, b] = [...pts.values()];
      return Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY);
    };
    const down = (e) => {
      if (e.pointerType === "mouse" && e.button !== 0) return;
      pts.set(e.pointerId, e);
      cv.setPointerCapture(e.pointerId);
      window.clearTimeout(dampTimer);
      if (pts.size === 2) {
        stopRubbing();
        pinch = distance();
        mode = "zoom";
        return;
      }
      const found = pick(e);
      px = e.clientX;
      py = e.clientY;
      moved = 0;
      if (found) {
        part = found;
        peak = 0;
        hitLevel = levelFor(e);
        mode = "bowl";
        live.current.angleRef.current = angleAt(e);
        dampTimer = window.setTimeout(() => {
          if (mode === "bowl" && moved <= 14) {
            mode = "damped";
            live.current.onDamp();
          }
        }, 420);
      } else mode = "spin";
    };
    const move = (e) => {
      if (!pts.has(e.pointerId)) return;
      pts.set(e.pointerId, e);
      if (mode === "bowl") peak = Math.max(peak, touchForce(e) ?? 0);
      if (mode === "zoom") {
        if (pts.size < 2) return;
        const d = distance();
        zoom = clamp((zoom * d) / pinch);
        pinch = d;
        size = "";
        return;
      }
      const dx = e.clientX - px, dy = e.clientY - py;
      px = e.clientX;
      py = e.clientY;
      if (mode === "spin") {
        az -= dx * 0.008;
        el = Math.min(1.25, Math.max(0.12, el + dy * 0.006));
        size = "";
        return;
      }
      if (mode !== "bowl") return;
      const ref = live.current.angleRef;
      const a = angleAt(e), dth = Math.abs(Math.atan2(Math.sin(a - ref.current), Math.cos(a - ref.current)));
      const t = performance.now(), dt = Math.max(0.008, (t - lastMove) / 1000);
      ref.current = a;
      lastMove = t;
      moved += Math.hypot(dx, dy);
      speed = speed * 0.7 + (dth / dt) * 0.3;
      if (!rubbing && moved > 14) {
        rubbing = true;
        live.current.onRubStart();
      }
    };
    const up = (e) => {
      if (!pts.delete(e.pointerId)) return;
      window.clearTimeout(dampTimer);
      if (mode === "bowl") {
        peak = Math.max(peak, touchForce(e) ?? 0);
        if (e.type === "pointerup") hitLevel = levelFor(e);
        if (rubbing) stopRubbing();
        else if (e.type === "pointerup") {
          const level = hitLevel;
          if (live.current.mallet) swing = { t: now(), done: false, level, part };
          else {
            ownHit = true;
            ring(level);
            live.current.onStrike(level, part);
          }
        }
      }
      if (!pts.size) mode = null;
    };
    const wheel = (e) => {
      e.preventDefault();
      zoom = clamp(zoom * (e.deltaY < 0 ? 1.08 : 1 / 1.08));
      size = "";
    };
    const lost = (e) => {
      e.preventDefault();
      setFlat(true);
    };
    const restored = () => setFlat(false);
    cv.addEventListener("webglcontextlost", lost);
    cv.addEventListener("webglcontextrestored", restored);
    cv.addEventListener("pointerdown", down);
    cv.addEventListener("pointermove", move);
    cv.addEventListener("pointerup", up);
    cv.addEventListener("pointercancel", up);
    cv.addEventListener("wheel", wheel, { passive: false });
    return () => {
      window.clearTimeout(dampTimer);
      stopRubbing();
      cv.removeEventListener("webglcontextlost", lost);
      cv.removeEventListener("webglcontextrestored", restored);
      cv.removeEventListener("pointerdown", down);
      cv.removeEventListener("pointermove", move);
      cv.removeEventListener("pointerup", up);
      cv.removeEventListener("pointercancel", up);
      cv.removeEventListener("wheel", wheel);
rd.setAnimationLoop(null);
      water?.geometry.dispose();
      waterMaterial.dispose();
      glintMaterial.dispose();
      dropGeo.dispose();
      drops.material.dispose();
      built.forEach((b) => b.g.traverse((o) => { o.geometry?.dispose(); o.material?.dispose(); }));
      rd.dispose();
    };
  }, []);

  return (
    <>
      <canvas ref={canvasRef} className="n-canvas" hidden={flat} role="img" aria-label="Campana: tocca per suonare, scorri per farla cantare, tieni fermo per smorzare" />
      {flat && (
        <button type="button" className="n-flat" aria-label="Suona la campana" onClick={() => props.onStrike(0.8, "pancia")}>
          <img src={asset(`/bowls/${props.bowl}.png`)} alt="" />
        </button>
      )}
    </>
  );
}

/** Il Tavolo: tutte le campane insieme nella stessa scena 3D, in prospettiva, con l'acqua vera dentro. */
export function TableScene(props: {
  filled: boolean;
  lit: Record<string, number>;
  hz: (id: BowlId) => number;
  onStrike: (id: BowlId, level: number, angle: number) => void;
  onSlide: (id: BowlId) => void;
  mallet?: "legno" | "feltro" | "morbido" | null;
  onRubStart?: (id: BowlId) => void;
  onRub?: (speed: number, angle: number, pressure: number) => void;
  onRubEnd?: () => void;
}) {
  const host = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const tip = useRef<HTMLElement | null>(null);
  const tipAt = useRef<((id: string) => void) | null>(null);
  const tipTimer = useRef(0);
  const live = useRef(props);
  live.current = props;
  const pulses = useRef<Record<string, number>>({});
  const seen = useRef<Record<string, number>>({});
  const strikes = useRef<{ id: string; n: number; angle?: number } | null>(null);
  const downAt = useRef(-9999);
  const [broken, setBroken] = useState(false);

  useEffect(() => {
    for (const [id, when] of Object.entries(props.lit)) {
      if (when !== seen.current[id]) {
        seen.current[id] = when;
        pulses.current[id] = 1;
        if (!live.current.mallet || performance.now() - downAt.current > 700) strikes.current = { id, n: (strikes.current?.n ?? 0) + 1 };
        const el = tip.current;
        if (el && tipAt.current) {
          tipAt.current(id);
          el.classList.add("on");
          window.clearTimeout(tipTimer.current);
          tipTimer.current = window.setTimeout(() => el.classList.remove("on"), 1600);
        }
      }
    }
  }, [props.lit]);

  useEffect(() => {
    const cv = canvasRef.current, box = host.current;
    if (!cv || !box) return;
    setBroken(false);
    let three;
    try {
      three = createScene(cv);
    } catch {
      setBroken(true);
      return;
    }
    const { rd, sc, cam, bowlG, mallet, build } = three;
    mallet.visible = false;
    const shadeMap = sc.children.find((o) => o.isMesh && o.geometry.type === "PlaneGeometry" && o.material.map);
    const shadeTex = shadeMap?.material.map;
    if (shadeMap) shadeMap.visible = false;
    const R = 1;
    const tableTex = (() => {
      const c = document.createElement("canvas");
      c.width = c.height = 512;
      const g = c.getContext("2d");
      const q = g.createRadialGradient(256, 256, 0, 256, 256, 256);
      q.addColorStop(0, "#0d0a08");
      q.addColorStop(0.55, "#040302");
      q.addColorStop(1, "#000000");
      g.fillStyle = q;
      g.fillRect(0, 0, 512, 512);
      const tx = new THREE.CanvasTexture(c);
      tx.colorSpace = THREE.SRGBColorSpace;
      return tx;
    })();
    const table = new THREE.Mesh(new THREE.PlaneGeometry(34, 34), new THREE.MeshBasicMaterial({ map: tableTex }));
    table.rotation.x = -Math.PI / 2;
    table.position.y = -0.004;
    sc.add(table);
    const warm = new THREE.PointLight("#ffdcae", 50, 0, 2);
    warm.position.set(0, 6.5, 2.5);
    sc.add(warm);
    const DROPS = 26;
    const waterMaterial = new THREE.MeshBasicMaterial({ color: "#1c2a2c", transparent: true, opacity: 0.22, depthWrite: false });
    const glintMaterial = new THREE.MeshStandardMaterial({ color: "#000000", metalness: 0, roughness: 0.04, envMapIntensity: 7, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false });
    const items = BOWLS.map((bowl, i) => {
      const b = build(i);
      const wrap = new THREE.Group();
      const k = R / b.r;
      wrap.scale.setScalar(k);
      wrap.userData.index = i;
      wrap.add(b.g);
      if (shadeTex) {
        const shadow = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 3.4), new THREE.MeshBasicMaterial({ map: shadeTex, transparent: true, opacity: 1, depthWrite: false }));
        shadow.userData.shadow = true;
        shadow.rotation.x = -Math.PI / 2;
        shadow.position.y = 0.002;
        shadow.scale.setScalar(b.r * 1.25);
        wrap.add(shadow);
      }
      // acqua: un disco alla quota del pelo libero, largo quanto l'interno
      let water = null, rest = null, radius = 1;
      const inside = b.g.children.find((o) => o.userData.rest);
      if (inside) {
        const r0 = inside.userData.rest;
        let low = Infinity, high = -Infinity;
        for (let v = 1; v < r0.length; v += 3) {
          low = Math.min(low, r0[v]);
          high = Math.max(high, r0[v]);
        }
        const level = low + (high - low) * 0.6;
        let gap = Infinity;
        for (let v = 0; v < r0.length; v += 3) {
          const d = Math.abs(r0[v + 1] - level);
          if (d < gap) {
            gap = d;
            radius = Math.hypot(r0[v], r0[v + 2]);
          }
        }
        const disc = new THREE.RingGeometry(0.001, radius * 0.995, 112, 36);
        rest = disc.attributes.position.array.slice();
        water = new THREE.Mesh(disc, waterMaterial);
        water.rotation.x = -Math.PI / 2;
        water.position.y = level * b.g.scale.y;
        water.scale.set(b.g.scale.x, b.g.scale.x, 1);
        water.add(new THREE.Mesh(disc, glintMaterial));
        water.visible = false;
        wrap.add(water);
      }
      bowlG.add(wrap);
      const dropPos = new Float32Array(DROPS * 3), dropSpeed = new Float32Array(DROPS * 3);
      dropPos.fill(-50);
      const dropGeo = new THREE.BufferGeometry();
      dropGeo.setAttribute("position", new THREE.BufferAttribute(dropPos, 3));
      const drops = new THREE.Points(dropGeo, new THREE.PointsMaterial({ color: "#d8ecf0", size: 0.04, transparent: true, opacity: 0.9, depthWrite: false }));
      drops.frustumCulled = false;
      wrap.add(drops);
      return { id: bowl.id, wrap, k, h: b.h, r: b.r, water, rest, radius, loud: 0, flat: true, dropPos, dropSpeed, dropGeo, drops, level: water ? water.position.y : 0, rw: water ? radius * b.g.scale.x : 1 };
    });
    const ray = new THREE.Raycaster();
    const look = new THREE.Vector3();
    let rows = [];
    let w = 1, hgt = 1;
    let az = 0, elv = 0, zoom = 1, baseTilt = 0.9, basePts = [], fitDist = 8;
    let kindPainted = null, swingAt = -9, handled = 0, malletAngle = 0, malletItem = null, holder = null, cur = null;
    let rub = null; // { item, angle, speed, at }: sfregamento in corso

    const layout = () => {
      w = Math.max(1, box.clientWidth);
      hgt = Math.max(1, box.clientHeight);
      rd.setPixelRatio(Math.min(devicePixelRatio, 2));
      rd.setSize(w, hgt, false);
      cam.aspect = w / hgt;
      rows = cam.aspect >= 0.85 ? [[0, 1, 2, 6], [3, 4, 5]] : [[0, 1, 2], [3, 4, 5], [6]];
      const wide = cam.aspect >= 0.85;
      const gapX = 3.0, gapZ = wide ? 3.3 : 3.7;
      rows.forEach((row, r) => {
        row.forEach((index, c) => {
          items[index].wrap.position.set((c - (row.length - 1) / 2) * gapX, 0, (r - (rows.length - 1) / 2) * gapZ);
        });
      });
      baseTilt = wide ? 0.82 : 1.1;
      basePts = [];
      items.forEach((item) => {
        const p = item.wrap.position;
        for (const dx of [-R, R]) for (const dz of [-R, R]) for (const y of [0, item.h * item.k]) basePts.push(new THREE.Vector3(p.x + dx, y, p.z + dz));
      });
      applyView(true);
    };
    // inquadratura mobile come sulla campana singola: trascina sul tavolo per girare, pizzica o ruota la rotella per avvicinare
    const applyView = (refit = false) => {
      const tl = Math.min(1.42, Math.max(0.38, baseTilt + elv));
      const put = (d, a = az, l = tl) => {
        cam.position.set(Math.sin(a) * Math.cos(l) * d, Math.sin(l) * d + 0.3, Math.cos(a) * Math.cos(l) * d);
        look.set(0, 0.3, 0);
        cam.lookAt(look);
        cam.updateProjectionMatrix();
        cam.updateMatrixWorld(true);
      };
      if (refit) {
        // distanza che fa stare tutte le campane nella vista di partenza; girando o inclinando resta la stessa, così non cambia scala
        const fits = (d) => {
          put(d, 0, baseTilt);
          return basePts.every((q) => {
            const n = q.clone().project(cam);
            return Math.abs(n.x) <= 0.99 && Math.abs(n.y) <= 0.97;
          });
        };
        fitDist = 4;
        while (fitDist < 90 && !fits(fitDist)) fitDist += 0.25;
      }
      put(fitDist / zoom);
    };
    tipAt.current = (id) => {
      const item = items.find((x) => x.id === id);
      const el = tip.current;
      if (!item || !el) return;
      const p = item.wrap.position;
      const n = new THREE.Vector3(p.x, item.h * item.k + 0.12, p.z).project(cam);
      el.style.transform = `translate(${((n.x + 1) / 2) * w}px, ${((1 - n.y) / 2) * hgt}px) translate(-50%, -100%)`;
      el.querySelector("strong").textContent = BOWLS.find((x) => x.id === id).name;
      el.querySelector("em").textContent = `${live.current.hz(id)} Hz`;
    };
    const watcher = new ResizeObserver(layout);
    watcher.observe(box);
    layout();

    let raf = 0, last = performance.now();
    const tick = (now) => {
      raf = requestAnimationFrame(tick);
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const t = now / 1000;
      const on = live.current.filled;
      for (const item of items) {
        const pulse = pulses.current[item.id] ?? 0;
        if (pulse > 0) pulses.current[item.id] = Math.max(0, pulse - dt * 2.4);
        const heard = bowlLevel(item.id) ** 0.35;
        item.loud += (heard - item.loud) * (heard > item.loud ? 0.5 : 0.04);
        const { water, rest, radius } = item;
        if (!water) continue;
        water.visible = on;
        item.drops.visible = on;
        if (!on) continue;
        {
          let spawn = item.loud > 0.3 ? Math.round((item.loud - 0.3) * 10) : 0;
          const { dropPos, dropSpeed } = item;
          for (let n = 0; n < DROPS; n++) {
            const o = n * 3;
            if (dropPos[o + 1] > item.level - 0.001) {
              dropSpeed[o + 1] -= 3.2 * dt;
              for (let a = 0; a < 3; a++) dropPos[o + a] += dropSpeed[o + a] * dt;
            } else if (spawn > 0) {
              spawn -= 1;
              const angle = Math.floor(Math.random() * 4) * (Math.PI / 2) + (Math.random() - 0.5) * 0.5;
              const rr = item.rw * (0.78 + Math.random() * 0.16);
              dropPos[o] = Math.cos(angle) * rr;
              dropPos[o + 1] = item.level;
              dropPos[o + 2] = Math.sin(angle) * rr;
              dropSpeed[o] = -Math.cos(angle) * 0.18 * Math.random();
              dropSpeed[o + 1] = (0.35 + Math.random() * 0.55) * item.loud;
              dropSpeed[o + 2] = -Math.sin(angle) * 0.18 * Math.random();
            } else dropPos[o + 1] = -50;
          }
          item.dropGeo.attributes.position.needsUpdate = true;
        }
        if (item.loud < 0.012) {
          if (!item.flat) {
            const position = water.geometry.attributes.position;
            for (let v = 0; v < position.count; v++) position.array[v * 3 + 2] = 0;
            position.needsUpdate = true;
            water.geometry.computeVertexNormals();
            item.flat = true;
          }
          continue;
        }
        item.flat = false;
        const position = water.geometry.attributes.position;
        for (let v = 0; v < position.count; v++) {
          const x = rest[v * 3], y = rest[v * 3 + 1];
          const r = Math.hypot(x, y) / radius, angle = Math.atan2(y, x);
          const edge = Math.min(1, (1 - r) * 8);
          const lobes = Math.cos(angle * 4) * r ** 3 * Math.sin(t * 23);
          const ripples = Math.sin(r * 34 - t * 17) * (1 - r * 0.5);
          const buzz = Math.sin(r * 52 - t * 38) * Math.abs(Math.cos(angle * 2)) * r ** 4;
          position.array[v * 3 + 2] = 4.6 * item.loud * edge * (0.05 * lobes + 0.024 * Math.sin(r * 24 - t * 13) * (1 - r * 0.4) + 0.006 * ripples + 0.014 * buzz);
        }
        position.needsUpdate = true;
        water.geometry.computeVertexNormals();
      }
      // battacchio: scivola dolcemente dalla campana colpita alla prossima e batte dal lato rivolto a chi guarda
      const want = live.current.mallet;
      if (!want) mallet.visible = false;
      else {
        if (kindPainted !== want) {
          paintMallet(mallet, want);
          kindPainted = want;
        }
        if (!holder) {
          holder = new THREE.Group();
          sc.add(holder);
          holder.add(mallet);
        }
        const hit = strikes.current;
        if (hit && hit.n !== handled) {
          handled = hit.n;
          const item = items.find((x) => x.id === hit.id);
          if (item) {
            malletItem = item;
            malletAngle = hit.angle ?? Math.PI / 2 - az + 0.55;
            swingAt = t;
          }
        }
        let gap = 0.06, leanTo = 0, target = malletItem, angleTo = malletAngle;
        if (rub) {
          if (performance.now() - rub.at > 80) rub.speed *= 0.9;
          target = rub.item;
          angleTo = rub.angle;
          gap = 0;
          leanTo = -0.34;
          live.current.onRub?.(rub.speed, rub.angle, 0.5);
        } else if (malletItem) {
          const k = t - swingAt;
          // contatto a 0,1 s dal tocco (il suono parte insieme), poi rimbalzo lento e morbido
          gap = k < 0.1 ? 0.22 * (1 - (k / 0.1) ** 2) : k < 1.5 ? 0.14 * Math.sin(Math.min(1, (k - 0.1) / 0.9) * Math.PI * 0.6) : 0.06;
          gap = Math.max(gap, 0.03);
        }
        if (target) {
          const ease = 1 - Math.exp(-dt * (rub ? 14 : 9));
          if (!cur) cur = { x: target.wrap.position.x, z: target.wrap.position.z, k: target.k, r: target.r, h: target.h, a: angleTo, lean: 0, gap };
          else {
            cur.x += (target.wrap.position.x - cur.x) * ease;
            cur.z += (target.wrap.position.z - cur.z) * ease;
            cur.k += (target.k - cur.k) * ease;
            cur.r += (target.r - cur.r) * ease;
            cur.h += (target.h - cur.h) * ease;
            cur.a += Math.atan2(Math.sin(angleTo - cur.a), Math.cos(angleTo - cur.a)) * ease;
            cur.lean += (leanTo - cur.lean) * (1 - Math.exp(-dt * 8));
            cur.gap += (gap - cur.gap) * (1 - Math.exp(-dt * (rub ? 14 : 18)));
          }
          holder.position.set(cur.x, 0, cur.z);
          holder.scale.setScalar(cur.k);
          mallet.visible = true;
          poseMallet(mallet, cur.a, cur.r, cur.h, cur.gap, cur.lean, want === "morbido");
        }
      }
      rd.render(sc, cam);
    };
    raf = requestAnimationFrame(tick);

    // tocco: quale campana e con che forza (pressione vera, altrimenti il punto toccato: bordo forte, fianco piano)
    const pick = (e) => {
      const rect = cv.getBoundingClientRect();
      ray.setFromCamera(new THREE.Vector2(((e.clientX - rect.left) / rect.width) * 2 - 1, -(((e.clientY - rect.top) / rect.height) * 2 - 1)), cam);
      let best = null;
      for (const item of items) {
        const hit = ray.intersectObject(item.wrap, true).find((x) => x.object !== item.water && x.object.parent !== item.water && !x.object.userData.shadow);
        if (hit && (!best || hit.distance < best.hit.distance)) best = { item, hit };
      }
      if (!best) return null;
      const local = best.item.wrap.worldToLocal(best.hit.point.clone());
      const height = Math.min(1, Math.max(0, (local.y - 0) / best.item.h));
      const force = touchForce(e);
      const level = force != null ? Math.max(0.15, force) : 0.28 + 0.72 * Math.min(1, Math.max(0, (height - 0.2) / 0.7));
      return { id: best.item.id, level, angle: Math.atan2(local.z, local.x) };
    };
    let dragging = false, lastId = null, orbiting = false, ox = 0, oy = 0, pinch = 0, moved = 0, lastX = 0, lastY = 0, lastAng = 0, lastT = 0;
    const angleOn = (e, item) => {
      const r = cv.getBoundingClientRect();
      ray.setFromCamera(new THREE.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, -(((e.clientY - r.top) / r.height) * 2 - 1)), cam);
      const q = ray.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0, 1, 0), -item.h * item.k), new THREE.Vector3());
      return q ? Math.atan2(q.z - item.wrap.position.z, q.x - item.wrap.position.x) : null;
    };
    const endRub = () => {
      if (!rub) return;
      rub = null;
      swingAt = -9;
      live.current.onRubEnd?.();
    };
    const pointers = new Map();
    const span = () => {
      const [a, b] = [...pointers.values()];
      return Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY);
    };
    const down = (e) => {
      pointers.set(e.pointerId, e);
      try {
        cv.setPointerCapture?.(e.pointerId);
      } catch {
        /* puntatore già rilasciato */
      }
      if (pointers.size === 2) {
        dragging = false;
        orbiting = false;
        pinch = span();
        return;
      }
      const hit = pick(e);
      lastId = hit?.id ?? null;
      if (hit) {
        dragging = true;
        moved = 0;
        lastX = e.clientX;
        lastY = e.clientY;
        lastT = performance.now();
        lastAng = hit.angle;
        // con il battacchio il suono parte quando arriva al contatto, non al tocco
        if (live.current.mallet) {
          const h = hit;
          downAt.current = performance.now();
          strikes.current = { id: h.id, n: (strikes.current?.n ?? 0) + 1, angle: h.angle };
          window.setTimeout(() => live.current.onStrike(h.id, h.level, h.angle), 320);
        } else live.current.onStrike(hit.id, hit.level, hit.angle);
      } else {
        orbiting = true;
        ox = e.clientX;
        oy = e.clientY;
      }
    };
    const move = (e) => {
      if (!pointers.has(e.pointerId)) return;
      pointers.set(e.pointerId, e);
      if (pointers.size === 2) {
        const d = span();
        if (pinch > 0) zoom = Math.min(2.4, Math.max(0.7, (zoom * d) / pinch));
        pinch = d;
        applyView();
        return;
      }
      if (orbiting) {
        az -= (e.clientX - ox) * 0.008;
        elv = Math.min(0.5, Math.max(-0.45, elv + (e.clientY - oy) * 0.004));
        ox = e.clientX;
        oy = e.clientY;
        applyView();
        return;
      }
      if (!dragging) return;
      const hit = pick(e);
      if (hit && hit.id === lastId && live.current.mallet && live.current.onRubStart) {
        // sul bordo della stessa campana con il battacchio: si gira attorno e la campana canta
        const item = items.find((x) => x.id === hit.id);
        const a = item ? angleOn(e, item) : null;
        if (item && a !== null) {
          const now = performance.now(), dt = Math.max(0.008, (now - lastT) / 1000);
          const dth = Math.abs(Math.atan2(Math.sin(a - lastAng), Math.cos(a - lastAng)));
          moved += Math.hypot(e.clientX - lastX, e.clientY - lastY);
          lastX = e.clientX;
          lastY = e.clientY;
          lastT = now;
          lastAng = a;
          if (!rub && moved > 14) {
            rub = { item, angle: a, speed: 0, at: now };
            live.current.onRubStart(item.id);
          }
          if (rub) {
            rub.speed = rub.speed * 0.7 + (dth / dt) * 0.3;
            rub.angle = a;
            rub.at = now;
          }
        }
        return;
      }
      if (rub) endRub();
      if (!hit || hit.id === lastId) return;
      lastId = hit.id;
      moved = 0;
      lastX = e.clientX;
      lastY = e.clientY;
      lastT = performance.now();
      live.current.onSlide(hit.id);
    };
    const up = (e) => {
      pointers.delete(e.pointerId);
      endRub();
      if (pointers.size < 2) pinch = 0;
      if (pointers.size === 0) {
        dragging = false;
        orbiting = false;
        lastId = null;
      }
    };
    const wheel = (e) => {
      e.preventDefault();
      zoom = Math.min(2.4, Math.max(0.7, zoom * Math.exp(-e.deltaY * 0.0012)));
      applyView();
    };
    cv.addEventListener("pointerdown", down);
    cv.addEventListener("pointermove", move);
    cv.addEventListener("pointerup", up);
    cv.addEventListener("pointercancel", up);
    cv.addEventListener("wheel", wheel, { passive: false });
    const menu = (e) => e.preventDefault();
    cv.addEventListener("contextmenu", menu);

    return () => {
      cancelAnimationFrame(raf);
      watcher.disconnect();
      cv.removeEventListener("pointerdown", down);
      cv.removeEventListener("pointermove", move);
      cv.removeEventListener("pointerup", up);
      cv.removeEventListener("pointercancel", up);
      cv.removeEventListener("wheel", wheel);
      cv.removeEventListener("contextmenu", menu);
      tableTex.dispose();
      waterMaterial.dispose();
      glintMaterial.dispose();
      items.forEach((item) => item.wrap.traverse((o) => { if (o !== item.water) { o.geometry?.dispose(); o.material?.dispose?.(); } }));
      rd.dispose();
    };
  }, []);

  return (
    <div ref={host} className="tv-stage">
      <canvas ref={canvasRef} className="tv-canvas" role="img" aria-label="Le sette campane sul tavolo, viste in prospettiva: tocca una campana per suonarla" />
      {broken ? <p className="tv-broken">Il 3D non è disponibile su questo dispositivo.</p> : null}
      <span ref={(el) => { tip.current = el; }} className="tv-tip" aria-hidden="true">
        <strong />
        <em />
      </span>
    </div>
  );
}

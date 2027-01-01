/* eslint-disable @typescript-eslint/ban-ts-comment */
// @ts-nocheck -- scena three.js portata dalla bozza approvata
import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { asset } from "@/lib/asset";
import { BOWLS, type BowlId, type MalletKind } from "@/lib/bowls";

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

/** Scena comune: campana, luci, riflessi. Usata per lo strumento e per le miniature. */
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
const wrap=(w,x,fn)=>{fn(x);if(x<40)fn(x+w);if(x>w-40)fn(x-w)};
const shade=tex((g,w,h)=>{const q=g.createRadialGradient(w/2,h/2,0,w/2,h/2,w/2);q.addColorStop(0,'rgba(0,0,0,.8)');q.addColorStop(.55,'rgba(0,0,0,.45)');q.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=q;g.fillRect(0,0,w,h)},256,256);
const floor=new THREE.Mesh(new THREE.PlaneGeometry(3.6,3.6),new THREE.MeshBasicMaterial({map:shade,transparent:true,depthWrite:false}));floor.rotation.x=-Math.PI/2;sc.add(floor);
const SH=[
 {h:.88,s:1,base:.14,col:'#c9a67c',o:[[.42,.02],[.68,.08],[.9,.26],[1,.52],[.99,.72],[.965,.88]]},
 {h:.82,s:1.04,base:.13,col:'#f0dcbc',o:[[.44,.02],[.7,.09],[.9,.27],[.985,.52],[1,.74],[1,.88]]},
 {h:.92,s:.96,base:.13,col:'#ffd9a4',o:[[.4,.02],[.64,.07],[.86,.26],[.965,.52],[.995,.74],[1,.9]]},
 {h:.98,s:.95,base:.14,col:'#efd3b0',o:[[.6,.02],[.82,.06],[.96,.22],[1.01,.46],[1.01,.72],[.99,.9]]},
 {h:.6,s:1.12,base:.1,col:'#e6cfa8',o:[[.45,.015],[.68,.065],[.85,.18],[.95,.33],[.99,.46],[1,.55]]},
 {h:.74,s:1.03,base:.11,col:'#f2e3b4',o:[[.36,.015],[.52,.06],[.7,.2],[.85,.38],[.94,.55],[1,.69]]},
{h:1.36,s:.86,base:.5,col:'#e8cd8a',o:[[.6,.015],[.59,.08],[.52,.3],[.51,.37],[.74,.46],[.96,.62],[1.06,.84],[1.07,1.02],[1.03,1.2],[1,1.3]]}];
const bowlG = new THREE.Group();
sc.add(bowlG);
function build(i){const {h,s,base,col,o}=SH[i],top=o[o.length-1][0];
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
  { tint: "#fbe6da", r: 0.28, bm: 1.5, env: 1.0, lip: "#dca272", inner: "#8f5c3a", skin: "thadobati" },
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
 const insideGeo = new THREE.LatheGeometry(inner, 128);
 if (worn) {
  // proiezione dall'alto: sul fondo la patina non si stringe a raggiera
  const pos = insideGeo.attributes.position, uv = insideGeo.attributes.uv;
  for (let v = 0; v < pos.count; v++) {
   const x = pos.getX(v), z = pos.getZ(v), r = Math.hypot(x, z) || 1;
   // la parete viene "srotolata" verso l'esterno, così la patina non cola in verticale
   const k = ((r + Math.max(0, pos.getY(v) - base) * 1.1) / r) * 0.32;
   uv.setXY(v, x * k + 0.5, z * k + 0.5);
  }
 }
 g.add(new THREE.Mesh(insideGeo, m(F.inner, F.r + 0.06, worn)));
 const band = (y, t) => {
  const r = out.reduce((a, p) => (Math.abs(p.y - y) < Math.abs(a.y - y) ? p : a)).x;
  const q = new THREE.Mesh(new THREE.TorusGeometry(r + 0.002, t, 8, 160), lm);
  q.rotation.x = Math.PI / 2;
  q.position.y = y;
  g.add(q);
 };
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
{const wood=new THREE.MeshPhysicalMaterial({color:'#5a2d14',roughness:.32,clearcoat:.8}),felt=new THREE.MeshPhysicalMaterial({color:'#6e1c18',roughness:.9,sheen:1,sheenColor:'#d06050'}),brass=new THREE.MeshStandardMaterial({color:'#d8ad66',metalness:1,roughness:.2});
const c=(r1,r2,l,mat,y)=>{const m=new THREE.Mesh(new THREE.CylinderGeometry(r1,r2,l,40),mat);m.position.y=y;mallet.add(m);return m};
c(.085,.085,.52,felt,.06);c(.062,.07,.7,wood,.67);c(.09,.09,.035,brass,.33);c(.09,.09,.035,brass,-.2);const k=new THREE.Mesh(new THREE.SphereGeometry(.075,32,20),wood);k.position.y=1.04;mallet.add(k)}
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
  angleRef: { current: number };
  onStrike: (level: number, part: StrikePart) => void;
  onRubStart: () => void;
  onRub: (speed: number, angle: number, pressure: number) => void;
  onRubEnd: () => void;
  onDamp: () => void;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const live = useRef(props);
  live.current = props;

  useEffect(() => {
    const cv = canvasRef.current;
    if (!cv) return;
    let three;
    try {
      three = createScene(cv);
    } catch {
      return;
    }
    const { rd, sc, cam, bowlG, mallet, build } = three;
    const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
    let H = 0.7, RM = 1, cur = "", size = "";
    let az = 0, el = 0.52, zoom = 1, hitT = -9, hitV = 0, seenHits = live.current.hits, ownHit = false;
    let dressed = "";
    let gap = 0.06, swing = null, rubbing = false, speed = 0, lastMove = 0;

    const rings = [0, 1, 2].map(() => {
      const r = new THREE.Mesh(new THREE.RingGeometry(1, 1.012, 160), new THREE.MeshBasicMaterial({ color: "#ffd596", transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide }));
      r.rotation.x = -Math.PI / 2;
      sc.add(r);
      return r;
    });

    function setBowl(id) {
      cur = id;
      const i = BOWLS.findIndex((b) => b.id === id);
      bowlG.traverse((o) => { o.geometry?.dispose(); o.material?.dispose(); });
      bowlG.clear();
      const b = build(i);
      H = b.h;
      RM = b.r;
      bowlG.add(b.g);
      size = "";
    }
    // la testa del battente cambia materiale: legno lucido, feltro rosso, lana chiara
    function dressMallet(kind) {
      const look = { legno: ["#7a4420", 0.28], feltro: ["#6e1c18", 0.9], morbido: ["#d8cdb8", 1] }[kind];
      const material = mallet.children[0].material;
      material.color.set(look[0]);
      material.roughness = look[1];
      material.sheen = kind === "legno" ? 0 : 1;
      material.sheenColor.set(kind === "morbido" ? "#fff6e6" : "#d06050");
      mallet.children[0].scale.set(kind === "morbido" ? 1.3 : 1, 1, kind === "morbido" ? 1.3 : 1);
      dressed = kind;
    }
    function place() {
      const angle = live.current.angleRef.current;
      const r = RM + (dressed === "morbido" ? 0.114 : 0.088) + gap, t = 0.03 + gap * 0.6;
      mallet.position.set(Math.cos(angle) * r, H - 0.01, Math.sin(angle) * r);
      mallet.rotation.set(Math.sin(angle) * t, 0, -Math.cos(angle) * t);
    }
    function fit() {
      const w = cv.clientWidth, h = cv.clientHeight, a = w / h;
      size = `${w}x${h}`;
      rd.setSize(w, h, false);
      const dist = (a < 1 ? 6.6 / Math.max(0.62, a) : 6.6) / zoom;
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
      if (p.hits !== seenHits) {
        seenHits = p.hits;
        // colpi da tastiera, miniature o percorsi: il suono è già partito, il battente tocca subito
        if (ownHit) ownHit = false;
        else {
          ring(0.8);
          swing = { t: t - 0.25, done: true };
        }
      }
      if (swing) {
        const k = t - swing.t;
        if (k < 0.16) gap = 0.06 + 0.34 * Math.sin((k / 0.16) * (Math.PI / 2));
        else if (k < 0.25) gap = 0.4 * (1 - ((k - 0.16) / 0.09) ** 2);
        else {
          if (!swing.done) {
            swing.done = true;
            ownHit = true;
            ring(swing.level);
            p.onStrike(swing.level, swing.part);
          }
          gap = Math.max(0, 0.13 * Math.sin(Math.min(1, (k - 0.25) / 0.35) * Math.PI * 0.6));
          if (k > 0.8) swing = null;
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
            bowlG.traverse((o) => {
        if (o.isMesh) {
          o.material.emissive.set("#ff9a3c");
          o.material.emissiveIntensity = energy * 0.09 + (rubbing ? 0.04 : 0);
        }
      });
      rings.forEach((r, i) => {
        const q = (k - i * 0.3) / 2.4;
        r.visible = !calm && q > 0 && q < 1;
        if (r.visible) {
          r.position.y = H + 0.07;
          r.scale.setScalar(RM * (1 + q * 0.75));
          r.material.opacity = (1 - q) ** 2 * 0.55 * hitV;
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
      const hit = ray.intersectObject(bowlG, true)[0];
      if (!hit) return null;
      return hit.point.y > H * 0.86 ? "bordo" : hit.point.y < H * 0.3 ? "fondo" : "pancia";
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
        if (rubbing) stopRubbing();
        else if (e.type === "pointerup") {
          const level = part === "bordo" ? 0.95 : 0.75;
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
    cv.addEventListener("pointerdown", down);
    cv.addEventListener("pointermove", move);
    cv.addEventListener("pointerup", up);
    cv.addEventListener("pointercancel", up);
    cv.addEventListener("wheel", wheel, { passive: false });
    return () => {
      window.clearTimeout(dampTimer);
      stopRubbing();
      cv.removeEventListener("pointerdown", down);
      cv.removeEventListener("pointermove", move);
      cv.removeEventListener("pointerup", up);
      cv.removeEventListener("pointercancel", up);
      cv.removeEventListener("wheel", wheel);
      rd.setAnimationLoop(null);
      rd.dispose();
    };
  }, []);

  return <canvas ref={canvasRef} className="n-canvas" role="img" aria-label="Campana: tocca per suonare, scorri per farla cantare, tieni fermo per smorzare" />;
}

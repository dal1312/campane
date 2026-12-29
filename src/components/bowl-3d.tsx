import { useEffect, useRef, useState, type MutableRefObject } from "react";
import * as THREE from "three";
import { BowlFace } from "@/components/bowl-face";
import { SHAPES, type Shape } from "@/components/bowl-shapes";
import type { BowlId } from "@/lib/bowls";
import { asset } from "@/lib/asset";

function profile(s: Shape): THREE.Vector2[] {
  const { foot, belly, rim, bellyAt, wall } = s;
  const h = s.h * 1.45;
  const base = s.pedestal ? 0.5 : 0;
  const pts: [number, number][] = [];
  if (s.pedestal) {
    pts.push([0, 0], [foot, 0], [foot + 0.03, 0.04], [0.2, 0.1], [0.11, 0.22], [0.11, 0.34], [0.2, 0.43], [0.34, base]);
  } else {
    pts.push([0, 0.01 * h], [foot, 0], [foot + 0.05, 0.04 * h]);
  }
  pts.push(
    [belly * 0.96, base + h * bellyAt * 0.8],
    [belly, base + h * bellyAt],
    [(belly + rim) / 2 + 0.01, base + h * (bellyAt + (1 - bellyAt) * 0.6)],
    [rim, base + h],
    [rim - wall * 0.45, base + h + 0.015],
    [rim - wall, base + h],
    [(belly + rim) / 2 - wall, base + h * (bellyAt + (1 - bellyAt) * 0.6)],
    [belly - wall, base + h * bellyAt],
    [foot * 1.3, base + h * 0.12],
    [0, base + h * 0.08],
  );
  const curve = new THREE.SplineCurve(pts.map(([x, y]) => new THREE.Vector2(x, y)));
  return curve.getPoints(150).map((p) => new THREE.Vector2(Math.max(0, p.x), p.y));
}

function bumpTexture() {
  const c = document.createElement("canvas");
  c.width = c.height = 256;
  const g = c.getContext("2d")!;
  g.fillStyle = "#808080";
  g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 380; i++) {
    const x = Math.random() * 256;
    const y = Math.random() * 256;
    const r = 4 + Math.random() * 9;
    const grad = g.createRadialGradient(x, y, 0, x, y, r);
    const dark = Math.random() > 0.5;
    grad.addColorStop(0, dark ? "#4a4a4a" : "#b4b4b4");
    grad.addColorStop(1, "#808080");
    g.fillStyle = grad;
    g.beginPath();
    g.arc(x, y, r, 0, Math.PI * 2);
    g.fill();
  }
  g.globalAlpha = 0.9;
  for (const [y, w] of [[96, 3], [104, 1.5], [150, 2.5]] as const) {
    g.fillStyle = "#303030";
    g.fillRect(0, y, 256, w);
  }
  g.globalAlpha = 1;
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(1, 1);
  return t;
}

/** Stanza buia con tre softbox caldi: dà ai metalli riflessi netti e un fondo scuro, non grigio. */
function studioEnvironment() {
  const env = new THREE.Scene();
  const room = new THREE.Mesh(
    new THREE.SphereGeometry(20, 24, 16),
    new THREE.MeshBasicMaterial({ color: "#241810", side: THREE.BackSide }),
  );
  env.add(room);
  const box = (w: number, h: number, color: string, power: number, pos: [number, number, number]) => {
    const m = new THREE.MeshBasicMaterial({ color, side: THREE.DoubleSide });
    m.color.multiplyScalar(power);
    const plane = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m);
    plane.position.set(...pos);
    plane.lookAt(0, 0.4, 0);
    env.add(plane);
  };
  box(9, 7, "#ffe2b8", 9, [0, 9, 1]);
  box(2.4, 8, "#ffd2a0", 15, [-8, 3, 5]);
  box(1.6, 9, "#ffd9a6", 12, [9, 2, -4]);
  box(8, 1.2, "#ffc890", 6, [0, 1, 9]);
  return env;
}

function shadowTexture() {
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  const g = c.getContext("2d")!;
  const grad = g.createRadialGradient(64, 64, 4, 64, 64, 62);
  grad.addColorStop(0, "rgba(0,0,0,.75)");
  grad.addColorStop(0.55, "rgba(0,0,0,.35)");
  grad.addColorStop(1, "rgba(0,0,0,0)");
  g.fillStyle = grad;
  g.fillRect(0, 0, 128, 128);
  return new THREE.CanvasTexture(c);
}

/** Legno di noce tornito: venature lungo il manico, qualche anello piu scuro. */
function woodTexture() {
  const W = 256;
  const H = 512;
  const c = document.createElement("canvas");
  c.width = W;
  c.height = H;
  const g = c.getContext("2d")!;
  g.fillStyle = "#7b5532";
  g.fillRect(0, 0, W, H);
  for (let i = 0; i < 220; i++) {
    const x0 = Math.random() * W;
    const w = 0.6 + Math.random() * 3.2;
    const drift = (Math.random() - 0.5) * 14;
    const phase = Math.random() * 6.28;
    const dark = Math.random() > 0.45;
    g.strokeStyle = dark ? `rgba(40,22,10,${0.1 + Math.random() * 0.28})` : `rgba(190,140,86,${0.08 + Math.random() * 0.2})`;
    g.lineWidth = w;
    g.beginPath();
    for (let y = 0; y <= H; y += 16) {
      const x = x0 + Math.sin(y / 70 + phase) * drift * 0.35 + (y / H) * drift;
      if (y === 0) g.moveTo(x, y);
      else g.lineTo(x, y);
    }
    g.stroke();
  }
  for (let i = 0; i < 40; i++) {
    g.fillStyle = `rgba(30,16,8,${Math.random() * 0.14})`;
    g.fillRect(0, Math.random() * H, W, 1 + Math.random() * 2);
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = THREE.RepeatWrapping;
  t.wrapT = THREE.ClampToEdgeWrapping;
  t.anisotropy = 4;
  return t;
}

/** Feltro / camoscio: grana fine e fibre, per bump e colore. */
function feltTexture() {
  const N = 256;
  const c = document.createElement("canvas");
  c.width = c.height = N;
  const g = c.getContext("2d")!;
  const img = g.createImageData(N, N);
  for (let i = 0; i < N * N; i++) {
    const v = 120 + Math.random() * 110;
    img.data[i * 4] = img.data[i * 4 + 1] = img.data[i * 4 + 2] = v;
    img.data[i * 4 + 3] = 255;
  }
  g.putImageData(img, 0, 0);
  g.globalAlpha = 0.3;
  for (let i = 0; i < 700; i++) {
    g.strokeStyle = Math.random() > 0.5 ? "#ffffff" : "#000000";
    g.lineWidth = 0.6;
    const x = Math.random() * N;
    const y = Math.random() * N;
    g.beginPath();
    g.moveTo(x, y);
    g.lineTo(x + (Math.random() - 0.5) * 6, y + (Math.random() - 0.5) * 6);
    g.stroke();
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(3, 2);
  t.anisotropy = 4;
  return t;
}

function dotTexture() {
  const c = document.createElement("canvas");
  c.width = c.height = 64;
  const g = c.getContext("2d")!;
  const grad = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  grad.addColorStop(0, "rgba(255,255,255,1)");
  grad.addColorStop(0.4, "rgba(255,255,255,.35)");
  grad.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = grad;
  g.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(c);
}

/** Tessuto del cuscino: trama fine in due direzioni, per colore e rilievo. */
function fabricTexture() {
  const N = 256;
  const c = document.createElement("canvas");
  c.width = c.height = N;
  const g = c.getContext("2d")!;
  g.fillStyle = "#8a8a8a";
  g.fillRect(0, 0, N, N);
  for (let i = 0; i < N; i += 2) {
    g.fillStyle = `rgba(255,255,255,${0.12 + Math.random() * 0.1})`;
    g.fillRect(i, 0, 1, N);
    g.fillStyle = `rgba(0,0,0,${0.12 + Math.random() * 0.1})`;
    g.fillRect(0, i, N, 1);
  }
  for (let i = 0; i < 1500; i++) {
    g.fillStyle = Math.random() > 0.5 ? "rgba(255,255,255,.08)" : "rgba(0,0,0,.1)";
    g.fillRect(Math.random() * N, Math.random() * N, 1 + Math.random() * 2, 1);
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(7, 3);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

/** Disco d'acqua di raggio 1, con anelli concentrici: le onde si calcolano ogni fotogramma. */
const WATER_RINGS = 22;
const WATER_SEG = 56;
function waterGeometry() {
  const pos = new Float32Array((WATER_RINGS + 1) * WATER_SEG * 3);
  for (let i = 0; i <= WATER_RINGS; i++) {
    for (let j = 0; j < WATER_SEG; j++) {
      const r = i / WATER_RINGS;
      const a = (j / WATER_SEG) * Math.PI * 2;
      pos.set([Math.cos(a) * r, 0, Math.sin(a) * r], (i * WATER_SEG + j) * 3);
    }
  }
  const idx: number[] = [];
  for (let i = 0; i < WATER_RINGS; i++) {
    for (let j = 0; j < WATER_SEG; j++) {
      const a = i * WATER_SEG + j;
      const b = i * WATER_SEG + ((j + 1) % WATER_SEG);
      const c = (i + 1) * WATER_SEG + j;
      const d = (i + 1) * WATER_SEG + ((j + 1) % WATER_SEG);
      idx.push(a, c, b, b, c, d);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  return geo;
}

type Api = {
  setBowl: (id: BowlId) => void;
  hit: (hz: number) => void;
};

export function Bowl3D({
  bowl,
  hits,
  hz,
  angleRef,
  onRubStart,
  onRub,
  onRubEnd,
  onDamp,
  externalRub,
}: {
  bowl: BowlId;
  hits: number;
  hz: number;
  angleRef: MutableRefObject<number>;
  onRubStart: () => void;
  onRub: (speed: number, angle: number, pressure: number) => void;
  onRubEnd: () => void;
  onDamp: () => void;
  externalRub: MutableRefObject<boolean>;
}) {
  const cbs = useRef({ onRubStart, onRub, onRubEnd, onDamp });
  useEffect(() => {
    cbs.current = { onRubStart, onRub, onRubEnd, onDamp };
  });
  const host = useRef<HTMLDivElement>(null);
  const api = useRef<Api | null>(null);
  const first = useRef(bowl);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const el = host.current;
    if (!el) return;
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "low-power" });
    } catch {
      setFailed(true);
      return;
    }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.4;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    el.appendChild(renderer.domElement);
    renderer.domElement.style.cssText = "width:100%;height:100%;display:block;touch-action:none";

    const scene = new THREE.Scene();
    const pmrem = new THREE.PMREMGenerator(renderer);
    scene.environment = pmrem.fromScene(studioEnvironment(), 0.02).texture;
    scene.environmentIntensity = 1.0;

    const key = new THREE.DirectionalLight("#ffd9a0", 2.2);
    key.position.set(-2, 3.5, 2.5);
    key.castShadow = true;
    key.shadow.mapSize.set(1024, 1024);
    key.shadow.camera.left = -2.2;
    key.shadow.camera.right = 2.2;
    key.shadow.camera.top = 2.2;
    key.shadow.camera.bottom = -2.2;
    key.shadow.camera.near = 0.5;
    key.shadow.camera.far = 12;
    key.shadow.bias = -0.0006;
    key.shadow.normalBias = 0.02;
    key.shadow.radius = 4;
    scene.add(key);
    const rimLight = new THREE.DirectionalLight("#ffb070", 1.2);
    rimLight.position.set(3, 1.5, -2);
    scene.add(rimLight);

    const camera = new THREE.PerspectiveCamera(41, 1, 0.1, 50);
    camera.position.set(0, 1.75, 3.45);
    camera.lookAt(0, 0.62, 0);

    const bump = bumpTexture();
    const material = new THREE.MeshStandardMaterial({
      color: "#c0925a",
      metalness: 1,
      roughness: 0.35,
      vertexColors: true,
      bumpMap: bump,
      bumpScale: 0.4,
      side: THREE.DoubleSide,
      emissive: new THREE.Color("#ff9a3c"),
      emissiveIntensity: 0,
    });

    // pelle reale: dettagli (martellato, patina, usura) ricavati dalle foto delle campane
    const skins = new Map<BowlId, THREE.Texture>();
    const loader = new THREE.TextureLoader();
    let currentBowl: BowlId | null = null;
    const applySkin = (id: BowlId, tex: THREE.Texture) => {
      if (id !== currentBowl) return;
      material.map = tex;
      material.bumpMap = tex;
      material.needsUpdate = true;
    };
    const loadSkin = (id: BowlId) => {
      const cached = skins.get(id);
      if (cached) {
        applySkin(id, cached);
        return;
      }
      loader.load(asset(`/bowls/skin-${id}.jpg`), (tex) => {
        tex.colorSpace = THREE.SRGBColorSpace;
        tex.wrapS = THREE.MirroredRepeatWrapping;
        tex.wrapT = THREE.ClampToEdgeWrapping;
        tex.anisotropy = 4;
        skins.set(id, tex);
        applySkin(id, tex);
      });
    };

    const pivot = new THREE.Group();
    scene.add(pivot);
    let mesh: THREE.Mesh | null = null;

    const shadow = new THREE.Mesh(
      new THREE.PlaneGeometry(2.7, 2.7),
      new THREE.MeshBasicMaterial({ map: shadowTexture(), transparent: true, depthWrite: false }),
    );
    shadow.rotation.x = -Math.PI / 2;
    const CUSHION_TOP = 0.12;
    shadow.position.y = -0.005;
    scene.add(shadow);

    // cuscino di tessuto sotto la campana
    const fabric = fabricTexture();
    const cushionMat = new THREE.MeshPhysicalMaterial({
      color: "#4d1f19",
      map: fabric,
      bumpMap: fabric,
      bumpScale: 1.4,
      roughness: 1,
      metalness: 0,
      sheen: 1,
      sheenColor: new THREE.Color("#9a5645"),
      sheenRoughness: 0.55,
    });
    const cushionGeo = new THREE.LatheGeometry(
      [
        [0, 0], [0.92, 0], [0.985, 0.025], [1, 0.055], [0.985, 0.088], [0.93, 0.108], [0.75, 0.119], [0.35, 0.123], [0, 0.121],
      ].map(([x, y]) => new THREE.Vector2(x, y)),
      96,
    );
    const cushion = new THREE.Mesh(cushionGeo, cushionMat);
    cushion.receiveShadow = true;
    cushion.position.y = -0.123 * 0.3;
    pivot.add(cushion);

    // acqua nella campana: si increspa quando suona
    const waterGeo = waterGeometry();
    const waterMat = new THREE.MeshPhysicalMaterial({
      color: "#0d1a17",
      metalness: 0,
      roughness: 0.03,
      transparent: true,
      opacity: 0.5,
      envMapIntensity: 1.8,
      clearcoat: 1,
      clearcoatRoughness: 0.03,
      side: THREE.DoubleSide,
    });
    const water = new THREE.Mesh(waterGeo, waterMat);
    water.renderOrder = 2;
    pivot.add(water);
    const waterPos = waterGeo.attributes.position as THREE.BufferAttribute;

    // luce che corre sul bordo quando la campana suona (la campana resta ferma)
    const rimGlowMat = new THREE.MeshBasicMaterial({
      color: "#ffcf8a",
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const rimGlow = new THREE.Mesh(new THREE.TorusGeometry(1, 0.012, 8, 128), rimGlowMat);
    rimGlow.rotation.x = Math.PI / 2;
    rimGlow.renderOrder = 3;
    pivot.add(rimGlow);

    // pulviscolo nella luce
    const DUST = 70;
    const dustPos = new Float32Array(DUST * 3);
    const dustSeed = new Float32Array(DUST * 2);
    for (let i = 0; i < DUST; i++) {
      dustPos.set([(Math.random() - 0.5) * 3.2, 0.15 + Math.random() * 1.6, (Math.random() - 0.4) * 2.2], i * 3);
      dustSeed.set([Math.random() * 6.28, 0.3 + Math.random() * 0.7], i * 2);
    }
    const dustGeo = new THREE.BufferGeometry();
    dustGeo.setAttribute("position", new THREE.BufferAttribute(dustPos, 3));
    const dotTex = dotTexture();
    const dustMat = new THREE.PointsMaterial({
      size: 0.045,
      map: dotTex,
      color: "#ffd9a0",
      transparent: true,
      opacity: 0.38,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const dust = new THREE.Points(dustGeo, dustMat);
    scene.add(dust);

    // sagoma invisibile della campana: proietta l'ombra sul cuscino senza ombreggiare se stessa
    const casterMat = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false, side: THREE.DoubleSide });
    let caster: THREE.Mesh | null = null;

    const MALLET_SCALE = 1.4; // batacchio piu grande, in proporzione alla campana
    const MALLET_ANGLE = 0.2; // quasi verticale, come nella foto: la mano sta sopra e la testa di feltro tocca il bordo da fuori
    const mallet = new THREE.Group();
    const woodMap = woodTexture();
    const feltMap = feltTexture();
    const wood = new THREE.MeshPhysicalMaterial({
      color: "#ffffff",
      map: woodMap,
      bumpMap: woodMap,
      bumpScale: 0.6,
      roughness: 0.48,
      metalness: 0,
      clearcoat: 0.35,
      clearcoatRoughness: 0.45,
    });
    const leather = new THREE.MeshPhysicalMaterial({
      color: "#2a2420",
      map: feltMap,
      bumpMap: feltMap,
      bumpScale: 1.2,
      roughness: 1,
      metalness: 0,
      sheen: 1,
      sheenColor: new THREE.Color("#5a4f45"),
      sheenRoughness: 0.7,
    });
    // testa di feltro (blocco morbido), collo di cuoio e manico di legno che sale verso la mano
    // come nella foto: impugnatura di legno tornita con due rigonfiamenti, testa cilindrica di feltro nero piu' larga
    const head = new THREE.Mesh(new THREE.CylinderGeometry(0.066, 0.066, 0.32, 32), leather);
    head.position.y = 0.07;
    const handleProfile = [
      [0.046, 0], [0.034, 0.03], [0.031, 0.05], [0.05, 0.085], [0.052, 0.098], [0.036, 0.128],
      [0.032, 0.142], [0.044, 0.172], [0.046, 0.19], [0.034, 0.216], [0.05, 0.238], [0.044, 0.248],
    ].map(([r, y]) => new THREE.Vector2(r, y * 1.5));
    const handle = new THREE.Mesh(new THREE.LatheGeometry(handleProfile, 32), wood);
    handle.position.y = 0.23;
    const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.0001, 0.0001, 0.0001, 3), leather);
    handle.castShadow = true;
    head.castShadow = true;
    mallet.add(handle, head, collar);
    mallet.rotation.z = -MALLET_ANGLE;
    mallet.scale.setScalar(MALLET_SCALE);
    mallet.visible = false;
    const wrap = new THREE.Group();
    wrap.add(mallet);
    scene.add(wrap);
    let rimR = 1;
    let rimY = 1;
    let wallOut = 0; // quanto la parete, poco sotto il labbro, sporge oltre il bordo
    let phi = angleRef.current;
    const rimLocal = new THREE.Vector3();
    const rimWorld = new THREE.Vector3();
    const tip = new THREE.Vector3();
    let last0 = performance.now();
    let strikeAt = -1;
    let pending = false;
    let baseScale = 1;
    let pop = 1; // 0 -> 1 quando cambia campana
    let amp = 0;
    let t0 = 0;
    let freq = 12;
    const target = { x: 0, y: 0 };

    const setBowl = (id: BowlId) => {
      const s = SHAPES[id];
      mesh?.geometry.dispose();
      const prof = profile(s);
      const geo = new THREE.LatheGeometry(prof, 128);
      const n = prof.length;
      const top = Math.max(...prof.map((v) => v.y));
      const colors = new Float32Array(geo.attributes.position.count * 3);
      for (let i = 0; i < geo.attributes.position.count; i++) {
        const j = i % n;
        const inner = j > n * 0.58;
        const k = prof[j].y / top;
        const v = inner ? 0.4 + 0.6 * k : 0.34 + 0.66 * Math.pow(k, 0.7);
        colors.set([v, v, v], i * 3);
      }
      geo.setAttribute("color", new THREE.BufferAttribute(colors, 3));
      // l'interno resta liscio: la texture a raggiera si stirava verso il fondo
      const uv = geo.attributes.uv as THREE.BufferAttribute;
      for (let i = 0; i < uv.count; i++) {
        if (i % n > n * 0.58) uv.setXY(i, 0.5, 0.5);
      }
      if (!mesh) {
        mesh = new THREE.Mesh(geo, material);
        mesh.receiveShadow = true;
        pivot.add(mesh);
        caster = new THREE.Mesh(geo, casterMat);
        caster.castShadow = true;
        pivot.add(caster);
      } else {
        mesh.geometry = geo;
        if (caster) caster.geometry = geo;
      }
      {
        // acqua: livello e raggio dalla parete interna vera
        let innerMin = Infinity;
        for (let j = Math.floor(n * 0.58); j < n; j++) innerMin = Math.min(innerMin, prof[j].y);
        const level = innerMin + 0.24 * (top - innerMin);
        let radius = 0.3;
        let gap = Infinity;
        for (let j = Math.floor(n * 0.58); j < n * 0.92; j++) {
          const dy = Math.abs(prof[j].y - level);
          if (dy < gap && prof[j].x > 0.15) {
            gap = dy;
            radius = prof[j].x;
          }
        }
        water.position.y = level;
        water.scale.set(radius * 0.985, 1, radius * 0.985);
        rimGlow.position.y = top;
        rimGlow.scale.set(s.rim, 1, s.rim);
      }
      material.color.set(s.color).lerp(new THREE.Color("#ffffff"), 0.72).multiplyScalar(3);
      currentBowl = id;
      material.map = skins.get(id) ?? null;
      material.bumpMap = skins.get(id) ?? bump;
      material.needsUpdate = true;
      loadSkin(id);
      material.roughness = s.rough;
      material.bumpScale = s.bump;
      const fit = (s.pedestal ? 0.74 : 1) / Math.sqrt(Math.max(s.belly, s.rim));
      baseScale = fit;
      shadow.scale.setScalar(Math.max(s.belly, s.rim) * 1.25 * fit + 0.05);
      pivot.position.y = (s.pedestal ? -0.12 : 0.02) + CUSHION_TOP;
      const cushionR = Math.max(s.belly, s.rim) * 1.4 + 0.08;
      cushion.scale.set(cushionR, 0.3, cushionR);
      pop = 0;
      const topY = pivot.position.y + (s.pedestal ? 0.5 : 0) * fit + s.h * 1.45 * fit;
      rimR = s.rim * fit;
      {
        // il batacchio tocca la parete vera (non un cilindro ideale): raggio esterno alla profondita del colpo
        const want = top - 0.1 / fit;
        let best = prof[0];
        for (let j = 0; j <= n * 0.58; j++) if (Math.abs(prof[j].y - want) < Math.abs(best.y - want)) best = prof[j];
        wallOut = Math.max(-0.06, Math.min(0.12, best.x * fit - rimR));
      }
      rimY = (s.pedestal ? 0.5 : 0) * fit + s.h * 1.45 * fit;
      void topY;
      tip.set(0.06, 0, 0);
    };

    const startRing = (hzNow: number) => {
      amp = 1;
      t0 = performance.now();
      freq = 7 + hzNow / 55;
    };
    let hzPending = 432;
    const hit = (hzNow: number) => {
      hzPending = hzNow;
      strikeAt = performance.now();
      pending = true;
    };

    api.current = { setBowl, hit };
    setBowl(first.current);

    const resize = () => {
      const w = el.clientWidth || 300;
      const h = el.clientHeight || 190;
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(el);

    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const centre = new THREE.Vector3();
    const edge = new THREE.Vector3();
    const setAngleFrom = (cx: number, cy: number) => {
      const r = el.getBoundingClientRect();
      pivot.updateMatrixWorld();
      centre.set(0, rimY, 0);
      pivot.localToWorld(centre);
      centre.project(camera);
      const sx = r.left + ((centre.x + 1) / 2) * r.width;
      const sy = r.top + ((1 - centre.y) / 2) * r.height;
      // ellisse reale del bordo vista dalla camera
      edge.set(rimR, rimY, 0);
      pivot.localToWorld(edge);
      edge.project(camera);
      const rx = Math.max(10, (Math.abs(edge.x - centre.x) / 2) * r.width);
      edge.set(0, rimY, rimR);
      pivot.localToWorld(edge);
      edge.project(camera);
      const ry = Math.max(6, (Math.abs(edge.y - centre.y) / 2) * r.height);
      const dx = (cx - sx) / rx;
      const dy = (cy - sy) / ry;
      angleRef.current = Math.atan2(dy, dx);
    };
    const onMove = (e: PointerEvent) => {
      const r = el.getBoundingClientRect();
      target.y = ((e.clientX - r.left) / r.width - 0.5) * 0.2;
      target.x = ((e.clientY - r.top) / r.height - 0.5) * 0.1;
      setAngleFrom(e.clientX, e.clientY);
    };
    const onLeave = () => {
      target.x = target.y = 0;
    };
    el.addEventListener("pointermove", onMove);
    el.addEventListener("pointerleave", onLeave);
    let dragging = false;
    let rubbing = false;
    let dragged = false;
    let lastAngle = 0;
    let lastMove = 0;
    let travelled = 0;
    let speedS = 0;
    let dampTimer = 0;
    let rubLevel = 0;
    let pressure = 0.5;
    const wrap2 = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
    const onDown = (e: PointerEvent) => {
      setAngleFrom(e.clientX, e.clientY);
      dragging = true;
      dragged = false;
      rubbing = false;
      travelled = 0;
      speedS = 0;
      lastAngle = angleRef.current;
      lastMove = performance.now();
      el.setPointerCapture(e.pointerId);
      window.clearTimeout(dampTimer);
      // mano ferma sulla campana: la smorza
      dampTimer = window.setTimeout(() => {
        if (dragging && !rubbing && travelled < 0.15) {
          dragged = true;
          amp = 0;
          cbs.current.onDamp();
        }
      }, 420);
    };
    const onDrag = (e: PointerEvent) => {
      if (!dragging) return;
      // touch e penna danno la pressione vera; il mouse resta a metà
      pressure = e.pointerType === "mouse" ? 0.5 : e.pressure || 0.5;
      const now = performance.now();
      const a = angleRef.current;
      const dth = Math.abs(wrap2(a - lastAngle));
      const dt = Math.max(0.008, (now - lastMove) / 1000);
      lastAngle = a;
      lastMove = now;
      travelled += dth;
      speedS = speedS * 0.7 + (dth / dt) * 0.3;
      if (!rubbing && travelled > 0.25) {
        rubbing = true;
        dragged = true;
        cbs.current.onRubStart();
      }
    };
    const endDrag = () => {
      if (!dragging) return;
      dragging = false;
      window.clearTimeout(dampTimer);
      if (rubbing) {
        rubbing = false;
        cbs.current.onRubEnd();
      }
      if (dragged) {
        window.setTimeout(() => {
          dragged = false;
        }, 60);
      }
    };
    const onClickCapture = (e: MouseEvent) => {
      if (dragged) {
        e.stopPropagation();
        e.preventDefault();
      }
    };
    el.addEventListener("pointerdown", onDown);
    el.addEventListener("pointermove", onDrag);
    el.addEventListener("pointerup", endDrag);
    el.addEventListener("pointercancel", endDrag);
    el.addEventListener("click", onClickCapture);

    let raf = 0;
    let last = performance.now();
    const loop = (now: number) => {
      raf = requestAnimationFrame(loop);
      if (document.hidden) {
        last = now;
        return;
      }
      const REST = 0.012; // a riposo il fianco del feltro sta quasi appoggiato alla parete
      let d = REST + Math.sin(now / 900) * 0.008;
      if (strikeAt >= 0) {
        const ts = (now - strikeAt) / 1000;
        const IMPACT = 0.06;
        if (pending && ts >= IMPACT) {
          pending = false;
          startRing(hzPending);
        }
        if (ts > 0.7) {
          strikeAt = -1;
        } else if (ts < IMPACT) {
          // breve carica all'indietro e poi colpo orizzontale
          const k = ts / IMPACT;
          d = k < 0.5 ? REST + 0.07 * (k * 2) : (REST + 0.07) * (1 - Math.pow((k - 0.5) * 2, 2));
        } else {
          const k = Math.min(1, (ts - IMPACT) / 0.64);
          d = REST * (1 - Math.pow(1 - k, 3)) + 0.05 * Math.sin(Math.PI * Math.min(1, k * 2.5)) * (1 - k);
        }
      }
      if (externalRub.current) d = 0.004;
      if (rubbing) {
        if (now - lastMove > 80) speedS *= 0.9;
        cbs.current.onRub(speedS, angleRef.current, pressure);
        d = 0.004;
      }
      rubLevel += ((rubbing ? Math.min(1, speedS / 4) : 0) - rubLevel) * Math.min(1, ((now - last0) / 1000) * 6);
      {
        // segue il puntatore con una velocità massima, passando sempre dal lato corto (niente giri a vuoto a ±180°)
        const dtm = Math.min(0.05, (now - last0) / 1000);
        const delta = Math.atan2(Math.sin(angleRef.current - phi), Math.cos(angleRef.current - phi));
        const step = Math.max(-6 * dtm, Math.min(6 * dtm, delta * Math.min(1, dtm * 12)));
        phi += step;
      }
      last0 = now;
      const phiV = phi;
      rimLocal.set(Math.cos(phiV) * rimR, rimY, Math.sin(phiV) * rimR);
      pivot.updateMatrixWorld();
      rimWorld.copy(rimLocal);
      pivot.localToWorld(rimWorld);
      wrap.position.copy(rimWorld);
      wrap.rotation.y = -phiV;
      mallet.visible = true;
      // colpo laterale: il fianco del feltro si muove in orizzontale verso la parete esterna, poco sotto il labbro
      mallet.position.set(wallOut + 0.066 * MALLET_SCALE + 0.004 + d, -0.12, 0);
      mallet.rotation.z = -MALLET_ANGLE + d * 1.1; // pendolo: la mano sta sopra, la testa si stacca dalla parete
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      pop = Math.min(1, pop + dt * 3.2);
      const ease = 1 - Math.pow(1 - pop, 3);
      // la campana resta ferma: la vibrazione si vede nell'acqua, sul bordo e nella luce
      if (amp > 0.002) {
        amp = Math.exp(-((now - t0) / 1000) * 1.6);
      } else {
        amp = 0;
      }
      const energy = Math.max(amp, rubLevel * 0.55);
      material.emissiveIntensity = Math.max(amp * 0.1, rubLevel * 0.08);
      rimGlowMat.opacity = Math.min(0.6, energy * 0.5 * (0.65 + 0.35 * Math.sin((now / 1000) * freq * 2)));
      // acqua: onde concentriche e un modo a lobi che gira piano
      {
        const tw = now / 1000;
        const amplitude = reduce ? 0 : energy * 0.02;
        if (amplitude > 0.0004 || waterPos.getY(0) !== 0) {
          for (let i = 0; i <= WATER_RINGS; i++) {
            const r = i / WATER_RINGS;
            const edgeFade = Math.min(1, (1 - r) * 5 + 0.15);
            for (let j = 0; j < WATER_SEG; j++) {
              const th = (j / WATER_SEG) * Math.PI * 2;
              const lobes = 0.65 + 0.35 * Math.cos(3 * th + tw * 0.9);
              waterPos.setY(i * WATER_SEG + j, amplitude * Math.sin(r * 26 - tw * (9 + freq * 0.35)) * lobes * edgeFade);
            }
          }
          waterPos.needsUpdate = true;
          waterGeo.computeVertexNormals();
        }
      }
      if (!reduce) {
        const tf = now / 1000;
        key.intensity = 2.2 * (1 + 0.035 * Math.sin(tf * 7.3) + 0.022 * Math.sin(tf * 17.9 + 1.3));
        rimLight.intensity = 1.2 * (1 + 0.04 * Math.sin(tf * 5.1 + 2));
        for (let i = 0; i < DUST; i++) {
          const ph = dustSeed[i * 2]!;
          const sp = dustSeed[i * 2 + 1]!;
          dustPos[i * 3] += Math.sin(tf * 0.25 * sp + ph) * 0.0008;
          dustPos[i * 3 + 1] += 0.0006 * sp;
          if (dustPos[i * 3 + 1] > 1.9) dustPos[i * 3 + 1] = 0.15;
        }
        dustGeo.attributes.position!.needsUpdate = true;
      }
      pivot.rotation.set(0.24, 0, 0);
      const sc = 0.82 + 0.18 * ease;
      const s0 = baseScale;
      pivot.scale.setScalar(s0 * sc);
      renderer.render(scene, camera);
    };
    raf = requestAnimationFrame(loop);

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      el.removeEventListener("pointermove", onMove);
      el.removeEventListener("pointerleave", onLeave);
      el.removeEventListener("pointerdown", onDown);
      el.removeEventListener("pointermove", onDrag);
      el.removeEventListener("pointerup", endDrag);
      el.removeEventListener("pointercancel", endDrag);
      el.removeEventListener("click", onClickCapture);
      window.clearTimeout(dampTimer);
      if (rubbing) cbs.current.onRubEnd();
      mesh?.geometry.dispose();
      material.dispose();
      bump.dispose();
      skins.forEach((t) => t.dispose());
      shadow.geometry.dispose();
      cushionGeo.dispose();
      cushionMat.dispose();
      fabric.dispose();
      waterGeo.dispose();
      waterMat.dispose();
      rimGlow.geometry.dispose();
      rimGlowMat.dispose();
      dustGeo.dispose();
      dustMat.dispose();
      dotTex.dispose();
      casterMat.dispose();
      (shadow.material as THREE.Material).dispose();
      handle.geometry.dispose();
      head.geometry.dispose();
      collar.geometry.dispose();
      wood.dispose();
      leather.dispose();
      woodMap.dispose();
      feltMap.dispose();
      pmrem.dispose();
      renderer.dispose();
      renderer.domElement.remove();
      api.current = null;
    };
  }, [angleRef, externalRub]);

  useEffect(() => {
    api.current?.setBowl(bowl);
  }, [bowl]);

  const firstHit = useRef(hits);
  useEffect(() => {
    if (hits !== firstHit.current) api.current?.hit(hz);
  }, [hits, hz]);

  if (failed) return <BowlFace bowl={bowl} className="center-bowl-face" />;
  return <div ref={host} className="bowl-3d" aria-hidden="true" />;
}

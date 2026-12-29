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
    el.appendChild(renderer.domElement);
    renderer.domElement.style.cssText = "width:100%;height:100%;display:block;touch-action:none";

    const scene = new THREE.Scene();
    const pmrem = new THREE.PMREMGenerator(renderer);
    scene.environment = pmrem.fromScene(studioEnvironment(), 0.02).texture;
    scene.environmentIntensity = 1.0;

    const key = new THREE.DirectionalLight("#ffd9a0", 2.2);
    key.position.set(-2, 3.5, 2.5);
    scene.add(key);
    const rimLight = new THREE.DirectionalLight("#ffb070", 1.2);
    rimLight.position.set(3, 1.5, -2);
    scene.add(rimLight);

    const camera = new THREE.PerspectiveCamera(41, 1, 0.1, 50);
    camera.position.set(0, 1.7, 3.1);
    camera.lookAt(0, 0.56, 0);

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
    shadow.position.y = -0.005;
    scene.add(shadow);

    const MALLET_ANGLE = 0.2; // quasi verticale, come nella foto: la mano sta sopra e la testa di feltro tocca il bordo da fuori
    const mallet = new THREE.Group();
    const wood = new THREE.MeshStandardMaterial({ color: "#7a4e2a", roughness: 0.55, metalness: 0 });
    const leather = new THREE.MeshStandardMaterial({ color: "#2b1b12", roughness: 0.85, metalness: 0 });
    // testa di feltro (blocco morbido), collo di cuoio e manico di legno che sale verso la mano
    const head = new THREE.Mesh(new THREE.CapsuleGeometry(0.125, 0.14, 8, 24), leather);
    const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.095, 0.16, 24), leather);
    collar.position.y = 0.22;
    const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.055, 0.34, 20), wood);
    handle.position.y = 0.4;
    mallet.add(handle, head, collar);
    mallet.rotation.z = -MALLET_ANGLE;
    mallet.visible = false;
    const wrap = new THREE.Group();
    wrap.add(mallet);
    scene.add(wrap);
    let rimR = 1;
    let rimY = 1;
    let phi = angleRef.current;
    const rimLocal = new THREE.Vector3();
    const rimWorld = new THREE.Vector3();
    const away = new THREE.Vector3(Math.sin(MALLET_ANGLE), Math.cos(MALLET_ANGLE), 0);
    const tip = new THREE.Vector3();
    let last0 = performance.now();
    let strikeAt = -1;
    let pending = false;
    let baseScale = 1;
    let pop = 1; // 0 -> 1 quando cambia campana
    let amp = 0;
    let t0 = 0;
    let freq = 12;
    let dir = 1;
    const target = { x: 0, y: 0 };
    const cur = { x: 0, y: 0 };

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
        pivot.add(mesh);
      } else {
        mesh.geometry = geo;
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
      pivot.position.y = s.pedestal ? -0.12 : 0.02;
      pop = 0;
      const topY = pivot.position.y + (s.pedestal ? 0.5 : 0) * fit + s.h * 1.45 * fit;
      rimR = s.rim * fit;
      rimY = (s.pedestal ? 0.5 : 0) * fit + s.h * 1.45 * fit;
      void topY;
      tip.set(0.06, 0, 0);
    };

    const startRing = (hzNow: number) => {
      amp = 1;
      t0 = performance.now();
      freq = 7 + hzNow / 55;
      dir = Math.random() > 0.5 ? 1 : -1;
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
      centre.set(0, rimY, 0).project(camera);
      const sx = r.left + ((centre.x + 1) / 2) * r.width;
      const sy = r.top + ((1 - centre.y) / 2) * r.height;
      // ellisse reale del bordo vista dalla camera
      edge.set(rimR, rimY, 0).project(camera);
      const rx = Math.max(10, (Math.abs(edge.x - centre.x) / 2) * r.width);
      edge.set(0, rimY, rimR).project(camera);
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
    let spin = 0;
    let last = performance.now();
    const loop = (now: number) => {
      raf = requestAnimationFrame(loop);
      if (document.hidden) {
        last = now;
        return;
      }
      const IDLE = 0.2;
      let d = IDLE + Math.sin(now / 900) * 0.025;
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
          const k = ts / IMPACT;
          d = IDLE * (1 - k * k);
        } else {
          const k = Math.min(1, (ts - IMPACT) / 0.64);
          d = IDLE * (1 - Math.pow(1 - k, 3));
        }
      }
      if (externalRub.current) d = 0.02;
      if (rubbing) {
        if (now - lastMove > 80) speedS *= 0.9;
        cbs.current.onRub(speedS, angleRef.current, pressure);
        d = 0.02;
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
      // sul retro il batacchio si disegna sopra la campana, così si segue sempre il giro
      const behind = Math.sin(phi) < 0;
      for (const m of [wood, leather]) m.depthTest = !behind;
      mallet.renderOrder = behind ? 10 : 0;
      mallet.traverse((o) => {
        o.renderOrder = behind ? 10 : 0;
      });
      rimLocal.set(Math.cos(phiV) * rimR, rimY, Math.sin(phiV) * rimR);
      pivot.updateMatrixWorld();
      rimWorld.copy(rimLocal);
      pivot.localToWorld(rimWorld);
      wrap.position.copy(rimWorld);
      wrap.rotation.y = -(phiV - pivot.rotation.y);
      mallet.visible = true;
      mallet.position.set(0.15, -0.07, 0).addScaledVector(away, d);
      mallet.rotation.z = -MALLET_ANGLE - d * 0.05;
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      if (!reduce) spin += dt * 0.12;
      cur.x += (target.x - cur.x) * Math.min(1, dt * 6);
      cur.y += (target.y - cur.y) * Math.min(1, dt * 6);
      pop = Math.min(1, pop + dt * 3.2);
      const ease = 1 - Math.pow(1 - pop, 3);
      let wob = 0;
      let squash = 0;
      if (amp > 0.002 && !reduce) {
        const t = (now - t0) / 1000;
        amp = Math.exp(-t * 2.1);
        wob = amp * Math.sin(t * freq) * 0.13 * dir;
        squash = amp * Math.sin(t * freq * 2.1) * 0.035;
      } else if (amp <= 0.002) {
        amp = 0;
      }
      material.emissiveIntensity = Math.max(amp * 0.16, rubLevel * 0.1);
      const baseTilt = 0.24;
      pivot.rotation.x = baseTilt + cur.x + wob;
      pivot.rotation.z = wob * 0.6;
      pivot.rotation.y = (reduce ? 0 : Math.sin(spin) * 0.08) + cur.y;
      const sc = (0.82 + 0.18 * ease) * 1;
      const s0 = baseScale;
      pivot.scale.set(s0 * sc * (1 + squash), s0 * sc * (1 - squash), s0 * sc * (1 + squash));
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
      (shadow.material as THREE.Material).dispose();
      handle.geometry.dispose();
      head.geometry.dispose();
      collar.geometry.dispose();
      wood.dispose();
      leather.dispose();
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

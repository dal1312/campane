import { useEffect, useId, useMemo, useRef, useState } from "react";
import { Fragment, jsx, jsxs } from "react/jsx-runtime";
import * as THREE from "three";
// src/components/bowl-face.tsx
function BowlFace({ className = "w-48 sm:w-60", bowl }) {
	const uid = useId().replace(/:/g, "");
	if (bowl) return /* @__PURE__ */ jsx("span", {
		className: `bowl-photo ${className}`,
		"aria-hidden": "true",
		children: /* @__PURE__ */ jsx("img", {
			src: `/bowls/${bowl}.png`,
			alt: "",
			draggable: false
		})
	});
	const metal = `metal-${uid}`;
	const well = `well-${uid}`;
	return /* @__PURE__ */ jsxs("svg", {
		viewBox: "0 0 240 150",
		className: `bowl-face ${className}`,
		"aria-hidden": "true",
		children: [
			/* @__PURE__ */ jsxs("defs", { children: [/* @__PURE__ */ jsxs("linearGradient", {
				id: metal,
				x1: "20%",
				y1: "0%",
				x2: "80%",
				y2: "100%",
				children: [
					/* @__PURE__ */ jsx("stop", {
						offset: "0%",
						stopColor: "#f3e2cf"
					}),
					/* @__PURE__ */ jsx("stop", {
						offset: "32%",
						stopColor: "#d7a57a"
					}),
					/* @__PURE__ */ jsx("stop", {
						offset: "100%",
						stopColor: "#6b4630"
					})
				]
			}), /* @__PURE__ */ jsxs("radialGradient", {
				id: well,
				cx: "50%",
				cy: "42%",
				r: "62%",
				children: [/* @__PURE__ */ jsx("stop", {
					offset: "0%",
					stopColor: "#24180f"
				}), /* @__PURE__ */ jsx("stop", {
					offset: "100%",
					stopColor: "#070806"
				})]
			})] }),
			/* @__PURE__ */ jsx("ellipse", {
				cx: "120",
				cy: "128",
				rx: "74",
				ry: "7",
				fill: "#000",
				opacity: ".28"
			}),
			/* @__PURE__ */ jsx("path", {
				d: "M46 78c10 36 36 50 74 50s64-14 74-50",
				fill: `url(#${metal})`
			}),
			/* @__PURE__ */ jsx("ellipse", {
				cx: "120",
				cy: "78",
				rx: "90",
				ry: "22",
				fill: `url(#${metal})`
			}),
			/* @__PURE__ */ jsx("ellipse", {
				cx: "120",
				cy: "76",
				rx: "64",
				ry: "14",
				fill: `url(#${well})`
			}),
			/* @__PURE__ */ jsx("ellipse", {
				cx: "120",
				cy: "68",
				rx: "72",
				ry: "7",
				fill: "none",
				stroke: "#f4ecdf",
				strokeOpacity: ".7",
				strokeWidth: "1.4"
			})
		]
	});
}
// src/components/bowl-shapes.ts
var SHAPES = {
	ultabati: {
		foot: .3,
		belly: .86,
		rim: .78,
		h: .55,
		bellyAt: .55,
		wall: .05,
		color: "#7d5430",
		rough: .5,
		bump: .5
	},
	jambati: {
		foot: .32,
		belly: .9,
		rim: .88,
		h: .6,
		bellyAt: .6,
		wall: .035,
		color: "#d2a35f",
		rough: .36,
		bump: 1.6
	},
	lingam: {
		foot: .3,
		belly: .9,
		rim: .82,
		h: .66,
		bellyAt: .5,
		wall: .03,
		color: "#e9a64e",
		rough: .26,
		bump: .2
	},
	thadobati: {
		foot: .38,
		belly: .9,
		rim: .86,
		h: .62,
		bellyAt: .55,
		wall: .03,
		color: "#ddb050",
		rough: .32,
		bump: .45
	},
	manipuri: {
		foot: .5,
		belly: 1.02,
		rim: 1,
		h: .46,
		bellyAt: .45,
		wall: .03,
		color: "#bd8d50",
		rough: .4,
		bump: .5
	},
	mani: {
		foot: .4,
		belly: .94,
		rim: .86,
		h: .58,
		bellyAt: .5,
		wall: .045,
		color: "#ddbd60",
		rough: .28,
		bump: .3
	},
	naga: {
		foot: .34,
		belly: .62,
		rim: .56,
		h: .34,
		bellyAt: .45,
		wall: .028,
		color: "#d9b45e",
		rough: .27,
		bump: .2,
		pedestal: true
	}
};
// src/components/bowl-3d.tsx
function profile(s) {
	const { foot, belly, rim, bellyAt, wall } = s;
	const h = s.h * 1.45;
	const base = s.pedestal ? .5 : 0;
	const pts = [];
	if (s.pedestal) pts.push([0, 0], [foot, 0], [foot + .03, .04], [.2, .1], [.11, .22], [.11, .34], [.2, .43], [.34, base]);
	else pts.push([0, .01 * h], [foot, 0], [foot + .05, .04 * h]);
	pts.push([belly * .96, base + h * bellyAt * .8], [belly, base + h * bellyAt], [(belly + rim) / 2 + .01, base + h * (bellyAt + (1 - bellyAt) * .6)], [rim, base + h], [rim - wall * .45, base + h + .015], [rim - wall, base + h], [(belly + rim) / 2 - wall, base + h * (bellyAt + (1 - bellyAt) * .6)], [belly - wall, base + h * bellyAt], [foot * 1.3, base + h * .12], [0, base + h * .08]);
	return new THREE.SplineCurve(pts.map(([x, y]) => new THREE.Vector2(x, y))).getPoints(150).map((p) => new THREE.Vector2(Math.max(0, p.x), p.y));
}
function bumpTexture() {
	const c = document.createElement("canvas");
	c.width = c.height = 256;
	const g = c.getContext("2d");
	g.fillStyle = "#808080";
	g.fillRect(0, 0, 256, 256);
	for (let i = 0; i < 380; i++) {
		const x = Math.random() * 256;
		const y = Math.random() * 256;
		const r = 4 + Math.random() * 9;
		const grad = g.createRadialGradient(x, y, 0, x, y, r);
		const dark = Math.random() > .5;
		grad.addColorStop(0, dark ? "#4a4a4a" : "#b4b4b4");
		grad.addColorStop(1, "#808080");
		g.fillStyle = grad;
		g.beginPath();
		g.arc(x, y, r, 0, Math.PI * 2);
		g.fill();
	}
	g.globalAlpha = .9;
	for (const [y, w] of [
		[96, 3],
		[104, 1.5],
		[150, 2.5]
	]) {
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
	const room = new THREE.Mesh(new THREE.SphereGeometry(20, 24, 16), new THREE.MeshBasicMaterial({
		color: "#241810",
		side: THREE.BackSide
	}));
	env.add(room);
	const box = (w, h, color, power, pos) => {
		const m = new THREE.MeshBasicMaterial({
			color,
			side: THREE.DoubleSide
		});
		m.color.multiplyScalar(power);
		const plane = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m);
		plane.position.set(...pos);
		plane.lookAt(0, .4, 0);
		env.add(plane);
	};
	box(9, 7, "#ffe2b8", 9, [
		0,
		9,
		1
	]);
	box(2.4, 8, "#ffd2a0", 15, [
		-8,
		3,
		5
	]);
	box(1.6, 9, "#ffd9a6", 12, [
		9,
		2,
		-4
	]);
	box(8, 1.2, "#ffc890", 6, [
		0,
		1,
		9
	]);
	return env;
}
function shadowTexture() {
	const c = document.createElement("canvas");
	c.width = c.height = 128;
	const g = c.getContext("2d");
	const grad = g.createRadialGradient(64, 64, 4, 64, 64, 62);
	grad.addColorStop(0, "rgba(0,0,0,.75)");
	grad.addColorStop(.55, "rgba(0,0,0,.35)");
	grad.addColorStop(1, "rgba(0,0,0,0)");
	g.fillStyle = grad;
	g.fillRect(0, 0, 128, 128);
	return new THREE.CanvasTexture(c);
}
function Bowl3D({ bowl, hits, hz, angleRef, onRubStart, onRub, onRubEnd, onDamp, externalRub }) {
	const cbs = useRef({
		onRubStart,
		onRub,
		onRubEnd,
		onDamp
	});
	useEffect(() => {
		cbs.current = {
			onRubStart,
			onRub,
			onRubEnd,
			onDamp
		};
	});
	const host = useRef(null);
	const api = useRef(null);
	const first = useRef(bowl);
	const [failed, setFailed] = useState(false);
	useEffect(() => {
		const el = host.current;
		if (!el) return;
		let renderer;
		try {
			renderer = new THREE.WebGLRenderer({
				antialias: true,
				alpha: true,
				powerPreference: "low-power"
			});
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
		scene.environment = pmrem.fromScene(studioEnvironment(), .02).texture;
		scene.environmentIntensity = 1;
		const key = new THREE.DirectionalLight("#ffd9a0", 2.2);
		key.position.set(-2, 3.5, 2.5);
		scene.add(key);
		const rimLight = new THREE.DirectionalLight("#ffb070", 1.2);
		rimLight.position.set(3, 1.5, -2);
		scene.add(rimLight);
		const camera = new THREE.PerspectiveCamera(41, 1, .1, 50);
		camera.position.set(0, 1.7, 3.1);
		camera.lookAt(0, .56, 0);
		const bump = bumpTexture();
		const material = new THREE.MeshStandardMaterial({
			color: "#c0925a",
			metalness: 1,
			roughness: .35,
			vertexColors: true,
			bumpMap: bump,
			bumpScale: .4,
			side: THREE.DoubleSide,
			emissive: new THREE.Color("#ff9a3c"),
			emissiveIntensity: 0
		});
		const skins = /* @__PURE__ */ new Map();
		const loader = new THREE.TextureLoader();
		let currentBowl = null;
		const applySkin = (id, tex) => {
			if (id !== currentBowl) return;
			material.map = tex;
			material.bumpMap = tex;
			material.needsUpdate = true;
		};
		const loadSkin = (id) => {
			const cached = skins.get(id);
			if (cached) {
				applySkin(id, cached);
				return;
			}
			loader.load(`/bowls/skin-${id}.jpg`, (tex) => {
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
		let mesh = null;
		const shadow = new THREE.Mesh(new THREE.PlaneGeometry(2.7, 2.7), new THREE.MeshBasicMaterial({
			map: shadowTexture(),
			transparent: true,
			depthWrite: false
		}));
		shadow.rotation.x = -Math.PI / 2;
		shadow.position.y = -.005;
		scene.add(shadow);
		const MALLET_ANGLE = 1;
		const mallet = new THREE.Group();
		const wood = new THREE.MeshStandardMaterial({
			color: "#7a4e2a",
			roughness: .55,
			metalness: 0
		});
		const leather = new THREE.MeshStandardMaterial({
			color: "#2b1b12",
			roughness: .85,
			metalness: 0
		});
		const handle = new THREE.Mesh(new THREE.CylinderGeometry(.045, .065, .4, 20), wood);
		handle.position.y = .3;
		const head = new THREE.Mesh(new THREE.SphereGeometry(.16, 28, 20), leather);
		const collar = new THREE.Mesh(new THREE.CylinderGeometry(.075, .075, .14, 20), leather);
		collar.position.y = .17;
		mallet.add(handle, head, collar);
		mallet.rotation.z = -1;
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
		let pop = 1;
		let amp = 0;
		let t0 = 0;
		let freq = 12;
		let dir = 1;
		const target = {
			x: 0,
			y: 0
		};
		const cur = {
			x: 0,
			y: 0
		};
		const setBowl = (id) => {
			const s = SHAPES[id];
			mesh?.geometry.dispose();
			const prof = profile(s);
			const geo = new THREE.LatheGeometry(prof, 128);
			const n = prof.length;
			const top = Math.max(...prof.map((v) => v.y));
			const colors = new Float32Array(geo.attributes.position.count * 3);
			for (let i = 0; i < geo.attributes.position.count; i++) {
				const j = i % n;
				const inner = j > n * .58;
				const k = prof[j].y / top;
				const v = inner ? .4 + .6 * k : .34 + .66 * Math.pow(k, .7);
				colors.set([
					v,
					v,
					v
				], i * 3);
			}
			geo.setAttribute("color", new THREE.BufferAttribute(colors, 3));
			const uv = geo.attributes.uv;
			for (let i = 0; i < uv.count; i++) if (i % n > n * .58) uv.setXY(i, .5, .5);
			if (!mesh) {
				mesh = new THREE.Mesh(geo, material);
				pivot.add(mesh);
			} else mesh.geometry = geo;
			material.color.set(s.color).lerp(new THREE.Color("#ffffff"), .72).multiplyScalar(3);
			currentBowl = id;
			material.map = skins.get(id) ?? null;
			material.bumpMap = skins.get(id) ?? bump;
			material.needsUpdate = true;
			loadSkin(id);
			material.roughness = s.rough;
			material.bumpScale = s.bump;
			const fit = (s.pedestal ? .74 : 1) / Math.sqrt(Math.max(s.belly, s.rim));
			baseScale = fit;
			shadow.scale.setScalar(Math.max(s.belly, s.rim) * 1.25 * fit + .05);
			pivot.position.y = s.pedestal ? -.12 : .02;
			pop = 0;
			pivot.position.y + (s.pedestal ? .5 : 0) * fit + s.h * 1.45 * fit;
			rimR = s.rim * fit;
			rimY = (s.pedestal ? .5 : 0) * fit + s.h * 1.45 * fit;
			tip.set(.06, 0, 0);
		};
		const startRing = (hzNow) => {
			amp = 1;
			t0 = performance.now();
			freq = 7 + hzNow / 55;
			dir = Math.random() > .5 ? 1 : -1;
		};
		let hzPending = 432;
		const hit = (hzNow) => {
			hzPending = hzNow;
			strikeAt = performance.now();
			pending = true;
		};
		api.current = {
			setBowl,
			hit
		};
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
		const setAngleFrom = (cx, cy) => {
			const r = el.getBoundingClientRect();
			centre.set(0, rimY, 0).project(camera);
			const sx = r.left + (centre.x + 1) / 2 * r.width;
			const sy = r.top + (1 - centre.y) / 2 * r.height;
			edge.set(rimR, rimY, 0).project(camera);
			const rx = Math.max(10, Math.abs(edge.x - centre.x) / 2 * r.width);
			edge.set(0, rimY, rimR).project(camera);
			const ry = Math.max(6, Math.abs(edge.y - centre.y) / 2 * r.height);
			const dx = (cx - sx) / rx;
			const dy = (cy - sy) / ry;
			angleRef.current = Math.atan2(dy, dx);
		};
		const onMove = (e) => {
			const r = el.getBoundingClientRect();
			target.y = ((e.clientX - r.left) / r.width - .5) * .2;
			target.x = ((e.clientY - r.top) / r.height - .5) * .1;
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
		let pressure = .5;
		const wrap2 = (a) => Math.atan2(Math.sin(a), Math.cos(a));
		const onDown = (e) => {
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
			dampTimer = window.setTimeout(() => {
				if (dragging && !rubbing && travelled < .15) {
					dragged = true;
					amp = 0;
					cbs.current.onDamp();
				}
			}, 420);
		};
		const onDrag = (e) => {
			if (!dragging) return;
			pressure = e.pointerType === "mouse" ? .5 : e.pressure || .5;
			const now = performance.now();
			const a = angleRef.current;
			const dth = Math.abs(wrap2(a - lastAngle));
			const dt = Math.max(.008, (now - lastMove) / 1e3);
			lastAngle = a;
			lastMove = now;
			travelled += dth;
			speedS = speedS * .7 + dth / dt * .3;
			if (!rubbing && travelled > .25) {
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
			if (dragged) window.setTimeout(() => {
				dragged = false;
			}, 60);
		};
		const onClickCapture = (e) => {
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
		const loop = (now) => {
			raf = requestAnimationFrame(loop);
			if (document.hidden) {
				last = now;
				return;
			}
			const IDLE = .26;
			let d = IDLE + Math.sin(now / 900) * .025;
			if (strikeAt >= 0) {
				const ts = (now - strikeAt) / 1e3;
				const IMPACT = .06;
				if (pending && ts >= IMPACT) {
					pending = false;
					startRing(hzPending);
				}
				if (ts > .7) strikeAt = -1;
				else if (ts < IMPACT) {
					const k = ts / IMPACT;
					d = IDLE * (1 - k * k);
				} else {
					const k = Math.min(1, (ts - IMPACT) / .64);
					d = IDLE * (1 - Math.pow(1 - k, 3));
				}
			}
			if (externalRub.current) d = .02;
			if (rubbing) {
				if (now - lastMove > 80) speedS *= .9;
				cbs.current.onRub(speedS, angleRef.current, pressure);
				d = .02;
			}
			rubLevel += ((rubbing ? Math.min(1, speedS / 4) : 0) - rubLevel) * Math.min(1, (now - last0) / 1e3 * 6);
			{
				const dtm = Math.min(.05, (now - last0) / 1e3);
				const delta = Math.atan2(Math.sin(angleRef.current - phi), Math.cos(angleRef.current - phi));
				const step = Math.max(-6 * dtm, Math.min(6 * dtm, delta * Math.min(1, dtm * 12)));
				phi += step;
			}
			last0 = now;
			const phiV = phi;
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
			mallet.position.set(.06, 0, 0).addScaledVector(away, d);
			mallet.rotation.z = -1 - d * .1;
			const dt = Math.min(.05, (now - last) / 1e3);
			last = now;
			if (!reduce) spin += dt * .12;
			cur.x += (target.x - cur.x) * Math.min(1, dt * 6);
			cur.y += (target.y - cur.y) * Math.min(1, dt * 6);
			pop = Math.min(1, pop + dt * 3.2);
			const ease = 1 - Math.pow(1 - pop, 3);
			let wob = 0;
			let squash = 0;
			if (amp > .002 && !reduce) {
				const t = (now - t0) / 1e3;
				amp = Math.exp(-t * 2.1);
				wob = amp * Math.sin(t * freq) * .13 * dir;
				squash = amp * Math.sin(t * freq * 2.1) * .035;
			} else if (amp <= .002) amp = 0;
			material.emissiveIntensity = Math.max(amp * .16, rubLevel * .1);
			const baseTilt = .24;
			pivot.rotation.x = baseTilt + cur.x + wob;
			pivot.rotation.z = wob * .6;
			pivot.rotation.y = (reduce ? 0 : Math.sin(spin) * .08) + cur.y;
			const sc = (.82 + .18 * ease) * 1;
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
			shadow.material.dispose();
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
	if (failed) return /* @__PURE__ */ jsx(BowlFace, {
		bowl,
		className: "center-bowl-face"
	});
	return /* @__PURE__ */ jsx("div", {
		ref: host,
		className: "bowl-3d",
		"aria-hidden": "true"
	});
}
// src/components/bowl-photo-hero.tsx
/** Prova: la foto vera della campana come protagonista, con colpo (schiacciamento), bagliore e vibrazione. */
function BowlPhotoHero({ bowl, hits }) {
	const ref = useRef(null);
	const wrap = useRef(null);
	useEffect(() => {
		const el = ref.current;
		if (!el || hits === 0) return;
		el.classList.remove("is-struck");
		el.offsetWidth;
		el.classList.add("is-struck");
		const w = wrap.current;
		if (w) {
			w.classList.remove("is-ringing");
			w.offsetWidth;
			w.classList.add("is-ringing");
		}
	}, [hits]);
	return /* @__PURE__ */ jsx("span", {
		className: "photo-hero",
		ref: wrap,
		children: /* @__PURE__ */ jsx("img", {
			ref,
			src: `/bowls/${bowl}.png`,
			alt: "",
			draggable: false
		})
	});
}
// src/components/chip-select.tsx
/** Selettore compatto: un pulsante col valore attuale, la scelta si apre sotto o sopra. */
function ChipSelect({ label, value, options, onChange }) {
	const [open, setOpen] = useState(false);
	const root = useRef(null);
	const listId = useId();
	const current = options.find((item) => item.id === value) ?? options[0];
	useEffect(() => {
		if (!open) return;
		const away = (event) => {
			if (!root.current?.contains(event.target)) setOpen(false);
		};
		const key = (event) => {
			if (event.key === "Escape") setOpen(false);
		};
		document.addEventListener("pointerdown", away);
		document.addEventListener("keydown", key);
		return () => {
			document.removeEventListener("pointerdown", away);
			document.removeEventListener("keydown", key);
		};
	}, [open]);
	return /* @__PURE__ */ jsxs("div", {
		className: "chip-select",
		ref: root,
		children: [/* @__PURE__ */ jsxs("button", {
			type: "button",
			className: "chip-select-button",
			"aria-haspopup": "listbox",
			"aria-expanded": open,
			"aria-controls": listId,
			onClick: () => setOpen((v) => !v),
			children: [
				/* @__PURE__ */ jsx("span", {
					className: "chip-select-label",
					children: label
				}),
				/* @__PURE__ */ jsx("span", {
					className: "chip-select-value",
					children: current?.label
				}),
				/* @__PURE__ */ jsx("svg", {
					viewBox: "0 0 12 12",
					"aria-hidden": "true",
					className: "chip-select-caret",
					children: /* @__PURE__ */ jsx("path", {
						d: "M2.5 4.5 6 8l3.5-3.5",
						fill: "none",
						stroke: "currentColor",
						strokeWidth: "1.6",
						strokeLinecap: "round",
						strokeLinejoin: "round"
					})
				})
			]
		}), open && /* @__PURE__ */ jsx("ul", {
			className: "chip-select-list",
			id: listId,
			role: "listbox",
			"aria-label": label,
			children: options.map((item) => /* @__PURE__ */ jsx("li", {
				role: "presentation",
				children: /* @__PURE__ */ jsx("button", {
					type: "button",
					role: "option",
					"aria-selected": item.id === value,
					className: item.id === value ? "chip-option is-on" : "chip-option",
					onClick: () => {
						onChange(item.id);
						setOpen(false);
					},
					children: item.label
				})
			}, item.id))
		})]
	});
}
// src/components/bowl-top.tsx
/**
* Vista dall'alto della campana: un cerchio preciso su cui girare con il dito o il mouse.
* Condivide l'angolo con la campana 3D: toccando colpisci, trascinando sfreghi, tenendo fermo smorzi.
*/
function BowlTop({ bowl, hits, angleRef, rubRef, onStrike, onRubStart, onRub, onRubEnd, onDamp }) {
	const ref = useRef(null);
	const live = useRef({
		bowl,
		hits,
		onStrike,
		onRubStart,
		onRub,
		onRubEnd,
		onDamp
	});
	useEffect(() => {
		live.current = {
			bowl,
			hits,
			onStrike,
			onRubStart,
			onRub,
			onRubEnd,
			onDamp
		};
	});
	useEffect(() => {
		const canvas = ref.current;
		if (!canvas) return;
		const g = canvas.getContext("2d");
		if (!g) return;
		const SIZE = 180;
		const dpr = Math.min(window.devicePixelRatio || 1, 2);
		canvas.width = SIZE * dpr;
		canvas.height = SIZE * dpr;
		g.scale(dpr, dpr);
		const c = SIZE / 2;
		const R = 66;
		let dragging = false;
		let rubbing = false;
		let moved = false;
		let travelled = 0;
		let lastA = 0;
		let lastT = 0;
		let speed = 0;
		let pressure = .5;
		let dampTimer = 0;
		let seenHits = live.current.hits;
		let ripple = -1;
		const angleOf = (e) => {
			const r = canvas.getBoundingClientRect();
			const x = (e.clientX - r.left) / r.width * SIZE - c;
			const y = (e.clientY - r.top) / r.height * SIZE - c;
			return Math.atan2(y, x);
		};
		const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
		const down = (e) => {
			dragging = true;
			rubbing = false;
			moved = false;
			travelled = 0;
			speed = 0;
			angleRef.current = angleOf(e);
			lastA = angleRef.current;
			lastT = performance.now();
			canvas.setPointerCapture(e.pointerId);
			window.clearTimeout(dampTimer);
			dampTimer = window.setTimeout(() => {
				if (dragging && !rubbing && travelled < .15) {
					moved = true;
					live.current.onDamp();
				}
			}, 420);
		};
		const move = (e) => {
			const a = angleOf(e);
			if (!dragging) {
				angleRef.current = a;
				return;
			}
			angleRef.current = a;
			pressure = e.pointerType === "mouse" ? .5 : e.pressure || .5;
			const now = performance.now();
			const dth = Math.abs(wrap(a - lastA));
			const dt = Math.max(.008, (now - lastT) / 1e3);
			lastA = a;
			lastT = now;
			travelled += dth;
			speed = speed * .7 + dth / dt * .3;
			if (!rubbing && travelled > .25) {
				rubbing = true;
				moved = true;
				rubRef.current = true;
				live.current.onRubStart();
			}
		};
		const up = () => {
			if (!dragging) return;
			dragging = false;
			window.clearTimeout(dampTimer);
			if (rubbing) {
				rubbing = false;
				rubRef.current = false;
				live.current.onRubEnd();
			} else if (!moved) live.current.onStrike();
		};
		canvas.addEventListener("pointerdown", down);
		canvas.addEventListener("pointermove", move);
		canvas.addEventListener("pointerup", up);
		canvas.addEventListener("pointercancel", up);
		let raf = 0;
		performance.now();
		const draw = (now) => {
			raf = requestAnimationFrame(draw);
			if (document.hidden) return;
			if (rubbing) {
				if (now - lastT > 80) speed *= .9;
				live.current.onRub(speed, angleRef.current, pressure);
			}
			if (live.current.hits !== seenHits) {
				seenHits = live.current.hits;
				ripple = now;
			}
			const tone = SHAPES[live.current.bowl].color;
			g.clearRect(0, 0, SIZE, SIZE);
			const sh = g.createRadialGradient(c, 96, R * .8, c, 96, R * 1.35);
			sh.addColorStop(0, "rgba(0,0,0,.55)");
			sh.addColorStop(1, "rgba(0,0,0,0)");
			g.fillStyle = sh;
			g.fillRect(0, 0, SIZE, SIZE);
			const body = g.createRadialGradient(76, 72, 6, c, c, 72);
			body.addColorStop(0, "#fff0cf");
			body.addColorStop(.18, tone);
			body.addColorStop(.62, shade(tone, .45));
			body.addColorStop(.86, shade(tone, .8));
			body.addColorStop(1, shade(tone, 1.15));
			g.beginPath();
			g.arc(c, c, R, 0, Math.PI * 2);
			g.fillStyle = body;
			g.fill();
			g.lineWidth = 6;
			const rim = g.createLinearGradient(24, 24, 156, 156);
			rim.addColorStop(0, "#fff1d2");
			rim.addColorStop(.5, shade(tone, 1.1));
			rim.addColorStop(1, shade(tone, .55));
			g.strokeStyle = rim;
			g.beginPath();
			g.arc(c, c, 64, 0, Math.PI * 2);
			g.stroke();
			g.lineWidth = 1;
			g.strokeStyle = "rgba(0,0,0,.35)";
			g.beginPath();
			g.arc(c, c, R * .62, 0, Math.PI * 2);
			g.stroke();
			if (ripple > 0) {
				const t = (now - ripple) / 900;
				if (t < 1) {
					g.strokeStyle = `rgba(255,214,150,${.6 * (1 - t)})`;
					g.lineWidth = 2;
					g.beginPath();
					g.arc(c, c, R * (.3 + .75 * t), 0, Math.PI * 2);
					g.stroke();
				} else ripple = -1;
			}
			const a = angleRef.current;
			const press = rubbing || rubRef.current ? 0 : 10;
			const rx = c + Math.cos(a) * (70 + press);
			const ry = c + Math.sin(a) * (70 + press);
			g.strokeStyle = "#c97d3a";
			g.lineWidth = 6;
			g.lineCap = "round";
			g.beginPath();
			g.moveTo(rx, ry);
			g.lineTo(c + Math.cos(a) * 96, c + Math.sin(a) * 96);
			g.stroke();
			const ball = g.createRadialGradient(rx - 3, ry - 3, 1, rx, ry, 11);
			ball.addColorStop(0, "#7a4d33");
			ball.addColorStop(1, "#24160e");
			g.fillStyle = ball;
			g.beginPath();
			g.arc(rx, ry, 10, 0, Math.PI * 2);
			g.fill();
		};
		raf = requestAnimationFrame(draw);
		return () => {
			cancelAnimationFrame(raf);
			window.clearTimeout(dampTimer);
			canvas.removeEventListener("pointerdown", down);
			canvas.removeEventListener("pointermove", move);
			canvas.removeEventListener("pointerup", up);
			canvas.removeEventListener("pointercancel", up);
			if (rubbing) {
				rubRef.current = false;
				live.current.onRubEnd();
			}
		};
	}, [angleRef, rubRef]);
	return /* @__PURE__ */ jsx("canvas", {
		ref,
		className: "top-view",
		role: "img",
		"aria-label": "Vista dall'alto della campana: tocca, trascina o tieni fermo sul bordo"
	});
}
function shade(hex, k) {
	const n = parseInt(hex.slice(1), 16);
	const ch = (v) => Math.max(0, Math.min(255, Math.round(v * k)));
	return `rgb(${ch(n >> 16 & 255)},${ch(n >> 8 & 255)},${ch(n & 255)})`;
}
// src/lib/keep-awake.ts
/** Tiene lo schermo acceso finché `active` è vero (Screen Wake Lock, se disponibile). */
function useWakeLock(active) {
	useEffect(() => {
		if (!active || !("wakeLock" in navigator)) return;
		let lock = null;
		let cancelled = false;
		async function request() {
			if (document.visibilityState !== "visible" || lock) return;
			try {
				const sentinel = await navigator.wakeLock.request("screen");
				if (cancelled) {
					sentinel.release();
					return;
				}
				lock = sentinel;
				sentinel.addEventListener("release", () => {
					if (lock === sentinel) lock = null;
				});
			} catch {}
		}
		request();
		document.addEventListener("visibilitychange", request);
		return () => {
			cancelled = true;
			document.removeEventListener("visibilitychange", request);
			lock?.release();
		};
	}, [active]);
}
/** Mostra i comandi play/pausa nelle notifiche e sul blocco schermo (Media Session). */
function useMediaSession(options) {
	const latest = useRef(options);
	latest.current = options;
	useEffect(() => {
		if (!options.active || !("mediaSession" in navigator)) return;
		const session = navigator.mediaSession;
		try {
			session.metadata = new MediaMetadata({
				title: "Campane",
				artist: "432 Hz"
			});
			session.setActionHandler("pause", () => {
				if (!latest.current.paused) latest.current.onToggle();
			});
			session.setActionHandler("play", () => {
				if (latest.current.paused) latest.current.onToggle();
			});
		} catch {}
		return () => {
			try {
				session.setActionHandler("pause", null);
				session.setActionHandler("play", null);
				session.metadata = null;
			} catch {}
		};
	}, [options.active]);
	useEffect(() => {
		if (!("mediaSession" in navigator)) return;
		navigator.mediaSession.playbackState = options.active ? options.paused ? "paused" : "playing" : "none";
	}, [options.active, options.paused]);
}
// src/lib/program-scheduler.ts
/** Quanto in anticipo i colpi vengono consegnati al clock audio (ms). */
var LOOKAHEAD_MS = 2e3;
var TICK_MS = 250;
/**
* Metronomo che non soffre del throttling dei timer delle schede in background:
* usa un Web Worker e, se non disponibile o bloccato, ripiega su setInterval.
*/
function createTicker(callback, ms) {
	let stopped = false;
	let worker = null;
	let fallback = null;
	let url = null;
	const startFallback = () => {
		if (stopped || fallback !== null) return;
		fallback = window.setInterval(callback, ms);
	};
	try {
		url = URL.createObjectURL(new Blob([`setInterval(()=>postMessage(0),${ms})`], { type: "text/javascript" }));
		worker = new Worker(url);
		worker.onmessage = () => {
			if (!stopped) callback();
		};
		worker.onerror = () => {
			worker?.terminate();
			worker = null;
			startFallback();
		};
	} catch {
		startFallback();
	}
	return () => {
		if (stopped) return;
		stopped = true;
		worker?.terminate();
		if (fallback !== null) window.clearInterval(fallback);
		if (url) URL.revokeObjectURL(url);
	};
}
/**
* Esegue una composizione: i colpi sono pianificati sul clock audio con un breve
* anticipo, quindi restano precisi anche se i timer della pagina rallentano.
* Restituisce la funzione che ferma il programma.
*/
function runProgram(events, elapsedMs, totalMs, handlers) {
	const origin = Date.now() - elapsedMs;
	let index = events.findIndex((event) => event.at >= elapsedMs);
	if (index < 0) index = events.length;
	const timers = /* @__PURE__ */ new Set();
	let ended = false;
	let stopTicker = () => {};
	function stop() {
		ended = true;
		stopTicker();
		timers.forEach((timer) => window.clearTimeout(timer));
		timers.clear();
	}
	stopTicker = createTicker(() => {
		if (ended) return;
		const elapsed = Date.now() - origin;
		while (index < events.length && events[index].at <= elapsed + LOOKAHEAD_MS) {
			const event = events[index];
			index += 1;
			const wait = event.at - elapsed;
			if (wait < -1500) continue;
			const delay = Math.max(0, wait);
			handlers.play(event, delay / 1e3);
			const timer = window.setTimeout(() => {
				timers.delete(timer);
				if (!ended) handlers.show(event);
			}, delay);
			timers.add(timer);
		}
		if (elapsed >= totalMs) {
			stop();
			handlers.finish();
		}
	}, TICK_MS);
	return stop;
}
var BOWLS = [
	{
		id: "ultabati",
		name: "Ultabati",
		hz: 144,
		role: "70–220 Hz · molto profonda",
		impact: .045,
		modes: [
			{
				ratio: 1,
				gain: .55,
				decay: 34,
				beatHz: .38
			},
			{
				ratio: 2.42,
				gain: .105,
				decay: 19,
				beatHz: .52
			},
			{
				ratio: 4.78,
				gain: .035,
				decay: 8
			},
			{
				ratio: 7.42,
				gain: .012,
				decay: 4
			}
		]
	},
	{
		id: "jambati",
		name: "Jambati",
		hz: 216,
		role: "80–250 Hz · persistente",
		impact: .05,
		modes: [
			{
				ratio: 1,
				gain: .5,
				decay: 30,
				beatHz: .48
			},
			{
				ratio: 2.55,
				gain: .15,
				decay: 18,
				beatHz: .72
			},
			{
				ratio: 4.86,
				gain: .048,
				decay: 8
			},
			{
				ratio: 7.58,
				gain: .018,
				decay: 4
			}
		]
	},
	{
		id: "lingam",
		name: "Lingam",
		hz: 288,
		role: "100–400 Hz · rilievo centrale",
		impact: .055,
		modes: [
			{
				ratio: 1,
				gain: .48,
				decay: 22,
				beatHz: .58
			},
			{
				ratio: 3.18,
				gain: .17,
				decay: 15,
				beatHz: .82
			},
			{
				ratio: 4.92,
				gain: .055,
				decay: 7
			},
			{
				ratio: 7.72,
				gain: .02,
				decay: 3.8
			}
		]
	},
	{
		id: "thadobati",
		name: "Thadobati",
		hz: 432,
		role: "120–500 Hz · molti parziali",
		impact: .065,
		modes: [
			{
				ratio: 1,
				gain: .43,
				decay: 24,
				beatHz: .76
			},
			{
				ratio: 2.76,
				gain: .18,
				decay: 16,
				beatHz: 1.05
			},
			{
				ratio: 4.82,
				gain: .075,
				decay: 8
			},
			{
				ratio: 7.5,
				gain: .03,
				decay: 4.5
			},
			{
				ratio: 10.68,
				gain: .012,
				decay: 2.8
			}
		]
	},
	{
		id: "manipuri",
		name: "Manipuri",
		hz: 540,
		role: "200–800 Hz · brillante",
		impact: .075,
		modes: [
			{
				ratio: 1,
				gain: .42,
				decay: 11,
				beatHz: .9
			},
			{
				ratio: 2.98,
				gain: .16,
				decay: 8,
				beatHz: 1.2
			},
			{
				ratio: 4.96,
				gain: .07,
				decay: 4.8
			},
			{
				ratio: 7.64,
				gain: .026,
				decay: 2.8
			}
		]
	},
	{
		id: "mani",
		name: "Mani",
		hz: 576,
		role: "spessa · un armonico",
		impact: .05,
		modes: [
			{
				ratio: 1,
				gain: .52,
				decay: 16,
				beatHz: .65
			},
			{
				ratio: 2.18,
				gain: .12,
				decay: 11,
				beatHz: .9
			},
			{
				ratio: 4.72,
				gain: .045,
				decay: 5.8
			},
			{
				ratio: 7.28,
				gain: .015,
				decay: 3.2
			}
		]
	},
	{
		id: "naga",
		name: "Naga",
		hz: 648,
		role: "300–1000 Hz · acuta",
		impact: .07,
		modes: [
			{
				ratio: 1,
				gain: .4,
				decay: 8,
				beatHz: 1.05
			},
			{
				ratio: 3.12,
				gain: .17,
				decay: 6,
				beatHz: 1.45
			},
			{
				ratio: 4.98,
				gain: .08,
				decay: 3.8
			},
			{
				ratio: 7.82,
				gain: .032,
				decay: 2.2
			},
			{
				ratio: 10.8,
				gain: .014,
				decay: 1.5
			}
		]
	}
];
var BOWL_BY_ID = Object.fromEntries(BOWLS.map((bowl) => [bowl.id, bowl]));
var FLOOR = 1e-4;
var ctx = null;
var master = null;
var bed = null;
var noiseBuffer = null;
var AMBIENTS = [
	{
		id: "nessuno",
		label: "Nessuno"
	},
	{
		id: "acqua",
		label: "Acqua"
	},
	{
		id: "ruscello",
		label: "Ruscello"
	},
	{
		id: "pioggia",
		label: "Pioggia"
	},
	{
		id: "onde",
		label: "Onde"
	},
	{
		id: "vento",
		label: "Vento"
	}
];
/** hp/lp: filtri; lfo: oscillazione lenta del filtro; scale: volume relativo */
var AMBIENT_TUNING = {
	acqua: {
		hp: 140,
		lp: 1400,
		lfo: .12,
		depth: 160,
		scale: 1,
		seconds: 12
	},
	ruscello: {
		hp: 180,
		lp: 5200,
		lfo: .15,
		depth: 500,
		scale: .9,
		seconds: 12
	},
	pioggia: {
		hp: 350,
		lp: 10500,
		lfo: .05,
		depth: 900,
		scale: .8,
		seconds: 12
	},
	onde: {
		hp: 45,
		lp: 6500,
		lfo: .06,
		depth: 600,
		scale: 1,
		seconds: 18
	},
	vento: {
		hp: 120,
		lp: 950,
		lfo: .09,
		depth: 320,
		scale: .9,
		seconds: 14
	}
};
var ambientKind = "acqua";
var ambientBuffers = {};
var voices = /* @__PURE__ */ new Map();
var sustaining = /* @__PURE__ */ new Set();
var masterLevel = .72;
var waterMix = .62;
var inBath = false;
var bathTimers = [];
var bathPulse = null;
var water = null;
/** Risposta all'impulso sintetica: coda di rumore che decade, resa più scura nel tempo. */
function makeImpulse(audio, seconds) {
	const length = Math.floor(audio.sampleRate * seconds);
	const buffer = audio.createBuffer(2, length, audio.sampleRate);
	const preDelay = Math.floor(audio.sampleRate * .02);
	for (let channel = 0; channel < 2; channel += 1) {
		const data = buffer.getChannelData(channel);
		let smooth = 0;
		for (let i = preDelay; i < length; i += 1) {
			const t = (i - preDelay) / (length - preDelay);
			smooth = smooth * .62 + (Math.random() * 2 - 1) * .38;
			data[i] = smooth * Math.pow(1 - t, 3.2);
		}
	}
	return buffer;
}
function context() {
	if (!ctx) {
		ctx = new (window.AudioContext || window.webkitAudioContext)();
		master = ctx.createGain();
		master.gain.value = masterLevel;
		bed = ctx.createGain();
		bed.gain.value = masterLevel;
		const comp = ctx.createDynamicsCompressor();
		comp.threshold.value = -8;
		comp.knee.value = 12;
		comp.ratio.value = 1.6;
		comp.attack.value = .02;
		comp.release.value = .4;
		const delay = ctx.createDelay(.08);
		delay.delayTime.value = .037;
		const feedback = ctx.createGain();
		feedback.gain.value = .28;
		const damp = ctx.createBiquadFilter();
		damp.type = "lowpass";
		damp.frequency.value = 1800;
		const room = ctx.createConvolver();
		room.buffer = makeImpulse(ctx, 3.4);
		const roomGain = ctx.createGain();
		roomGain.gain.value = .16;
		master.connect(comp);
		master.connect(room);
		room.connect(roomGain);
		roomGain.connect(comp);
		master.connect(delay);
		delay.connect(damp);
		damp.connect(feedback);
		feedback.connect(delay);
		damp.connect(comp);
		comp.connect(ctx.destination);
		bed.connect(ctx.destination);
	}
	return ctx;
}
async function unlock() {
	const audio = context();
	if (audio.state !== "running") await audio.resume();
}
function releaseVoice(voice, delayMs) {
	window.setTimeout(() => {
		for (const osc of voice.oscs) {
			try {
				osc.stop();
			} catch {}
			osc.disconnect();
		}
		for (const gain of voice.gains) gain.disconnect();
		voice.choke.disconnect();
	}, delayMs);
}
function stopVoice(id, fadeSec, at) {
	const voice = voices.get(id);
	const audio = ctx;
	if (!voice || !audio) return;
	voices.delete(id);
	const now = audio.currentTime;
	if (at !== void 0 && at > now + .005) {
		voice.choke.gain.setTargetAtTime(0, at, .012);
		releaseVoice(voice, (at - now) * 1e3 + 300);
		return;
	}
	if (voice.startsAt > now) voice.choke.gain.value = 0;
	const end = now + fadeSec;
	for (const gain of voice.gains) {
		const current = Math.max(gain.gain.value, FLOOR);
		gain.gain.cancelScheduledValues(now);
		gain.gain.setValueAtTime(current, now);
		gain.gain.exponentialRampToValueAtTime(FLOOR, end);
	}
	releaseVoice(voice, fadeSec * 1e3 + 80);
}
/** `delaySec`: tra quanti secondi suona, sul clock audio (preciso anche a pagina in background). */
/** spot = angolo del colpo sul bordo (radianti): cambia timbro, intonazione minima e posizione stereo. */
function strike(id, velocity = 1, delaySec = 0, spot = .5) {
	const audio = context();
	const output = master;
	if (!output) return;
	if (audio.state !== "running") audio.resume();
	const bowl = BOWL_BY_ID[id];
	const now = audio.currentTime + Math.max(0, delaySec);
	stopVoice(id, .05, delaySec > 0 ? now : void 0);
	const dest = audio.createGain();
	const pan = audio.createStereoPanner();
	pan.pan.value = Math.cos(spot) * .4;
	dest.connect(pan);
	pan.connect(output);
	const bright = .5 + .5 * Math.cos(spot - .9);
	const hold = sustaining.has(id);
	const oscs = [];
	const gains = [];
	if (!noiseBuffer) {
		const length = Math.floor(audio.sampleRate * .14);
		noiseBuffer = audio.createBuffer(1, length, audio.sampleRate);
		const data = noiseBuffer.getChannelData(0);
		for (let i = 0; i < length; i += 1) data[i] = Math.random() * 2 - 1;
	}
	const noise = audio.createBufferSource();
	noise.buffer = noiseBuffer;
	const tick = audio.createBiquadFilter();
	tick.type = "lowpass";
	tick.frequency.value = Math.min(2800, Math.max(220, bowl.hz * (1.8 + 1.6 * bright)));
	const tickGain = audio.createGain();
	const bed = inBath ? .32 : 1;
	tickGain.gain.setValueAtTime(bowl.impact * bed, now);
	tickGain.gain.exponentialRampToValueAtTime(FLOOR, now + .075);
	noise.connect(tick);
	tick.connect(tickGain);
	tickGain.connect(dest);
	noise.start(now);
	noise.stop(now + .14);
	for (const [index, mode] of bowl.modes.entries()) {
		const splitHz = mode.beatHz ?? 0;
		const tones = splitHz > 0 ? [{
			offset: 0,
			share: .7
		}, {
			offset: splitHz,
			share: .3
		}] : [{
			offset: 0,
			share: 1
		}];
		for (const tone of tones) {
			const osc = audio.createOscillator();
			osc.type = "sine";
			osc.frequency.value = bowl.hz * mode.ratio + tone.offset;
			osc.detune.value = Math.sin(spot) * 4 * (index + 1);
			const gain = audio.createGain();
			const level = mode.gain * tone.share * bed * Math.min(1, Math.max(.05, velocity)) * (index === 0 ? 1 : .55 + .9 * bright);
			gain.gain.setValueAtTime(FLOOR, now);
			gain.gain.exponentialRampToValueAtTime(level, now + (index === 0 ? .018 : .024));
			if (hold && index === 0) gain.gain.exponentialRampToValueAtTime(Math.max(level * .72, FLOOR), now + 3.2);
			else gain.gain.exponentialRampToValueAtTime(FLOOR, now + mode.decay);
			osc.connect(gain);
			gain.connect(dest);
			osc.start(now);
			if (!(hold && index === 0)) osc.stop(now + mode.decay + .2);
			oscs.push(osc);
			gains.push(gain);
		}
	}
	voices.set(id, {
		oscs,
		gains,
		choke: dest,
		startsAt: now
	});
}
function setSustain(id, on) {
	if (on) {
		sustaining.add(id);
		strike(id);
		return;
	}
	sustaining.delete(id);
	stopVoice(id, 2.8);
}
function setWater(level) {
	waterMix = Math.min(1, Math.max(0, level));
	if (!water || !ctx) return;
	water.gain.gain.setTargetAtTime((.08 + waterMix * .34) * water.scale, ctx.currentTime, .08);
}
function setMaster(level) {
	masterLevel = Math.min(1, Math.max(0, level));
	if (!ctx) return;
	if (master) master.gain.setTargetAtTime(masterLevel, ctx.currentTime, .04);
	if (bed) bed.gain.setTargetAtTime(masterLevel, ctx.currentTime, .04);
}
function stopBath() {
	inBath = false;
	for (const timer of bathTimers) window.clearTimeout(timer);
	bathTimers = [];
	if (bathPulse !== null) {
		window.clearInterval(bathPulse);
		bathPulse = null;
	}
}
/** Sintetizza un canale dell'ambiente. Ogni canale usa numeri casuali propri, così il suono è largo e non "dentro la testa". */
function renderAmbientChannel(kind, rate, length, channel) {
	const raw = new Float32Array(length);
	const seconds = length / rate;
	const cyc = (f) => Math.max(1, Math.round(f * seconds)) / seconds;
	const phase = () => Math.random() * Math.PI * 2;
	if (kind === "acqua") {
		let body = 0;
		let trickle = 0;
		let drop = 0;
		let sinceDrop = rate;
		const lfo = cyc(.13);
		const ph = phase();
		for (let i = 0; i < length; i += 1) {
			const white = Math.random() * 2 - 1;
			body = body * .992 + white * .008;
			trickle = trickle * .9 + white * .045;
			const t = i / rate;
			const swell = .86 + .14 * Math.sin(Math.PI * 2 * lfo * t + ph);
			sinceDrop += 1;
			if (sinceDrop > rate * .7 && Math.random() < 1 / (rate * .9)) {
				drop = .25;
				sinceDrop = 0;
			}
			drop *= .9994;
			raw[i] = (body * 1.4 + trickle * .18) * swell + trickle * drop * .35;
		}
	} else if (kind === "ruscello") {
		let body = 0;
		let mid = 0;
		const freqs = [
			cyc(.37),
			cyc(.83),
			cyc(1.9)
		];
		const phases = [
			phase(),
			phase(),
			phase()
		];
		for (let i = 0; i < length; i += 1) {
			const white = Math.random() * 2 - 1;
			body = body * .7 + white * .3;
			mid = mid * .96 + white * .04;
			const t = i / rate;
			const flow = .7 + .15 * Math.sin(2 * Math.PI * freqs[0] * t + phases[0]) + .1 * Math.sin(2 * Math.PI * freqs[1] * t + phases[1]) + .05 * Math.sin(2 * Math.PI * freqs[2] * t + phases[2]);
			raw[i] = (body * .25 + mid * 1.6) * flow;
		}
		const bubbles = Math.floor(seconds * 85);
		for (let n = 0; n < bubbles; n += 1) {
			const at = Math.floor(Math.random() * length);
			const f0 = 220 + Math.pow(Math.random(), 1.6) * 2600;
			const rise = 6 + Math.random() * 22;
			const dur = Math.floor(rate * (.02 + Math.random() * .07));
			const amp = (.012 + Math.pow(Math.random(), 2.2) * .1) * (1 - Math.min(.6, f0 / 5e3));
			let ph = Math.random() * Math.PI * 2;
			for (let k = 0; k < dur; k += 1) {
				const t = k / rate;
				const u = k / dur;
				const env = Math.min(1, u * 9) * Math.exp(-u * 3.2);
				ph += 2 * Math.PI * f0 * (1 + rise * t) / rate;
				raw[(at + k) % length] += Math.sin(ph) * env * amp;
			}
		}
		const splashes = Math.floor(seconds * 4);
		for (let n = 0; n < splashes; n += 1) {
			const at = Math.floor(Math.random() * length);
			const dur = Math.floor(rate * (.025 + Math.random() * .04));
			const color = .25 + Math.random() * .5;
			const amp = .03 + Math.random() * .07;
			let lp = 0;
			for (let k = 0; k < dur; k += 1) {
				lp += color * (Math.random() * 2 - 1 - lp);
				raw[(at + k) % length] += lp * Math.sin(Math.PI * k / dur) * amp;
			}
		}
	} else if (kind === "pioggia") {
		let hiss = 0;
		let roof = 0;
		const f1 = cyc(.07);
		const f2 = cyc(.19);
		const p1 = phase();
		const p2 = phase();
		for (let i = 0; i < length; i += 1) {
			const white = Math.random() * 2 - 1;
			hiss = hiss * .5 + white * .5;
			roof = roof * .97 + white * .03;
			const t = i / rate;
			const breath = 1 + .22 * Math.sin(2 * Math.PI * f1 * t + p1) + .12 * Math.sin(2 * Math.PI * f2 * t + p2);
			raw[i] = (hiss * .42 + roof * 2.4) * breath;
		}
		const drops = Math.floor(seconds * 190);
		for (let n = 0; n < drops; n += 1) {
			const at = Math.floor(Math.random() * length);
			const amp = .12 + Math.pow(Math.random(), 3) * 1.5;
			const kind3 = Math.random();
			if (kind3 < .68) {
				const dur = Math.floor(rate * (.008 + Math.random() * .012));
				const tau = rate * (.0015 + Math.random() * .0025);
				const color = .15 + Math.random() * .7;
				let lp = 0;
				for (let k = 0; k < dur; k += 1) {
					lp += color * (Math.random() * 2 - 1 - lp);
					raw[(at + k) % length] += lp * Math.exp(-k / tau) * amp * 1.6;
				}
			} else if (kind3 < .94) {
				const f = 1800 + Math.random() * 3600;
				const dur = Math.floor(rate * .03);
				const tau = rate * (.005 + Math.random() * .006);
				for (let k = 0; k < dur; k += 1) raw[(at + k) % length] += Math.sin(2 * Math.PI * f * k / rate) * Math.exp(-k / tau) * amp * .45;
			} else {
				const f0 = 320 + Math.random() * 600;
				const dur = Math.floor(rate * .09);
				const tau = rate * .02;
				let ph = 0;
				for (let k = 0; k < dur; k += 1) {
					ph += 2 * Math.PI * f0 * (1 + .5 * (k / dur)) / rate;
					raw[(at + k) % length] += Math.sin(ph) * Math.exp(-k / tau) * amp * .5;
				}
			}
		}
	} else if (kind === "onde") {
		const starts = [
			.5,
			6.3,
			12.2
		].map((t) => (t + channel * .35 + (Math.random() - .5) * .5) % seconds);
		const lengths = [
			5.8,
			5.9,
			6.1
		];
		const forces = [
			0,
			1,
			2
		].map(() => .72 + Math.random() * .28);
		const env = new Float32Array(length);
		for (let i = 0; i < length; i += 1) {
			const t = i / rate;
			let e = 0;
			for (let w = 0; w < 3; w += 1) {
				const u = ((t - starts[w]) % seconds + seconds) % seconds / lengths[w];
				if (u >= 1) continue;
				const swell = u < .3 ? Math.pow(Math.sin(u / .3 * (Math.PI / 2)), 1.8) : Math.exp(-(u - .3) * 4.2);
				e += swell * forces[w];
			}
			env[i] = e;
		}
		let body = 0;
		let rumble = 0;
		let fizz = 0;
		for (let i = 0; i < length; i += 1) {
			const e = Math.min(1.2, env[i]);
			const white = Math.random() * 2 - 1;
			const cutoff = 500 + 4200 * Math.pow(e, 1.3);
			body += (1 - Math.exp(-2 * Math.PI * cutoff / rate)) * (white - body);
			rumble = (rumble + white * .02) * .998;
			if (Math.random() < .0035 * e * e) fizz += (Math.random() - .5) * .8;
			fizz *= .9;
			raw[i] = body * (.05 + 1.8 * e) + rumble * (1.5 + 4 * e) + fizz * .5;
		}
	} else {
		let pink = 0;
		let low = 0;
		let y1 = 0;
		let y2 = 0;
		const slow = cyc(1 / 7);
		const quick = cyc(1 / 3.1);
		const ph = phase();
		for (let i = 0; i < length; i += 1) {
			const white = Math.random() * 2 - 1;
			pink = pink * .96 + white * .04;
			low = low * .9995 + white * 5e-4;
			const t = i / rate;
			const gust = .35 + .65 * Math.pow(.5 + .5 * Math.sin(2 * Math.PI * slow * t + .8 * Math.sin(2 * Math.PI * quick * t) + ph), 1.6);
			const centre = 520 + 380 * gust;
			const r = .9985;
			const y = 2 * r * Math.cos(2 * Math.PI * centre / rate) * y1 - r * r * y2 + white * .0014999999999999458 * .5;
			y2 = y1;
			y1 = y;
			raw[i] = (pink * 1.6 + low * 8) * gust + y * 4.5 * gust * gust;
		}
	}
	return raw;
}
/** Filtra nella banda dell'ambiente, in modo circolare (nessuno stacco quando il suono ricomincia). */
function bandLimit(raw, rate, hp, lp) {
	const length = raw.length;
	const tmp = new Float32Array(length * 2);
	tmp.set(raw, 0);
	tmp.set(raw, length);
	const hpA = Math.exp(-2 * Math.PI * hp / rate);
	const lpB = 1 - Math.exp(-2 * Math.PI * lp / rate);
	for (let pass = 0; pass < 2; pass += 1) {
		let y = 0;
		let xPrev = 0;
		for (let i = 0; i < tmp.length; i += 1) {
			const x = tmp[i];
			y = hpA * (y + x - xPrev);
			xPrev = x;
			tmp[i] = y;
		}
		let l = 0;
		for (let i = 0; i < tmp.length; i += 1) {
			l += lpB * (tmp[i] - l);
			tmp[i] = l;
		}
	}
	return tmp.slice(length);
}
/** Costruisce 12-18 secondi di ambiente stereo che si ripetono senza stacchi. */
function buildAmbient(audio, kind) {
	const cached = ambientBuffers[kind];
	if (cached) return cached;
	const rate = audio.sampleRate;
	const tune = AMBIENT_TUNING[kind];
	const length = Math.floor(rate * tune.seconds);
	const buffer = audio.createBuffer(2, length, rate);
	const channels = [0, 1].map((channel) => bandLimit(renderAmbientChannel(kind, rate, length, channel), rate, tune.hp, tune.lp));
	let energy = 0;
	for (const data of channels) for (let i = 0; i < length; i += 1) energy += data[i] * data[i];
	const gainTo = .14 / (Math.sqrt(energy / (length * 2)) || 1e-4);
	channels.forEach((data, c) => {
		const out = buffer.getChannelData(c);
		for (let i = 0; i < length; i += 1) out[i] = Math.tanh(data[i] * gainTo) * .9;
	});
	ambientBuffers[kind] = buffer;
	return buffer;
}
function startWater() {
	if (ambientKind === "nessuno") return;
	const audio = context();
	const dest = bed;
	if (!dest || water) return;
	const tuning = AMBIENT_TUNING[ambientKind];
	const src = audio.createBufferSource();
	src.buffer = buildAmbient(audio, ambientKind);
	src.loop = true;
	const high = audio.createBiquadFilter();
	high.type = "highpass";
	high.frequency.value = tuning.hp;
	const low = audio.createBiquadFilter();
	low.type = "lowpass";
	low.frequency.value = tuning.lp;
	const lfo = audio.createOscillator();
	lfo.frequency.value = tuning.lfo;
	const lfoGain = audio.createGain();
	lfoGain.gain.value = tuning.depth;
	lfo.connect(lfoGain);
	lfoGain.connect(low.frequency);
	const gain = audio.createGain();
	const now = audio.currentTime;
	gain.gain.value = .04;
	gain.gain.setValueAtTime(.04, now);
	gain.gain.linearRampToValueAtTime((.08 + waterMix * .34) * tuning.scale, now + 1.2);
	src.connect(high);
	high.connect(low);
	low.connect(gain);
	gain.connect(dest);
	src.start(now);
	lfo.start(now);
	water = {
		src,
		high,
		low,
		gain,
		lfo,
		scale: tuning.scale
	};
}
/** Cambia l'ambiente: se sta già suonando, passa al nuovo con una breve dissolvenza. */
function setAmbient(kind) {
	const was = water !== null;
	ambientKind = kind;
	if (was) stopWater(1.2);
	if (kind !== "nessuno" && was) startWater();
}
function stopWater(fadeSec) {
	if (!water || !ctx) return;
	const node = water;
	water = null;
	const now = ctx.currentTime;
	const end = now + fadeSec;
	const current = Math.max(node.gain.gain.value, FLOOR);
	node.gain.gain.cancelScheduledValues(now);
	node.gain.gain.setValueAtTime(current, now);
	node.gain.gain.exponentialRampToValueAtTime(FLOOR, end);
	window.setTimeout(() => {
		try {
			node.src.stop();
		} catch {}
		node.src.disconnect();
		node.high.disconnect();
		node.low.disconnect();
		node.gain.disconnect();
		try {
			node.lfo.stop();
		} catch {}
		node.lfo.disconnect();
	}, fadeSec * 1e3 + 80);
}
var rub = null;
/** Quanto la campana è "entrata in risonanza": sale con i giri ben fatti, scende se si sbaglia. */
var rubEnergy = 0;
var rubLastAt = 0;
/** Inizia a sfregare il bordo: un suono continuo che cresce piano. */
function startRub(id) {
	const audio = context();
	const output = master;
	if (!output) return;
	if (audio.state !== "running") audio.resume();
	stopRub(.2);
	rubEnergy = 0;
	rubLastAt = performance.now();
	const bowl = BOWL_BY_ID[id];
	const now = audio.currentTime;
	const out = audio.createGain();
	out.gain.value = 0;
	const pan = audio.createStereoPanner();
	out.connect(pan);
	pan.connect(output);
	const partials = [];
	const oscs = [];
	for (const [index, mode] of bowl.modes.slice(0, 3).entries()) {
		const g = audio.createGain();
		g.gain.value = index === 0 ? 1 : .1;
		g.connect(out);
		partials.push(g);
		const tones = mode.beatHz && index === 0 ? [0, mode.beatHz] : [0];
		for (const offset of tones) {
			const osc = audio.createOscillator();
			osc.type = "sine";
			osc.frequency.value = bowl.hz * mode.ratio + offset;
			osc.connect(g);
			osc.start(now);
			oscs.push(osc);
		}
	}
	if (!noiseBuffer) {
		const length = Math.floor(audio.sampleRate * .14);
		noiseBuffer = audio.createBuffer(1, length, audio.sampleRate);
		const data = noiseBuffer.getChannelData(0);
		for (let i = 0; i < length; i += 1) data[i] = Math.random() * 2 - 1;
	}
	const noise = audio.createBufferSource();
	noise.buffer = noiseBuffer;
	noise.loop = true;
	const band = audio.createBiquadFilter();
	band.type = "bandpass";
	band.frequency.value = bowl.hz * 2;
	band.Q.value = 8;
	const noiseGain = audio.createGain();
	noiseGain.gain.value = 0;
	noise.connect(band);
	band.connect(noiseGain);
	noiseGain.connect(out);
	noise.start(now);
	rub = {
		id,
		out,
		pan,
		partials,
		oscs,
		noise,
		noiseGain,
		band
	};
}
/**
* speed: velocità angolare del batacchio (rad/s), angle: punto del bordo, pressure: 0-1.
* Come sulla campana vera: lenti e leggeri il suono cresce pulito; troppo veloci o troppo premuti diventa stridulo e cala.
*/
function updateRub(speed, angle, pressure = .5) {
	if (!rub || !master) return;
	const now = context().currentTime;
	const clamp = (x) => Math.min(1, Math.max(0, x));
	const tooFast = clamp((speed - 6) / 4);
	const tooHard = clamp((pressure - .7) / .3);
	const screech = Math.min(1, tooFast + tooHard);
	const drive = clamp(speed / 1) * (1 - .65 * tooFast);
	const grip = .55 + .45 * clamp(pressure / .45);
	const nowMs = performance.now();
	const dt = Math.min(.1, (nowMs - rubLastAt) / 1e3);
	rubLastAt = nowMs;
	rubEnergy = clamp(rubEnergy + dt * (drive > .45 && screech < .3 ? .2 : -.35));
	const amp = drive * grip * (1 - .35 * tooHard) * (.3 + .7 * rubEnergy);
	const bright = .5 + .5 * Math.cos(angle - .9);
	const bed = inBath ? .4 : 1;
	rub.out.gain.setTargetAtTime(Math.pow(amp, .8) * .42 * bed, now, amp > .05 ? .5 : .9);
	rub.partials[0]?.gain.setTargetAtTime(1 - .25 * screech, now, .1);
	rub.partials[1]?.gain.setTargetAtTime(.06 + .45 * amp * bright + .7 * screech, now, .2);
	rub.partials[2]?.gain.setTargetAtTime(.02 + .25 * amp * amp * bright + .8 * screech, now, .2);
	rub.noiseGain.gain.setTargetAtTime(amp * .012 + screech * .06, now, .15);
	rub.band.frequency.setTargetAtTime(BOWL_BY_ID[rub.id].hz * (2 + 3 * screech), now, .2);
	rub.pan.pan.setTargetAtTime(Math.cos(angle) * .4, now, .15);
}
function stopRub(fadeSec = 1.4) {
	if (!rub) return;
	const now = context().currentTime;
	const current = rub;
	rub = null;
	current.out.gain.cancelScheduledValues(now);
	current.out.gain.setTargetAtTime(0, now, fadeSec / 3);
	const end = now + fadeSec + .5;
	for (const osc of current.oscs) osc.stop(end);
	current.noise.stop(end);
}
/** Smorza la campana posando la mano: il suono si spegne in pochi decimi di secondo. */
function damp(id) {
	sustaining.delete(id);
	stopVoice(id, .35);
}
function silence() {
	stopRub(.6);
	stopBath();
	stopWater(2.2);
	for (const id of BOWLS) {
		sustaining.delete(id.id);
		stopVoice(id.id, 1.8);
	}
}
function fadeOut(seconds = 6) {
	stopBath();
	stopWater(seconds);
	for (const id of [...sustaining]) sustaining.delete(id);
	for (const id of BOWLS) stopVoice(id.id, seconds);
}
// src/lib/songs.ts
var IDS$1 = [
	"ultabati",
	"jambati",
	"lingam",
	"thadobati",
	"manipuri",
	"mani",
	"naga"
];
/**
* Brani già pronti. Ogni numero è una campana (0 Ultabati … 6 Naga), "-" è una pausa di un battito,
* "a+b" suona due campane quasi insieme, il suffisso "p" è piano e "f" è forte.
*/
var SONGS = [
	{
		id: "alba",
		title: "Alba",
		detail: "Sale piano dalle basse alle acute",
		beat: 2800,
		sections: [
			{
				notes: "0p - 1p - 2p - 3 - - -",
				repeat: 2,
				gain: .85
			},
			{
				notes: "3 - 4 - 5 - 4 - 3 - - -",
				repeat: 2,
				with: "0p - - - - - - - - - - -"
			},
			{
				notes: "4 - 5 - 6f - 5 - 4 - 3 - - -",
				with: "1+2p - - - - - 0p - - - - - -"
			},
			{
				notes: "3p - 2p - 1p - 0p - - - - -",
				gain: .8
			}
		]
	},
	{
		id: "ninnananna",
		title: "Ninna nanna",
		detail: "Tempo di valzer, dondola dolce",
		beat: 1900,
		sections: [
			{
				notes: "0p - - 2p - - 3p - - - - -",
				gain: .7
			},
			{
				notes: "3f 5p 4p 3f 5p 4p 2f 4p 3p - - -",
				repeat: 3,
				with: "1p - - - - - - - - - - -"
			},
			{
				notes: "5f 6p 5p 4f 5p 4p 3f 4p 3p - - -",
				repeat: 2,
				with: "2+3p - - - - - - - - - - -"
			},
			{
				notes: "3p 2p - 0p - - - - -",
				gain: .6
			}
		]
	},
	{
		id: "onde",
		title: "Onde",
		detail: "Coppie che vanno e vengono",
		beat: 3300,
		sections: [
			{
				notes: "0+1+2 - - 1+2+3 - - 2+3+5 - - 3+6 - - - -",
				repeat: 2,
				gain: .9
			},
			{ notes: "3+6 - - 2+3+5 - - 1+2+3 - - 0+1+2f - - - - -" },
			{
				notes: "0+2p - - - - - - -",
				gain: .7
			}
		]
	},
	{
		id: "campanile",
		title: "Campanile",
		detail: "Rintocchi lenti e risposte",
		beat: 1900,
		sections: [
			{
				notes: "1+2+3f - - - - - 3 - - - - - 3p - - - - - - -",
				repeat: 2
			},
			{
				notes: "0+2f - - - - - 2 - 3 - 4f - - - - - - -",
				repeat: 2,
				gain: .95
			},
			{
				notes: "3p - - - - - 1p - - - - - 0p - - - - - - - - -",
				gain: .8
			}
		]
	},
	{
		id: "mantra",
		title: "Mantra",
		detail: "Un battito costante e regolare",
		beat: 3e3,
		sections: [
			{
				notes: "3p - 2p - 3p - 2p - 3p - 2p - 6p - - -",
				repeat: 5,
				gain: .9,
				with: "0p - - - - - - - - - - - - - - -  - - - - - - - - 1p - - - - - - -"
			},
			{
				notes: "3 - 2 - 3 - 2 - 4f - 3 - 2 - - -",
				repeat: 2,
				with: "0+1p - - - - - - - - - - - - - -"
			},
			{
				notes: "3p - - - 2p - - - 0p - - - - - - -",
				gain: .7
			}
		]
	},
	{
		id: "sera",
		title: "Sera",
		detail: "Scende lenta verso il silenzio",
		beat: 3e3,
		sections: [
			{
				notes: "6p - 5p - 4 - 3 - 2 - 1 - 0f - - - - -",
				repeat: 2
			},
			{
				notes: "0+2 - - - 1+3 - - - 0+1+2f - - - - - - -",
				gain: .85
			},
			{
				notes: "1p - - 0p - - - - - - -",
				gain: .6
			}
		]
	},
	{
		id: "rugiada",
		title: "Rugiada",
		detail: "Gocce acute e leggere, senza fretta",
		beat: 1700,
		sections: [
			{
				notes: "6p - - - 4p - - - 5p - - - - 6p - - - 4p - - - - 5p - - -",
				repeat: 3,
				gain: .9,
				with: "- - - 3p - - - - - 3+5p - - - - -"
			},
			{
				notes: "4p - - - 5p - - - 6p - - - 5p - - - - 4p - - -",
				repeat: 2,
				gain: .75
			},
			{
				notes: "4p - - - - - - 3p - - - - - - -",
				gain: .5
			}
		]
	},
	{
		id: "cammino",
		title: "Cammino",
		detail: "La stessa frase, un gradino più in alto",
		beat: 2e3,
		sections: [
			{
				notes: "0p 1p 2p 1p 0p - 1p 2p 3p 2p 1p - - -",
				gain: .8
			},
			{
				notes: "0 1 2 1 0 - 1 2 3 2 1 - - -",
				shift: 1
			},
			{
				notes: "0 1 2 1 0 - 1 2 3 2 1 - - -",
				shift: 2,
				with: "0p - - - - - - -"
			},
			{
				notes: "0 1 2 1 0 - 1 2 3 2 1 - - -",
				shift: 3,
				gain: 1.1,
				with: "1+2p - - - - - - - 0p - - - - -"
			},
			{
				notes: "0p 1p 2p 1p 0p - - - - -",
				shift: 0,
				gain: .6
			}
		]
	},
	{
		id: "tempio",
		title: "Tempio",
		detail: "Suoni profondi e lunghi, coppie lente",
		beat: 3500,
		sections: [
			{
				notes: "0p - - - - - 1p - - - - - 2p - - - - -",
				gain: .8
			},
			{ notes: "0+1+2 - - - 1+2+3 - - - 2+3+5 - - - 3+5f - - - - -" },
			{
				notes: "1+2p - - - - - 0+1p - - - - - - - -",
				gain: .6
			}
		]
	},
	{
		id: "stelle",
		title: "Stelle",
		detail: "Domande basse, risposte luminose",
		beat: 1800,
		sections: [
			{
				notes: "1p - - 3+5p - - - - - 2p - - 3+5p - - - - - 3p - - 3+6p - - - - - -",
				gain: .85
			},
			{
				notes: "3+6 - - 3 - - - - - 3+5 - - 2 - - - - - 2+3+5f - - 1 - - - - - -",
				gain: .95
			},
			{
				notes: "3p - - 6p - - - - - 0p - - - - - - -",
				gain: .5
			}
		]
	},
	{
		id: "risveglio",
		title: "Risveglio",
		detail: "Il ritmo accelera piano, poi si ferma",
		beat: 3800,
		sections: [
			{
				notes: "2p - - 3p - - 4p - -",
				gain: .7
			},
			{
				notes: "2 - 3 - 4 - 3 - 4 -",
				beat: 2800
			},
			{
				notes: "3 4 5 4 3 4 5 4 3 5",
				beat: 2e3,
				gain: 1.05
			},
			{
				notes: "4 5 6 5 4 5 6 5 6f",
				beat: 1500,
				gain: 1.1
			},
			{
				notes: "2+3+5f - - - - - - - - - 1+2p - - - - - - 0+1p - - - - - - - -",
				beat: 3200,
				gain: .8
			}
		]
	},
	{
		id: "notte",
		title: "Notte",
		detail: "Pochi suoni bassi, molto silenzio",
		beat: 3200,
		sections: [
			{
				notes: "0+1+2p - - - 1p - - - 0p - - - 2p - - -",
				repeat: 2,
				gain: .6
			},
			{
				notes: "2p - 3p - - - 2p - 1p - - -",
				repeat: 2,
				gain: .6
			},
			{
				notes: "0p - - - - - - -",
				gain: .5
			}
		]
	}
];
var SONG_BY_ID = Object.fromEntries(SONGS.map((song) => [song.id, song]));
function isSong(id) {
	return id in SONG_BY_ID;
}
var START_MS = 3e3;
var TAIL_MS = 14e3;
/** Eventi del brano e durata totale (compresa la coda in cui l'ultima campana svanisce). */
function makeSong(id) {
	const song = SONG_BY_ID[id];
	const events = [];
	let t = START_MS;
	let n = 0;
	const wobble = (k) => (Math.imul(k + 1, 0x9e3779b1) >>> 0) / 4294967296 - .5;
	for (const section of song.sections) {
		const gain = section.gain ?? 1;
		for (let r = 0; r < (section.repeat ?? 1); r += 1) {
			const voice2 = (section.with ?? "").split(/\s+/).filter(Boolean);
			let ti = 0;
			for (const main of section.notes.split(/\s+/).filter(Boolean)) {
				const extra = voice2.length ? voice2[(r * section.notes.split(/\s+/).filter(Boolean).length + ti) % voice2.length] : "-";
				ti += 1;
				for (const token of [main, extra]) {
					if (token === "-") continue;
					const mark = token.endsWith("p") ? "p" : token.endsWith("f") ? "f" : "";
					const base = mark === "p" ? .42 : mark === "f" ? .88 : .64;
					(mark ? token.slice(0, -1) : token).split("+").forEach((part, i) => {
						const bowl = IDS$1[Number(part) + (section.shift ?? 0)];
						n += 1;
						const level = base * gain * (1 + wobble(n * 3) * .12);
						if (bowl) events.push({
							at: Math.round(t + i * 130 + wobble(n) * 200),
							id: bowl,
							level: Math.min(1, Math.max(.12, level))
						});
					});
				}
				t += section.beat ?? song.beat;
			}
		}
	}
	const last = events.reduce((m, e) => Math.max(m, e.at), 0);
	return {
		events: events.sort((a, b) => a.at - b.at),
		durationMs: Math.max(t, last + TAIL_MS)
	};
}
// src/lib/compositions.ts
var IDS = [
	"ultabati",
	"jambati",
	"lingam",
	"thadobati",
	"manipuri",
	"mani",
	"naga"
];
/** Carattere di ogni percorso: pausa media tra i gesti, gesti preferiti, quanto salire verso le campane acute. */
var STYLES = {
	riposo: {
		gap: [1e4, 19e3],
		weights: {
			single: .32,
			toll: .24,
			answer: .2,
			fall: .16,
			rise: .04,
			breath: .04,
			dyad: 0
		},
		reach: 4
	},
	respiro: {
		gap: [6e3, 11e3],
		weights: {
			single: .16,
			toll: .1,
			answer: .22,
			fall: .08,
			rise: .12,
			breath: .32,
			dyad: 0
		},
		reach: 5
	},
	concentrazione: {
		gap: [4500, 8500],
		weights: {
			single: .12,
			toll: .12,
			answer: .24,
			fall: .1,
			rise: .22,
			breath: 0,
			dyad: .2
		},
		reach: 6
	}
};
/** Coppie consonanti tra campane (indici in ordine di altezza): quinte, quarte, ottave. */
var PAIRS = [
	[0, 1],
	[1, 2],
	[2, 3],
	[0, 2],
	[1, 3],
	[3, 6],
	[2, 5],
	[3, 5],
	[1, 6],
	[4, 6]
];
function hash(value) {
	let result = 0x811c9dc5;
	for (let i = 0; i < value.length; i += 1) result = Math.imul(result ^ value.charCodeAt(i), 16777619);
	return result >>> 0;
}
function random(seed) {
	let state = seed || 1;
	return () => {
		state += 0x6d2b79f5;
		let value = state;
		value = Math.imul(value ^ value >>> 15, value | 1);
		value ^= value + Math.imul(value ^ value >>> 7, value | 61);
		return ((value ^ value >>> 14) >>> 0) / 4294967296;
	};
}
function makeComposition(options) {
	if (isSong(options.path)) return makeSong(options.path).events;
	const duration = options.minutes * 6e4;
	const fade = Math.min(12e3, duration * .12);
	const events = [];
	if (options.path !== "parametrica") {
		const style = STYLES[options.path];
		const next = random(hash(`${options.path}|${options.minutes}${options.seed ? `|${options.seed}` : ""}`));
		const end = duration - fade;
		const phaseAt = (t) => {
			const f = t / duration;
			return f < .16 ? "arrivo" : f < .48 ? "sviluppo" : f < .72 ? "culmine" : "ritorno";
		};
		const reachFor = (phase) => phase === "arrivo" ? 2 : phase === "sviluppo" ? Math.min(style.reach, 4) : phase === "culmine" ? style.reach : 3;
		const gapMul = {
			arrivo: 1.4,
			sviluppo: 1,
			culmine: .78,
			ritorno: 1.3
		};
		const levelFor = (phase) => (phase === "arrivo" ? .45 : phase === "sviluppo" ? .66 : phase === "culmine" ? .84 : .55) + (next() - .5) * .14;
		const rank = (max, min = 0) => min + Math.floor(next() * (max - min + 1));
		let last = -1;
		let lastGesture = "";
		let t = 5e3;
		let first = true;
		const push = (at, r, level) => {
			const jitter = first ? 0 : (next() - .5) * 240;
			first = false;
			const time = Math.round(Math.max(5e3, at + jitter));
			if (time < end) events.push({
				at: time,
				id: IDS[r],
				level: Math.min(1, Math.max(.12, level))
			});
		};
		while (t < end) {
			const phase = phaseAt(t);
			const reach = reachFor(phase);
			const weights = { ...style.weights };
			if (phase === "arrivo") {
				weights.rise = 0;
				weights.dyad = 0;
			}
			if (phase === "ritorno") {
				weights.rise *= .3;
				weights.fall *= 2;
				weights.toll *= 1.5;
			}
			if (phase === "culmine") {
				weights.rise *= 1.6;
				weights.answer *= 1.3;
			}
			if (lastGesture) weights[lastGesture] = 0;
			const sum = Object.values(weights).reduce((x, y) => x + y, 0);
			let pick = next() * sum;
			let gesture = "single";
			for (const [name, weight] of Object.entries(weights)) {
				pick -= weight;
				if (pick <= 0) {
					gesture = name;
					break;
				}
			}
			const level = levelFor(phase);
			let span = 0;
			let r = rank(reach);
			if (r === last) r = (r + 1) % (reach + 1);
			if (gesture === "single") push(t, r, level);
			else if (gesture === "toll") {
				const step = 3800 + next() * 2600;
				for (let i = 0; i < 3; i += 1) push(t + i * step, r, level * [
					1,
					.72,
					.5
				][i]);
				span = step * 2;
			} else if (gesture === "answer" || gesture === "dyad") {
				const options = PAIRS.filter(([x, y]) => y <= reach && x <= reach);
				const [low, high] = options[Math.floor(next() * options.length)] ?? [0, 1];
				const [x, y] = next() > .65 ? [high, low] : [low, high];
				const delay = gesture === "dyad" ? 300 + next() * 250 : 3200 + next() * 3e3;
				push(t, x, level);
				push(t + delay, y, level * (gesture === "dyad" ? .9 : .78));
				span = delay;
				r = y;
			} else if (gesture === "rise" || gesture === "fall") {
				const count = 3 + Math.floor(next() * 2);
				const top = Math.max(count - 1, reach);
				const start = gesture === "rise" ? Math.max(0, top - count + 1 - Math.floor(next() * 2)) : Math.max(0, top - Math.floor(next() * 2));
				const step = 2300 + next() * 1400;
				for (let i = 0; i < count; i += 1) {
					const rr = gesture === "rise" ? Math.min(6, start + i) : Math.max(0, start - i);
					const shape = gesture === "rise" ? .7 + i / count * .45 : 1.05 - i / count * .5;
					push(t + i * step, rr, level * shape);
					r = rr;
				}
				span = step * (count - 1);
			} else {
				const a = Math.max(1, Math.min(rank(reach, 1), reach));
				const b = Math.max(0, a - 1 - Math.floor(next() * 2));
				const step = 4800 + next() * 1600;
				for (let i = 0; i < 4; i += 1) push(t + i * step, i % 2 === 0 ? a : b, level * (i % 2 === 0 ? 1 : .72));
				span = step * 3;
				r = b;
			}
			last = r;
			lastGesture = gesture;
			let gap = style.gap[0] + next() * (style.gap[1] - style.gap[0]);
			gap *= gapMul[phase];
			if (next() < .18) gap *= 1.8;
			t += span + gap;
		}
	} else {
		const pool = options.bowls.length ? options.bowls : ["thadobati"];
		const step = Math.max(3500, options.interval);
		const next = random(hash(`${options.minutes}|${options.density}|${step}|${[...pool].sort().join(",")}${options.seed ? `|${options.seed}` : ""}`));
		for (let at = 5e3; at < duration - fade; at += step) {
			if (next() > options.density) continue;
			const fraction = at / duration;
			events.push({
				at,
				id: pool[Math.floor(next() * pool.length)],
				level: fraction < .16 ? .45 + fraction : fraction > .76 ? .68 : .72
			});
		}
	}
	const ids = options.path === "parametrica" ? options.bowls.length ? options.bowls : ["thadobati"] : IDS;
	events.push({
		at: Math.max(0, duration - fade),
		id: ids[0],
		level: .48
	});
	events.push({
		at: Math.max(0, duration - fade / 2),
		id: ids[0],
		level: .22
	});
	return events.sort((a, b) => a.at - b.at);
}
var ENDLESS_MS = 216e5;
/**
* Flusso continuo: un percorso dopo l'altro, ogni volta con una sequenza nuova
* (arrivo, culmine, ritorno e un respiro di silenzio), per circa sei ore.
* Un brano pronto viene invece ripetuto con una lunga pausa tra un giro e l'altro.
*/
function makeEndless(options) {
	const events = [];
	if (isSong(options.path)) {
		const song = makeSong(options.path);
		const lap = song.durationMs + 2e4;
		for (let i = 0; i * lap < ENDLESS_MS; i += 1) for (const event of song.events) events.push({
			...event,
			at: event.at + i * lap
		});
		return events;
	}
	const minutes = 12;
	const chunk = 735e3;
	for (let i = 0; i * chunk < ENDLESS_MS; i += 1) for (const event of makeComposition({
		...options,
		minutes,
		seed: i + 1
	})) events.push({
		...event,
		at: event.at + i * chunk
	});
	return events;
}
// src/components/temple.tsx
var PREFS_KEY = "campane-prefs";
var DURATIONS = [
	{
		id: "libero",
		label: "Libero",
		minutes: 0
	},
	{
		id: "continuo",
		label: "Continuo",
		minutes: 0
	},
	{
		id: "5",
		label: "5 min",
		minutes: 5
	},
	{
		id: "10",
		label: "10 min",
		minutes: 10
	},
	{
		id: "20",
		label: "20 min",
		minutes: 20
	},
	{
		id: "40",
		label: "40 min",
		minutes: 40
	},
	{
		id: "60",
		label: "1 ora",
		minutes: 60
	}
];
var KEY_MAP = [
	"A",
	"S",
	"D",
	"F",
	"J",
	"K",
	"L"
];
var PATHS = [
	{
		id: "riposo",
		title: "Riposo",
		detail: "Intervalli ampi · campane basse"
	},
	{
		id: "respiro",
		title: "Respiro",
		detail: "Un battito lento, poi spazio"
	},
	{
		id: "concentrazione",
		title: "Concentrazione",
		detail: "Un filo più presente e regolare"
	},
	{
		id: "parametrica",
		title: "Componi",
		detail: "Una sequenza locale, ripetibile"
	}
];
var DEFAULT_BOWLS = BOWLS.map((b) => b.id);
function formatRemaining(ms) {
	const total = Math.max(0, Math.ceil(ms / 1e3));
	return `${Math.floor(total / 60)}:${(total % 60).toString().padStart(2, "0")}`;
}
function Temple() {
	const [mode, setMode] = useState("suona");
	const [selected, setSelected] = useState("thadobati");
	const [held, setHeld] = useState([]);
	const [sounding, setSounding] = useState([]);
	const [hits, setHits] = useState(0);
	const strikeAngle = useRef(.5);
	const rubbingRef = useRef(false);
	const [photoTest, setPhotoTest] = useState(false);
	useEffect(() => {
		setPhotoTest(new URLSearchParams(window.location.search).has("foto"));
	}, []);
	const spotQueue = useRef([]);
	const [hint, setHint] = useState(false);
	useEffect(() => {
		try {
			if (!localStorage.getItem("campane-hint")) setHint(true);
		} catch {}
	}, []);
	function chooseAmbient(kind) {
		setAmbientState(kind);
		unlock();
		try {
			setAmbient(kind);
			startWater();
		} catch {}
	}
	function dismissHint() {
		setHint(false);
		try {
			localStorage.setItem("campane-hint", "1");
		} catch {}
	}
	const [keyboardDown, setKeyboardDown] = useState([]);
	const [lastPlayed, setLastPlayed] = useState(null);
	const [volume, setVolume] = useState(72);
	const [duration, setDuration] = useState("libero");
	const [startedAt, setStartedAt] = useState(null);
	const [endsAt, setEndsAt] = useState(null);
	const [pausedAt, setPausedAt] = useState(null);
	const [now, setNow] = useState(() => Date.now());
	const [done, setDone] = useState(false);
	const [waterLevel, setWaterLevel] = useState(42);
	const [ambient, setAmbientState] = useState("acqua");
	const [path, setPath] = useState("riposo");
	const [density, setDensity] = useState(50);
	const [interval, setInterval] = useState(9e3);
	const [usedBowls, setUsedBowls] = useState(DEFAULT_BOWLS);
	const [programStarted, setProgramStarted] = useState(false);
	const pressedKeys = useRef(/* @__PURE__ */ new Set());
	const stopProgramRef = useRef(null);
	const soundTimers = useRef(/* @__PURE__ */ new Map());
	const programEvents = useRef([]);
	const programTotalMs = useRef(0);
	useEffect(() => {
		try {
			const raw = localStorage.getItem(PREFS_KEY);
			if (!raw) return;
			const prefs = JSON.parse(raw);
			if (typeof prefs.volume === "number" && Number.isFinite(prefs.volume)) setVolume(Math.max(0, Math.min(100, prefs.volume)));
			if (typeof prefs.waterLevel === "number" && Number.isFinite(prefs.waterLevel)) setWaterLevel(Math.max(0, Math.min(100, prefs.waterLevel)));
			if (AMBIENTS.some((item) => item.id === prefs.ambient)) {
				setAmbientState(prefs.ambient);
				setAmbient(prefs.ambient);
			}
			if (typeof prefs.density === "number" && Number.isFinite(prefs.density)) setDensity(Math.max(10, Math.min(90, prefs.density)));
			if (typeof prefs.interval === "number" && Number.isFinite(prefs.interval)) setInterval(Math.max(4e3, Math.min(18e3, prefs.interval)));
			if (DURATIONS.some((item) => item.id === prefs.duration)) setDuration(prefs.duration);
			if (PATHS.some((item) => item.id === prefs.path) || SONGS.some((item) => item.id === prefs.path)) setPath(prefs.path);
			if (Array.isArray(prefs.bowls)) {
				const stored = prefs.bowls.filter((id) => BOWLS.some((item) => item.id === id));
				if (stored.length) setUsedBowls([...new Set(stored)]);
			}
		} catch {}
	}, []);
	useEffect(() => {
		try {
			localStorage.setItem(PREFS_KEY, JSON.stringify({
				volume,
				duration,
				waterLevel,
				ambient,
				density,
				interval,
				path,
				bowls: usedBowls
			}));
		} catch {}
	}, [
		volume,
		duration,
		waterLevel,
		ambient,
		density,
		interval,
		path,
		usedBowls
	]);
	useEffect(() => {
		setMaster(volume / 100);
	}, [volume]);
	useEffect(() => {
		setWater(waterLevel / 100);
	}, [waterLevel]);
	useEffect(() => {
		const timer = window.setInterval(() => setNow(Date.now()), 250);
		return () => window.clearInterval(timer);
	}, []);
	useEffect(() => {
		if (endsAt && !pausedAt && now >= endsAt) finish();
	}, [
		now,
		endsAt,
		pausedAt
	]);
	useEffect(() => () => {
		stopProgramRef.current?.();
		soundTimers.current.forEach(window.clearTimeout);
	}, []);
	function markSounding(id) {
		setHits((count) => count + 1);
		setSounding((current) => current.includes(id) ? current : [...current, id]);
		const oldTimer = soundTimers.current.get(id);
		if (oldTimer) window.clearTimeout(oldTimer);
		soundTimers.current.set(id, window.setTimeout(() => {
			setSounding((current) => current.filter((item) => item !== id));
			soundTimers.current.delete(id);
		}, BOWL_BY_ID[id].modes[0].decay * 1e3));
	}
	useEffect(() => {
		const key = document.querySelector(".bowl-key.is-selected");
		const row = key?.parentElement;
		if (!key || !row) return;
		row.scrollTo({
			left: key.offsetLeft - (row.clientWidth - key.offsetWidth) / 2,
			behavior: "smooth"
		});
	}, [selected]);
	function startTimer() {
		if (startedAt !== null) return;
		const start = Date.now();
		setStartedAt(start);
		const minutes = DURATIONS.find((item) => item.id === duration)?.minutes ?? 0;
		if (minutes) setEndsAt(start + minutes * 6e4);
	}
	function buildProgram(endlessMode, minutes) {
		const base = {
			path,
			density: density / 100,
			interval,
			bowls: usedBowls
		};
		if (endlessMode) return {
			events: makeEndless(base),
			totalMs: 1e400
		};
		if (isSong(path)) {
			const song = makeSong(path);
			return {
				events: song.events,
				totalMs: song.durationMs
			};
		}
		const length = minutes || 10;
		return {
			events: makeComposition({
				...base,
				minutes: length
			}),
			totalMs: length * 6e4
		};
	}
	function setDurationAndDeadline(next) {
		setDuration(next);
		if (startedAt === null || done) return;
		const minutes = DURATIONS.find((item) => item.id === next)?.minutes ?? 0;
		const nextEndless = next === "continuo";
		if (!programStarted) {
			setEndsAt(minutes ? startedAt + minutes * 6e4 : null);
			return;
		}
		if (isSong(path) && !nextEndless && !endless) return;
		const program = buildProgram(nextEndless, minutes);
		programEvents.current = program.events;
		programTotalMs.current = program.totalMs;
		setEndsAt(!nextEndless && !isSong(path) && !minutes ? null : Number.isFinite(program.totalMs) ? startedAt + program.totalMs : null);
		if (pausedAt === null) queueProgram(Date.now() - startedAt, program.totalMs / 6e4);
	}
	function play(id, level = 1) {
		unlock();
		dismissHint();
		setSelected(id);
		setLastPlayed(id);
		setDone(false);
		startTimer();
		try {
			strike(id, level, 0, strikeAngle.current);
		} catch {}
		markSounding(id);
	}
	function toggleHold() {
		const enable = !held.includes(selected);
		setHeld((current) => enable ? [...current, selected] : current.filter((id) => id !== selected));
		unlock();
		try {
			if (enable) startWater();
			setSustain(selected, enable);
		} catch {}
		if (enable) {
			startTimer();
			setDone(false);
			setLastPlayed(selected);
			markSounding(selected);
		} else {
			const oldTimer = soundTimers.current.get(selected);
			if (oldTimer) window.clearTimeout(oldTimer);
			soundTimers.current.set(selected, window.setTimeout(() => {
				setSounding((current) => current.filter((id) => id !== selected));
				soundTimers.current.delete(selected);
			}, 2800));
		}
	}
	function clearSchedule() {
		stopProgramRef.current?.();
		stopProgramRef.current = null;
	}
	function queueProgram(elapsed, minutes) {
		clearSchedule();
		stopProgramRef.current = runProgram(programEvents.current, elapsed, minutes * 6e4, {
			play: (event, delaySec) => {
				const spot = Math.random() * Math.PI * 2;
				spotQueue.current.push(spot);
				try {
					strike(event.id, event.level, delaySec, spot);
				} catch {}
			},
			show: (event) => {
				const next = spotQueue.current.shift();
				if (next !== void 0) strikeAngle.current = next;
				setSelected(event.id);
				setLastPlayed(event.id);
				markSounding(event.id);
			},
			finish
		});
	}
	function hush() {
		clearSchedule();
		silence();
		setHeld([]);
		setSounding([]);
		setLastPlayed(null);
		setProgramStarted(false);
		setPausedAt(null);
		setStartedAt(null);
		setEndsAt(null);
		setDone(false);
	}
	function finish() {
		clearSchedule();
		fadeOut(8);
		setHeld([]);
		setProgramStarted(false);
		setPausedAt(null);
		setEndsAt(null);
		setStartedAt(null);
		setDone(true);
		setSounding([]);
	}
	const endless = duration === "continuo";
	const selectedMinutes = DURATIONS.find((item) => item.id === duration)?.minutes ?? 0;
	function startPath() {
		hush();
		unlock();
		setDone(false);
		setProgramStarted(true);
		setMode("ascolta");
		const start = Date.now();
		setStartedAt(start);
		setPausedAt(null);
		if (selectedMinutes) setEndsAt(start + selectedMinutes * 6e4);
		try {
			startWater();
		} catch {}
		const program = buildProgram(endless, selectedMinutes);
		if (Number.isFinite(program.totalMs)) setEndsAt(start + program.totalMs);
		else setEndsAt(null);
		if (!endless && !isSong(path) && !selectedMinutes) setDuration("10");
		programEvents.current = program.events;
		programTotalMs.current = program.totalMs;
		queueProgram(0, program.totalMs / 6e4);
	}
	function togglePause() {
		if (pausedAt !== null) {
			const shift = Date.now() - pausedAt;
			if (startedAt !== null) setStartedAt(startedAt + shift);
			if (endsAt !== null) setEndsAt(endsAt + shift);
			setPausedAt(null);
			try {
				unlock();
				startWater();
			} catch {}
			if (programStarted && startedAt !== null) queueProgram(Date.now() - (startedAt + shift), programTotalMs.current / 6e4);
		} else {
			setPausedAt(Date.now());
			clearSchedule();
			try {
				silence();
			} catch {}
			setHeld([]);
			setSounding([]);
		}
	}
	const sessionRunning = startedAt !== null;
	const sessionPaused = pausedAt !== null;
	useWakeLock(sessionRunning && !sessionPaused);
	useMediaSession({
		active: sessionRunning,
		paused: sessionPaused,
		onToggle: togglePause
	});
	useEffect(() => {
		function onKeyDown(event) {
			const target = event.target;
			if (mode !== "suona" || event.repeat || event.ctrlKey || event.metaKey || event.altKey || target instanceof HTMLInputElement || target instanceof HTMLTextAreaElement || target instanceof HTMLSelectElement || target instanceof HTMLElement && target.isContentEditable) return;
			const index = KEY_MAP.indexOf(event.key.toUpperCase());
			if (index < 0 || pressedKeys.current.has(event.key.toUpperCase())) return;
			pressedKeys.current.add(event.key.toUpperCase());
			setKeyboardDown((current) => current.includes(BOWLS[index].id) ? current : [...current, BOWLS[index].id]);
			event.preventDefault();
			play(BOWLS[index].id);
		}
		function onKeyUp(event) {
			const key = event.key.toUpperCase();
			pressedKeys.current.delete(key);
			const index = KEY_MAP.indexOf(key);
			if (index >= 0) setKeyboardDown((current) => current.filter((id) => id !== BOWLS[index].id));
		}
		function clearPressed() {
			pressedKeys.current.clear();
			setKeyboardDown([]);
		}
		window.addEventListener("keydown", onKeyDown);
		window.addEventListener("keyup", onKeyUp);
		window.addEventListener("blur", clearPressed);
		document.addEventListener("visibilitychange", clearPressed);
		return () => {
			window.removeEventListener("keydown", onKeyDown);
			window.removeEventListener("keyup", onKeyUp);
			window.removeEventListener("blur", clearPressed);
			document.removeEventListener("visibilitychange", clearPressed);
		};
	}, [
		mode,
		startedAt,
		duration,
		done
	]);
	const bowl = BOWL_BY_ID[selected];
	const remaining = endsAt ? endsAt - now : null;
	const holding = held.includes(selected);
	const progress = endsAt && startedAt ? Math.min(100, Math.max(0, ((pausedAt ?? now) - startedAt) / (endsAt - startedAt) * 100)) : 0;
	const composition = useMemo(() => makeComposition({
		path,
		minutes: selectedMinutes || 10,
		density: density / 100,
		interval,
		bowls: usedBowls
	}), [
		path,
		selectedMinutes,
		density,
		interval,
		usedBowls
	]);
	return /* @__PURE__ */ jsxs("main", {
		className: "temple mx-auto flex min-h-dvh w-full max-w-2xl flex-col px-4 py-5 sm:px-8 sm:py-7",
		children: [
			/* @__PURE__ */ jsx("header", {
				className: "mb-5 flex items-center justify-between",
				children: /* @__PURE__ */ jsx("h1", {
					className: "eyebrow text-xs font-medium text-mist",
					children: "Campane"
				})
			}),
			/* @__PURE__ */ jsxs("nav", {
				className: "mode-tabs grid grid-cols-2",
				"aria-label": "Modalità",
				children: [/* @__PURE__ */ jsx("button", {
					className: mode === "suona" ? "mode-tab is-active" : "mode-tab",
					"aria-pressed": mode === "suona",
					onClick: () => setMode("suona"),
					children: "Suona"
				}), /* @__PURE__ */ jsx("button", {
					className: mode === "ascolta" ? "mode-tab is-active" : "mode-tab",
					"aria-pressed": mode === "ascolta",
					onClick: () => setMode("ascolta"),
					children: "Ascolta"
				})]
			}),
			/* @__PURE__ */ jsxs("section", {
				className: "instrument-panel mt-4 rounded-2xl px-4 py-5 sm:px-6",
				children: [
					/* @__PURE__ */ jsxs("div", {
						className: `items-center justify-between gap-3 text-sm text-mist ${mode === "ascolta" || remaining !== null ? "flex min-h-8" : "hidden"}`,
						"aria-live": "polite",
						children: [/* @__PURE__ */ jsx("span", {
							className: "status-label",
							children: mode === "suona" ? "" : programStarted ? `In ascolto · ${lastPlayed ? BOWL_BY_ID[lastPlayed].name : "avvio"}${endless ? " · continuo" : ""}` : ""
						}), remaining !== null && /* @__PURE__ */ jsxs("span", {
							className: "remaining-label",
							children: [pausedAt ? "In pausa · " : "Residuo · ", formatRemaining(pausedAt ? endsAt - pausedAt : remaining)]
						})]
					}),
					/* @__PURE__ */ jsxs("div", {
						className: `instrument-scene ${mode === "ascolta" ? "is-listening" : ""}`,
						"aria-label": mode === "suona" ? "Campane selezionabili" : void 0,
						children: [
							/* @__PURE__ */ jsx("span", { className: sounding.includes(selected) && pausedAt === null ? "sound-halo is-ringing" : "sound-halo" }),
							mode === "suona" && /* @__PURE__ */ jsx("div", {
								className: "bowl-orbit",
								role: "group",
								"aria-label": "Seleziona e suona una campana",
								children: BOWLS.map((item, index) => {
									const angle = (index * 360 / BOWLS.length - 90) * Math.PI / 180;
									const position = {
										"--orbit-x": `${Math.cos(angle) * 36}%`,
										"--orbit-y": `${Math.sin(angle) * 36}%`
									};
									const active = selected === item.id;
									const on = held.includes(item.id);
									const ringing = sounding.includes(item.id) && pausedAt === null;
									const isKeyDown = keyboardDown.includes(item.id);
									return /* @__PURE__ */ jsxs("button", {
										type: "button",
										style: position,
										"data-sustain": on,
										"data-ringing": ringing,
										"data-keydown": isKeyDown,
										"aria-pressed": active,
										"aria-keyshortcuts": KEY_MAP[index],
										"aria-label": `${item.name}, ${item.hz} hertz`,
										onPointerDown: (event) => {
											if (event.pointerType === "mouse" && event.button !== 0) return;
											play(item.id);
										},
										onClick: (event) => {
											if (event.detail === 0) play(item.id);
										},
										className: `bowl-key ${active ? "is-selected" : ""}`,
										children: [
											/* @__PURE__ */ jsx(BowlFace, {
												bowl: item.id,
												className: "bowl-key-face"
											}),
											/* @__PURE__ */ jsx("span", {
												className: "bowl-name",
												children: item.name
											}),
											/* @__PURE__ */ jsxs("span", {
												className: "bowl-hz",
												children: [item.hz, " Hz"]
											})
										]
									}, item.id);
								})
							}),
							/* @__PURE__ */ jsxs("div", {
								className: "instrument-center",
								children: [
									/* @__PURE__ */ jsx("button", {
										type: "button",
										disabled: mode !== "suona",
										onClick: () => play(selected),
										className: "bowl-hero",
										"aria-label": mode === "suona" ? `Suona ${bowl.name}, ${bowl.hz} hertz` : `Campana corrente: ${bowl.name}, ${bowl.hz} hertz`,
										children: /* @__PURE__ */ jsx("span", {
											className: "hit-fx",
											children: photoTest && selected === "thadobati" ? /* @__PURE__ */ jsx(BowlPhotoHero, {
												bowl: selected,
												hits
											}) : /* @__PURE__ */ jsx(Bowl3D, {
												bowl: selected,
												hits,
												hz: bowl.hz,
												angleRef: strikeAngle,
												onRubStart: () => {
													dismissHint();
													unlock();
													startRub(selected);
												},
												onRub: updateRub,
												onRubEnd: () => stopRub(),
												onDamp: () => damp(selected),
												externalRub: rubbingRef
											})
										})
									}),
									/* @__PURE__ */ jsxs("p", {
										className: "center-frequency",
										children: [bowl.hz, /* @__PURE__ */ jsx("span", { children: "Hz" })]
									}),
									/* @__PURE__ */ jsx("h2", {
										className: "center-name",
										children: bowl.name
									}),
									hint && mode === "suona" && /* @__PURE__ */ jsx("p", {
										className: "scene-hint",
										children: "Tocca il bordo · trascina per sfregare · tieni fermo per smorzare"
									}),
									/* @__PURE__ */ jsx(BowlTop, {
										bowl: selected,
										hits,
										angleRef: strikeAngle,
										rubRef: rubbingRef,
										onStrike: () => {
											dismissHint();
											play(selected);
										},
										onRubStart: () => {
											dismissHint();
											unlock();
											startRub(selected);
										},
										onRub: updateRub,
										onRubEnd: () => stopRub(),
										onDamp: () => damp(selected)
									})
								]
							})
						]
					}),
					mode === "ascolta" && /* @__PURE__ */ jsx("div", {
						className: "path-grid mt-5 grid grid-cols-2 gap-2 sm:grid-cols-4",
						children: PATHS.map((item) => /* @__PURE__ */ jsxs("button", {
							type: "button",
							"aria-pressed": path === item.id,
							onClick: () => setPath(item.id),
							className: `path-card ${path === item.id ? "is-active" : ""}`,
							children: [/* @__PURE__ */ jsx("span", { children: item.title }), /* @__PURE__ */ jsx("small", { children: item.detail })]
						}, item.id))
					}),
					mode === "ascolta" && /* @__PURE__ */ jsxs("div", {
						className: "song-section mt-4",
						children: [/* @__PURE__ */ jsx("p", {
							className: "song-heading",
							children: "Brani pronti"
						}), /* @__PURE__ */ jsx("div", {
							className: "path-grid grid grid-cols-2 gap-2 sm:grid-cols-3",
							children: SONGS.map((item) => /* @__PURE__ */ jsxs("button", {
								type: "button",
								"aria-pressed": path === item.id,
								disabled: programStarted,
								onClick: () => setPath(item.id),
								className: `path-card ${path === item.id ? "is-active" : ""}`,
								children: [
									/* @__PURE__ */ jsx("span", { children: item.title }),
									/* @__PURE__ */ jsx("small", { children: item.detail }),
									/* @__PURE__ */ jsxs("small", {
										className: "song-length",
										children: [Math.round(makeSong(item.id).durationMs / 6e4), " min"]
									})
								]
							}, item.id))
						})]
					}),
					mode === "ascolta" && path === "parametrica" && /* @__PURE__ */ jsxs("div", {
						className: "composition-controls mt-4 grid gap-4 sm:grid-cols-2",
						children: [
							/* @__PURE__ */ jsxs("label", {
								className: "control-label",
								children: [
									"Densità ",
									/* @__PURE__ */ jsxs("span", { children: [density, "%"] }),
									/* @__PURE__ */ jsx("input", {
										type: "range",
										min: "10",
										max: "90",
										step: "5",
										value: density,
										onChange: (e) => setDensity(Number(e.target.value))
									})
								]
							}),
							/* @__PURE__ */ jsxs("label", {
								className: "control-label",
								children: [
									"Intervallo ",
									/* @__PURE__ */ jsxs("span", { children: [(interval / 1e3).toFixed(1), " s"] }),
									/* @__PURE__ */ jsx("input", {
										type: "range",
										min: "4000",
										max: "18000",
										step: "1000",
										value: interval,
										onChange: (e) => setInterval(Number(e.target.value))
									})
								]
							}),
							/* @__PURE__ */ jsxs("label", {
								className: "control-label sm:col-span-2",
								children: [
									"Ambiente ",
									/* @__PURE__ */ jsxs("span", { children: [waterLevel, "%"] }),
									/* @__PURE__ */ jsx("input", {
										type: "range",
										min: "0",
										max: "100",
										step: "1",
										value: waterLevel,
										onChange: (e) => setWaterLevel(Number(e.target.value))
									})
								]
							}),
							/* @__PURE__ */ jsxs("fieldset", {
								className: "sm:col-span-2",
								children: [/* @__PURE__ */ jsx("legend", {
									className: "mb-2 text-xs text-mist",
									children: "Campane incluse"
								}), /* @__PURE__ */ jsx("div", {
									className: "flex flex-wrap gap-2",
									children: BOWLS.map((item) => /* @__PURE__ */ jsxs("label", {
										className: "bowl-check",
										children: [/* @__PURE__ */ jsx("input", {
											type: "checkbox",
											checked: usedBowls.includes(item.id),
											onChange: (e) => setUsedBowls((old) => e.target.checked ? [...old, item.id] : old.length > 1 ? old.filter((id) => id !== item.id) : old)
										}), item.name]
									}, item.id))
								})]
							}),
							/* @__PURE__ */ jsxs("p", {
								className: "text-xs text-mist sm:col-span-2",
								children: [
									"La stessa combinazione di durata e parametri genera sempre la stessa sequenza (",
									composition.length,
									" suoni)."
								]
							})
						]
					})
				]
			}),
			/* @__PURE__ */ jsxs("section", {
				className: "controls-panel mt-4 rounded-2xl p-4 sm:p-5",
				children: [
					/* @__PURE__ */ jsxs("div", {
						className: "grid grid-cols-2 gap-2 sm:grid-cols-4",
						children: [
							mode === "suona" ? /* @__PURE__ */ jsxs(Fragment, { children: [/* @__PURE__ */ jsxs("button", {
								type: "button",
								"aria-pressed": holding,
								onClick: toggleHold,
								className: `control-button ${holding ? "is-active" : ""}`,
								children: [/* @__PURE__ */ jsxs("svg", {
									viewBox: "0 0 24 24",
									fill: "none",
									stroke: "currentColor",
									strokeWidth: "1.8",
									strokeLinecap: "round",
									"aria-hidden": "true",
									children: [/* @__PURE__ */ jsx("circle", {
										cx: "12",
										cy: "12",
										r: "8"
									}), /* @__PURE__ */ jsx("circle", {
										cx: "12",
										cy: "12",
										r: "3",
										fill: "currentColor"
									})]
								}), holding ? "Rilascia" : "Tieni"]
							}), /* @__PURE__ */ jsxs("button", {
								type: "button",
								onClick: hush,
								className: "control-button",
								children: [/* @__PURE__ */ jsx("svg", {
									viewBox: "0 0 24 24",
									fill: "none",
									stroke: "currentColor",
									strokeWidth: "1.8",
									strokeLinecap: "round",
									"aria-hidden": "true",
									children: /* @__PURE__ */ jsx("rect", {
										x: "6",
										y: "6",
										width: "12",
										height: "12",
										rx: "3"
									})
								}), "Silenzio"]
							})] }) : /* @__PURE__ */ jsxs(Fragment, { children: [/* @__PURE__ */ jsx("button", {
								type: "button",
								onClick: programStarted ? togglePause : startPath,
								className: "control-button is-primary",
								children: programStarted ? pausedAt ? "Riprendi" : "Pausa" : isSong(path) ? "Suona brano" : "Avvia percorso"
							}), /* @__PURE__ */ jsxs("button", {
								type: "button",
								onClick: hush,
								className: "control-button",
								children: [/* @__PURE__ */ jsx("svg", {
									viewBox: "0 0 24 24",
									fill: "none",
									stroke: "currentColor",
									strokeWidth: "1.8",
									strokeLinecap: "round",
									"aria-hidden": "true",
									children: /* @__PURE__ */ jsx("rect", {
										x: "6",
										y: "6",
										width: "12",
										height: "12",
										rx: "3"
									})
								}), "Silenzio"]
							})] }),
							/* @__PURE__ */ jsxs("label", {
								className: "control-label volume-control",
								children: [
									"Volume ",
									/* @__PURE__ */ jsxs("span", { children: [volume, "%"] }),
									/* @__PURE__ */ jsx("input", {
										type: "range",
										min: "0",
										max: "100",
										value: volume,
										"aria-label": "Volume generale",
										style: { "--v": `${volume}%` },
										onChange: (e) => setVolume(Number(e.target.value))
									})
								]
							}),
							/* @__PURE__ */ jsxs("div", {
								className: "select-row",
								children: [/* @__PURE__ */ jsx(ChipSelect, {
									label: "Durata",
									value: duration,
									options: DURATIONS.map((item) => ({
										id: item.id,
										label: item.label.replace(" minuti", " min").replace(" minuto", " min").replace(" ore", " h").replace(" ora", " h")
									})),
									onChange: (id) => setDurationAndDeadline(id)
								}), /* @__PURE__ */ jsx(ChipSelect, {
									label: "Ambiente",
									value: ambient,
									options: AMBIENTS,
									onChange: (id) => chooseAmbient(id)
								})]
							})
						]
					}),
					remaining !== null && /* @__PURE__ */ jsxs("div", {
						className: "mt-3",
						children: [/* @__PURE__ */ jsx("div", {
							className: "timer-track",
							children: /* @__PURE__ */ jsx("span", { style: { width: `${progress}%` } })
						}), /* @__PURE__ */ jsxs("p", {
							className: "mt-2 text-center font-display text-2xl text-parchment tabular-nums",
							children: [
								formatRemaining(pausedAt ? endsAt - pausedAt : remaining),
								" ",
								/* @__PURE__ */ jsx("span", {
									className: "font-sans text-xs text-mist",
									children: "residui"
								})
							]
						})]
					}),
					done && /* @__PURE__ */ jsx("p", {
						className: "mt-3 text-center font-display text-2xl text-parchment",
						children: "Il silenzio, con una dissolvenza di otto secondi."
					})
				]
			}),
			mode === "ascolta" && /* @__PURE__ */ jsx("footer", {
				className: "mt-4 text-center text-xs text-mist",
				children: `Ambiente ${waterLevel}%`
			})
		]
	});
}
// src/routes/index.tsx?tsr-split=component
function Home() {
	return /* @__PURE__ */ jsx(Temple, {});
}
export { Home as component };

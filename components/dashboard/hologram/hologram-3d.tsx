"use client";

import { useEffect, useRef, useState } from "react";
import type * as THREE_NS from "three";
import { BodyHologram, type BodyFigure, type Focus } from "../body-hologram";
import { bodyModel, rng, sampleHeart, sampleSurface, type BodyModel } from "./body-model";

/**
 * Holograma 3D de partículas (WebGL con three.js, cargado bajo demanda).
 * Brillo de borde por fresnel, polvo luminoso que asciende, barrido de escaneo y
 * resaltado de la zona del widget elegido (el corazón late a tu FC en reposo).
 * Sin WebGL, cae a la silueta SVG.
 */

type Props = { figure: BodyFigure; bmi: number | null; heightCm: number | null; focus: Focus | null; bpm: number | null; className?: string };

const COLORS: Record<Focus, [number, number, number]> = {
  hr: [1.0, 0.33, 0.38],
  hrv: [0.97, 0.45, 0.75],
  sleep: [0.6, 0.5, 1.0],
  steps: [1.0, 0.62, 0.25],
  recovery: [0.24, 0.86, 0.72],
  stress: [0.96, 0.7, 0.33],
  body: [0.45, 0.85, 1.0],
};

const VERT = /* glsl */ `
  attribute float aRand;
  uniform float uTime;
  uniform float uSize;
  uniform float uKind;      // 0 cuerpo, 1 polvo, 2 grupo resaltado, 3 suelo, 4 halo
  uniform float uMode;      // 0 nada, 1 esfera, 2 piernas, 3 todo, 4 cabeza
  uniform float uAmt;
  uniform vec3 uFocusColor;
  uniform vec3 uCenter;
  uniform float uRadius;
  uniform float uHipY;
  uniform float uTop;
  uniform float uBeat;
  uniform float uOpacity;
  varying vec3 vColor;
  varying float vAlpha;

  void main() {
    vec3 p = position;
    float lift = 0.0;
    if (uKind == 1.0) {
      // polvo: sube y se desvanece
      lift = fract(uTime * (0.025 + aRand * 0.05) + aRand * 7.0);
      p += normal * lift * 0.05;
      p.y += lift * 0.22;
    }
    if (uKind == 2.0) p = uCenter + (p - uCenter) * (1.0 + 0.16 * uBeat);

    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    vec3 n = normalize(normalMatrix * normal);
    float rim = (uKind == 0.0 || uKind == 4.0) ? pow(1.0 - abs(dot(n, normalize(-mv.xyz))), 2.2) : 0.5;
    float glint = step(0.982, aRand);
    float tw = 0.55 + 0.45 * sin(uTime * (1.2 + aRand * 2.5) + aRand * 60.0);

    float scanY = mod(uTime * 0.32, uTop * 1.35) - uTop * 0.1;
    float scan = uKind == 0.0 ? smoothstep(0.05, 0.0, abs(position.y - scanY)) * 0.45 : 0.0;

    // region: zona resaltada (fija el color); mask: intensidad (puede pulsar)
    float region = 0.0;
    float mask = 0.0;
    if (uKind == 0.0 || uKind == 1.0 || uKind == 4.0) {
      if (uMode == 1.0) { region = 1.0 - smoothstep(uRadius * 0.35, uRadius, distance(position, uCenter)); mask = region; }
      else if (uMode == 2.0) {
        region = (1.0 - smoothstep(uHipY - 0.04, uHipY + 0.03, position.y)) * (1.0 - smoothstep(0.15, 0.17, abs(position.x)));
        mask = region * (0.25 + 0.75 * smoothstep(0.7, 1.0, fract(position.y * 3.2 - uTime * 1.1)));
      } else if (uMode == 3.0) { region = 1.0; mask = 0.55 + 0.45 * sin(uTime * 2.2 - position.y * 3.0); }
      else if (uMode == 4.0) { region = 0.7; mask = 0.7; }
      region *= uAmt;
      mask *= uAmt;
    }

    vec3 base = mix(vec3(0.12, 0.45, 1.0), vec3(0.8, 0.94, 1.0), clamp(rim * 1.1 + scan + glint * 0.8, 0.0, 1.0));
    if (uKind == 4.0) base = vec3(0.1, 0.4, 1.0);
    if (uKind == 3.0) base = vec3(0.35, 0.7, 1.0);
    vec3 col = mix(base, uFocusColor, uKind == 2.0 ? 1.0 : region * 0.9);
    vColor = col;

    float a;
    if (uKind == 0.0) a = (0.32 + 0.68 * rim) * tw + scan + mask * 0.55 + glint * tw * 0.8;
    else if (uKind == 4.0) a = (0.05 + 0.08 * rim) * (1.0 + mask * 2.0);
    else if (uKind == 1.0) a = (1.0 - lift) * tw * 0.9 * (0.6 + mask);
    else if (uKind == 2.0) a = (0.55 + 0.45 * tw) * (0.7 + 0.3 * uBeat);
    else a = 0.35 + 0.35 * tw;
    // en zona resaltada, menos alfa: la suma aditiva no debe quemar a blanco
    if (uKind != 2.0) a *= 1.0 - region * 0.4;
    vAlpha = a * uOpacity;

    float size = uSize * (0.55 + aRand * 0.9);
    if (uKind == 0.0) size *= 0.8 + rim * 1.3 + scan + mask * 0.3 + glint * 0.9 * tw;
    if (uKind == 4.0) size *= 7.0;
    if (uKind == 1.0) size *= 1.1;
    if (uKind == 2.0) size *= 1.25;
    gl_PointSize = size / -mv.z;
    gl_Position = projectionMatrix * mv;
  }
`;

const FRAG = /* glsl */ `
  varying vec3 vColor;
  varying float vAlpha;
  void main() {
    float d = length(gl_PointCoord - 0.5);
    float core = smoothstep(0.5, 0.0, d);
    float a = core * core * vAlpha;
    if (a < 0.003) discard;
    gl_FragColor = vec4(vColor * (0.8 + core * 0.6), a);
  }
`;

function webglAvailable() {
  try {
    const c = document.createElement("canvas");
    return Boolean(c.getContext("webgl2") || c.getContext("webgl"));
  } catch {
    return false;
  }
}

type Scene = {
  setFocus: (f: Focus | null) => void;
  setBpm: (b: number | null) => void;
  dispose: () => void;
};

export function Hologram3D(props: Props) {
  const wrap = useRef<HTMLDivElement>(null);
  const scene = useRef<Scene | null>(null);
  const [failed, setFailed] = useState(false);
  const [ready, setReady] = useState(false);
  const [ruler, setRuler] = useState<{ top: number; bottom: number } | null>(null);
  const live = useRef(props);
  live.current = props;

  // (Re)crea la escena cuando cambia la figura o el IMC
  useEffect(() => {
    const el = wrap.current;
    if (!el) return;
    if (!webglAvailable()) {
      setFailed(true);
      return;
    }
    let cancelled = false;
    let dispose: (() => void) | undefined;
    import("three")
      .then((THREE) => {
        if (cancelled) return;
        const s = build(THREE, el, bodyModel(props.figure, props.bmi), setRuler);
        s.setFocus(live.current.focus);
        s.setBpm(live.current.bpm);
        scene.current = s;
        dispose = s.dispose;
        setReady(true);
      })
      .catch(() => setFailed(true));
    return () => {
      cancelled = true;
      dispose?.();
      scene.current = null;
    };
  }, [props.figure, props.bmi]);

  useEffect(() => scene.current?.setFocus(props.focus), [props.focus]);
  useEffect(() => scene.current?.setBpm(props.bpm), [props.bpm]);

  if (failed) return <BodyHologram {...props} />;
  return (
    <div className={props.className} style={{ position: "relative", width: "100%", height: "100%" }}>
      <div ref={wrap} className="absolute inset-0 transition-opacity duration-700" style={{ opacity: ready ? 1 : 0, touchAction: "pan-y" }} aria-hidden />
      {ruler && props.heightCm !== null && (
        <div aria-hidden className="pointer-events-none absolute left-1 font-mono text-[11px] text-[#5fd4ff]" style={{ top: `${ruler.top}%`, height: `${ruler.bottom - ruler.top}%` }}>
          <div className="absolute inset-y-0 left-0 w-px bg-[#5fd4ff]/40" />
          <div className="absolute left-0 top-0 h-px w-3 bg-[#5fd4ff]/70" />
          <div className="absolute bottom-0 left-0 h-px w-3 bg-[#5fd4ff]/70" />
          <span className="absolute -top-5 left-0 whitespace-nowrap">{Math.round(props.heightCm)} cm</span>
        </div>
      )}
    </div>
  );
}

function build(THREE: typeof THREE_NS, el: HTMLDivElement, model: BodyModel, onRuler: (r: { top: number; bottom: number }) => void): Scene {
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const small = el.clientWidth < 220;
  const renderer = new THREE.WebGLRenderer({ antialias: false, alpha: true, powerPreference: "low-power" });
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  renderer.setPixelRatio(dpr);
  renderer.setClearColor(0x000000, 0);
  el.appendChild(renderer.domElement);
  renderer.domElement.style.width = "100%";
  renderer.domElement.style.height = "100%";

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(26, 0.5, 0.1, 20);
  const midY = model.height * 0.5;
  camera.position.set(0, midY + 0.05, 4.4);
  camera.lookAt(0, midY - 0.02, 0);

  const group = new THREE.Group();
  scene.add(group);

  const uniforms = () => ({
    uTime: { value: 0 },
    uSize: { value: 1 },
    uKind: { value: 0 },
    uMode: { value: 0 },
    uAmt: { value: 0 },
    uFocusColor: { value: new THREE.Color(0.4, 0.8, 1) },
    uCenter: { value: new THREE.Vector3() },
    uRadius: { value: 0.1 },
    uHipY: { value: model.hipY },
    uTop: { value: model.height },
    uBeat: { value: 0 },
    uOpacity: { value: 1 },
  });
  const material = (kind: number) =>
    new THREE.ShaderMaterial({
      uniforms: { ...uniforms(), uKind: { value: kind } },
      vertexShader: VERT,
      fragmentShader: FRAG,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
  const randAttr = (n: number, seed: number) => {
    const r = rng(seed);
    return new THREE.BufferAttribute(Float32Array.from({ length: n }, () => r()), 1);
  };
  const points = (positions: Float32Array, normals: Float32Array | null, kind: number, seed: number) => {
    const g = new THREE.BufferGeometry();
    const n = positions.length / 3;
    g.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    g.setAttribute("normal", new THREE.BufferAttribute(normals ?? new Float32Array(n * 3).fill(0), 3));
    g.setAttribute("aRand", randAttr(n, seed));
    const m = material(kind);
    const p = new THREE.Points(g, m);
    p.frustumCulled = false;
    return p;
  };

  // Cuerpo
  const surf = sampleSurface(model, small ? 16000 : 26000);
  const body = points(surf.positions, surf.normals, 0, 1);
  // Halo: un subconjunto con puntos grandes y muy tenues (efecto de resplandor volumétrico)
  const haloN = Math.floor(surf.n / 6);
  const halo = points(surf.positions.slice(0, haloN * 18).filter((_, i) => Math.floor(i / 3) % 6 === 0), surf.normals.slice(0, haloN * 18).filter((_, i) => Math.floor(i / 3) % 6 === 0), 4, 9);
  group.add(halo);
  group.add(body);

  // Polvo cerca de la superficie
  const dustN = small ? 500 : 900;
  const r = rng(5);
  const dustPos = new Float32Array(dustN * 3);
  const dustNor = new Float32Array(dustN * 3);
  for (let i = 0; i < dustN; i++) {
    const j = Math.floor(r() * surf.n);
    const off = 0.005 + r() * 0.05;
    for (let a = 0; a < 3; a++) {
      dustNor[i * 3 + a] = surf.normals[j * 3 + a];
      dustPos[i * 3 + a] = surf.positions[j * 3 + a] + surf.normals[j * 3 + a] * off;
    }
  }
  const dust = points(dustPos, dustNor, 1, 2);
  group.add(dust);

  // Plataforma: anillos de puntos en el suelo
  const ringPos: number[] = [];
  for (const [rad, n] of [
    [0.26, 160],
    [0.34, 200],
    [0.42, 120],
  ] as const) {
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2;
      ringPos.push(Math.cos(a) * rad, 0.002, Math.sin(a) * rad);
    }
  }
  for (let i = 0; i < 500; i++) {
    const a = r() * Math.PI * 2;
    const rad = Math.sqrt(r()) * 0.3;
    ringPos.push(Math.cos(a) * rad, 0.002, Math.sin(a) * rad);
  }
  const floor = points(new Float32Array(ringPos), null, 3, 3);
  scene.add(floor);

  // Grupos resaltados: corazón, columna (estrés) y cerebro (sueño)
  const heartRaw = sampleHeart(small ? 700 : 1200);
  const heartPos = new Float32Array(heartRaw.length);
  for (let i = 0; i < heartRaw.length; i += 3) {
    heartPos[i] = model.heart[0] + heartRaw[i] * 0.065;
    heartPos[i + 1] = model.heart[1] + heartRaw[i + 1] * 0.065;
    heartPos[i + 2] = model.heart[2] + heartRaw[i + 2] * 0.065;
  }
  const heart = points(heartPos, null, 2, 4);

  const spinePos: number[] = [];
  const { from, to, z } = model.spine;
  for (let i = 0; i < 700; i++) {
    const y = from + r() * (to - from);
    spinePos.push((r() - 0.5) * 0.012, y, z + (r() - 0.5) * 0.012);
  }
  // ramas nerviosas hacia brazos y piernas
  for (const [y0, dx, dy] of [
    [1.42, 0.18, -0.03],
    [1.42, -0.18, -0.03],
    [0.98, 0.08, -0.08],
    [0.98, -0.08, -0.08],
    [1.2, 0.1, 0.0],
    [1.2, -0.1, 0.0],
  ] as const) {
    for (let i = 0; i < 90; i++) {
      const t = r();
      spinePos.push(dx * t + (r() - 0.5) * 0.008, y0 + dy * t + (r() - 0.5) * 0.008, z + 0.02 * t);
    }
  }
  const spine = points(new Float32Array(spinePos), null, 2, 6);

  const brainPos: number[] = [];
  for (let i = 0; i < 900; i++) {
    const u = r() * 2 - 1;
    const th = r() * Math.PI * 2;
    const s = Math.sqrt(1 - u * u);
    const rr = Math.cbrt(r()) * 0.8;
    const y = Math.abs(u) * 0.75 + 0.1; // mitad superior
    brainPos.push(model.head[0] + s * Math.cos(th) * rr * model.headR[0], model.head[1] + y * rr * model.headR[1], model.head[2] + s * Math.sin(th) * rr * model.headR[2]);
  }
  const brain = points(new Float32Array(brainPos), null, 2, 8);

  const clusters = { hr: heart, hrv: heart, stress: spine, sleep: brain } as Partial<Record<Focus, THREE_NS.Points>>;
  for (const c of [heart, spine, brain]) {
    c.visible = false;
    group.add(c);
  }

  // Tamaño y regla
  let cssH = 1;
  const resize = () => {
    const w = Math.max(1, el.clientWidth);
    const h = Math.max(1, el.clientHeight);
    cssH = h;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    const top = new THREE.Vector3(0, model.height, 0).project(camera);
    const bottom = new THREE.Vector3(0, 0, 0).project(camera);
    onRuler({ top: ((1 - top.y) / 2) * 100, bottom: ((1 - bottom.y) / 2) * 100 });
    frame(performance.now(), true);
  };

  // Estado de foco
  let focus: Focus | null = null;
  let amt = 0;
  let bpm = 62;
  const allMats = [body, halo, dust, floor, heart, spine, brain].map((p) => p.material as THREE_NS.ShaderMaterial);
  const applyFocus = () => {
    const mode =
      focus === "hr" || focus === "hrv" ? 1 : focus === "steps" ? 2 : focus === "recovery" || focus === "body" ? 3 : focus === "sleep" || focus === "stress" ? 1 : 0;
    const center = focus === "sleep" || focus === "stress" ? model.head : model.heart;
    const radius = focus === "sleep" || focus === "stress" ? 0.16 : 0.13;
    for (const m of allMats) {
      m.uniforms.uMode.value = mode;
      m.uniforms.uCenter.value.set(...center);
      m.uniforms.uRadius.value = radius;
      if (focus) m.uniforms.uFocusColor.value.setRGB(...COLORS[focus]);
    }
    // el corazón y la columna usan su propio centro para el latido
    (heart.material as THREE_NS.ShaderMaterial).uniforms.uCenter.value.set(...model.heart);
    for (const c of [heart, spine, brain]) c.visible = false;
    const c = focus ? clusters[focus] : undefined;
    if (c) c.visible = true;
  };

  // Arrastrar para girar
  let drag = 0;
  let dragging: number | null = null;
  const onDown = (e: PointerEvent) => {
    dragging = e.clientX;
  };
  const onMove = (e: PointerEvent) => {
    if (dragging === null) return;
    drag += (e.clientX - dragging) * 0.012;
    dragging = e.clientX;
    if (reduce) frame(performance.now(), true);
  };
  const onUp = () => {
    dragging = null;
  };
  renderer.domElement.addEventListener("pointerdown", onDown);
  window.addEventListener("pointermove", onMove);
  window.addEventListener("pointerup", onUp);

  let raf = 0;
  let visible = true;
  const t0 = performance.now();
  let last = t0;
  function frame(now: number, once = false) {
    const t = reduce ? 3 : (now - t0) / 1000;
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    amt = reduce ? (focus ? 1 : 0) : amt + ((focus ? 1 : 0) - amt) * Math.min(1, dt * 5);
    // latido: golpe principal + rebote
    const ph = ((t * bpm) / 60) % 1;
    const beat = Math.exp(-ph * 14) + 0.55 * (ph > 0.22 ? Math.exp(-(ph - 0.22) * 16) : 0);
    group.rotation.y = (reduce ? 0 : Math.sin(t * 0.22) * 0.55) + drag;
    const size = 8.2 * dpr * (cssH / 480);
    for (const m of allMats) {
      m.uniforms.uTime.value = t;
      m.uniforms.uSize.value = size;
      m.uniforms.uAmt.value = amt;
      // solo el corazón (y la zona del pecho) laten
      m.uniforms.uBeat.value = focus === "hr" || focus === "hrv" ? (reduce ? 0.4 : beat) : 0;
    }
    for (const c of [heart, spine, brain]) (c.material as THREE_NS.ShaderMaterial).uniforms.uOpacity.value = amt;
    renderer.render(scene, camera);
    if (!once && !reduce && visible) raf = requestAnimationFrame((n) => frame(n));
  }

  const ro = new ResizeObserver(resize);
  ro.observe(el);
  const io = new IntersectionObserver(([e]) => {
    const was = visible;
    visible = e.isIntersecting && document.visibilityState === "visible";
    if (visible && !was && !reduce) raf = requestAnimationFrame((n) => frame(n));
  });
  io.observe(el);
  const onVis = () => {
    const was = visible;
    visible = document.visibilityState === "visible";
    if (visible && !was && !reduce) {
      last = performance.now();
      raf = requestAnimationFrame((n) => frame(n));
    }
  };
  document.addEventListener("visibilitychange", onVis);
  resize();
  if (!reduce) raf = requestAnimationFrame((n) => frame(n));

  return {
    setFocus: (f) => {
      focus = f;
      applyFocus();
      if (reduce) frame(performance.now(), true);
    },
    setBpm: (b) => {
      bpm = Math.max(40, Math.min(150, b ?? 62));
    },
    dispose: () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
      document.removeEventListener("visibilitychange", onVis);
      renderer.domElement.removeEventListener("pointerdown", onDown);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      scene.traverse((o) => {
        if (o instanceof THREE.Points) {
          o.geometry.dispose();
          (o.material as THREE_NS.Material).dispose();
        }
      });
      renderer.dispose();
      renderer.domElement.remove();
    },
  };
}

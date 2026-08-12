/* ============================================================
   VERITAS AI — the living intelligence universe
   Three.js particle cosmos + GSAP ScrollTrigger camera journey
   ============================================================ */

import * as THREE from "three";
import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js";
import { RenderPass } from "three/addons/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/addons/postprocessing/UnrealBloomPass.js";

gsap.registerPlugin(ScrollTrigger);

const REDUCED = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const TOUCH = window.matchMedia("(hover: none), (pointer: coarse)").matches;
const IS_SMALL = Math.min(window.innerWidth, window.innerHeight) < 640;

/* ------------------------------------------------------------
   Smooth scroll (Lenis) driving GSAP ScrollTrigger
------------------------------------------------------------ */

let lenis = null;
if (!REDUCED && typeof Lenis !== "undefined") {
  lenis = new Lenis({ lerp: 0.09, wheelMultiplier: 0.9 });
  lenis.on("scroll", ScrollTrigger.update);
  gsap.ticker.add((t) => lenis.raf(t * 1000));
  gsap.ticker.lagSmoothing(0);
}

document.querySelectorAll('a[href^="#"]').forEach((a) => {
  a.addEventListener("click", (e) => {
    const target = document.querySelector(a.getAttribute("href"));
    if (!target) return;
    e.preventDefault();
    if (lenis) lenis.scrollTo(target, { offset: 0, duration: 2.2 });
    else target.scrollIntoView({ behavior: "smooth" });
  });
});

/* ------------------------------------------------------------
   Scene state — the single source of truth the scroll drives
------------------------------------------------------------ */

const COLORS = {
  cyan: new THREE.Color("#5ed4ff"),
  cyanDim: new THREE.Color("#2e6f96"),
  gold: new THREE.Color("#ffc987"),
  violet: new THREE.Color("#b9a0ff"),
  green: new THREE.Color("#7cf0c3"),
  ice: new THREE.Color("#bfe9ff"),
  deep: new THREE.Color("#17436b"),
};

const state = {
  morph: 0,          // 0 scatter → 1 clusters → 2 core shell → 3 tri-ring lattice → 4 globe
  opacity: 0,        // global particle opacity
  lines: 0,          // neural pathway opacity
  core: 0,           // AI core strength
  drift: 1,          // idle particle drift
  swirl: 0.02,       // rotation speed of the universe
  camX: 0, camY: 0, camZ: 62,
  lookX: 0, lookY: 0, // where the camera looks — frames the core away from text
  tint: COLORS.cyanDim.clone(),
  pulse: -20,        // radius of the awakening pulse wave
};

/* ------------------------------------------------------------
   Renderer / scene / camera
------------------------------------------------------------ */

const canvas = document.getElementById("gl");
let world = null;

function buildWorld() {
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: false,
      alpha: false,
      powerPreference: "high-performance",
    });
  } catch (err) {
    console.warn("WebGL unavailable — running interface layer only.", err);
    return null;
  }

  renderer.setClearColor(new THREE.Color("#030509"), 1);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.75));
  renderer.setSize(window.innerWidth, window.innerHeight);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(
    55, window.innerWidth / window.innerHeight, 0.1, 400
  );
  camera.position.set(0, 0, state.camZ);

  /* ----------------------------------------------------------
     Particle layouts
  ---------------------------------------------------------- */

  const COUNT = IS_SMALL ? 7000 : 17000;

  const scatter = new Float32Array(COUNT * 3);
  const cluster = new Float32Array(COUNT * 3);
  const shell = new Float32Array(COUNT * 3);
  const lattice = new Float32Array(COUNT * 3);
  const globe = new Float32Array(COUNT * 3);
  const seeds = new Float32Array(COUNT);
  const scales = new Float32Array(COUNT);

  const CLUSTERS = 8; // one per information fragment type
  const clusterCenters = [];
  for (let c = 0; c < CLUSTERS; c++) {
    const a = (c / CLUSTERS) * Math.PI * 2;
    clusterCenters.push(new THREE.Vector3(
      Math.cos(a) * 15 + (Math.random() - 0.5) * 4,
      Math.sin(a * 2.3) * 6 + (Math.random() - 0.5) * 4,
      Math.sin(a) * 12 + (Math.random() - 0.5) * 4
    ));
  }

  const rings = [
    { tilt: new THREE.Euler(0.5, 0.2, 0.4) },
    { tilt: new THREE.Euler(-0.6, 1.2, -0.3) },
    { tilt: new THREE.Euler(1.4, -0.7, 0.9) },
  ];

  const v = new THREE.Vector3();
  const GOLDEN = Math.PI * (3 - Math.sqrt(5));

  for (let i = 0; i < COUNT; i++) {
    const i3 = i * 3;
    seeds[i] = Math.random();
    scales[i] = 0.5 + Math.random() * 1.6;

    // 0 — wide chaotic scatter
    v.randomDirection().multiplyScalar(22 + Math.pow(Math.random(), 0.7) * 55);
    v.y *= 0.75;
    scatter.set([v.x, v.y, v.z], i3);

    // 1 — fragmented clusters (disconnected islands of information)
    const cc = clusterCenters[i % CLUSTERS];
    v.set(
      cc.x + gauss() * 3.2,
      cc.y + gauss() * 2.6,
      cc.z + gauss() * 3.2
    );
    cluster.set([v.x, v.y, v.z], i3);

    // 2 — the core shell (everything converges on intelligence)
    v.randomDirection().multiplyScalar(7.5 + gauss() * 1.4);
    shell.set([v.x, v.y, v.z], i3);

    // 3 — three interlocking rings (finance / enterprise / software merge)
    const ring = rings[i % 3];
    const t = Math.random() * Math.PI * 2;
    v.set(
      Math.cos(t) * 14 + gauss() * 1.1,
      gauss() * 1.1,
      Math.sin(t) * 14 + gauss() * 1.1
    );
    v.applyEuler(ring.tilt);
    lattice.set([v.x, v.y, v.z], i3);

    // 4 — planetary network (fibonacci sphere)
    const y = 1 - (i / (COUNT - 1)) * 2;
    const rad = Math.sqrt(Math.max(0, 1 - y * y));
    const th = GOLDEN * i;
    v.set(Math.cos(th) * rad, y, Math.sin(th) * rad)
      .multiplyScalar(28 + Math.random() * 1.6);
    globe.set([v.x, v.y, v.z], i3);
  }

  function gauss() {
    return (Math.random() + Math.random() + Math.random() - 1.5) * 1.15;
  }

  /* ----------------------------------------------------------
     Shared shader chunks
  ---------------------------------------------------------- */

  const MORPH_GLSL = /* glsl */ `
    attribute vec3 aCluster;
    attribute vec3 aShell;
    attribute vec3 aLattice;
    attribute vec3 aGlobe;
    attribute float aSeed;

    uniform float uMorph;
    uniform float uTime;
    uniform float uDrift;
    uniform float uSwirl;
    uniform vec3 uMouse;
    uniform float uMouseOn;
    uniform float uPulse;

    varying float vGlow;
    varying float vSeed;

    vec3 morphed(vec3 base) {
      vec3 p = base;
      p = mix(p, aCluster, smoothstep(0.0, 1.0, uMorph));
      p = mix(p, aShell,   smoothstep(1.0, 2.0, uMorph));
      p = mix(p, aLattice, smoothstep(2.0, 3.0, uMorph));
      p = mix(p, aGlobe,   smoothstep(3.0, 4.0, uMorph));

      // slow universal rotation
      float ang = uTime * uSwirl + aSeed * 0.0;
      float ca = cos(ang), sa = sin(ang);
      p = vec3(p.x * ca - p.z * sa, p.y, p.x * sa + p.z * ca);

      // living drift — every particle breathes
      p += vec3(
        sin(uTime * 0.31 + aSeed * 61.0),
        cos(uTime * 0.24 + aSeed * 47.0),
        sin(uTime * 0.27 + aSeed * 83.0)
      ) * (0.25 + aSeed * 0.45) * uDrift;

      // cursor energy field
      vec3 toMouse = p - uMouse;
      float md = length(toMouse);
      float influence = smoothstep(7.0, 0.0, md) * uMouseOn;
      p += normalize(toMouse + 0.0001) * influence * 1.6;
      vGlow = influence * 1.4;

      // the awakening pulse — a wave of intelligence passing through
      float ring = smoothstep(3.0, 0.0, abs(length(p) - uPulse));
      vGlow += ring * 1.2;

      vSeed = aSeed;
      return p;
    }
  `;

  /* ----------------------------------------------------------
     Particles
  ---------------------------------------------------------- */

  const pGeo = new THREE.BufferGeometry();
  pGeo.setAttribute("position", new THREE.BufferAttribute(scatter, 3));
  pGeo.setAttribute("aCluster", new THREE.BufferAttribute(cluster, 3));
  pGeo.setAttribute("aShell", new THREE.BufferAttribute(shell, 3));
  pGeo.setAttribute("aLattice", new THREE.BufferAttribute(lattice, 3));
  pGeo.setAttribute("aGlobe", new THREE.BufferAttribute(globe, 3));
  pGeo.setAttribute("aSeed", new THREE.BufferAttribute(seeds, 1));
  pGeo.setAttribute("aScale", new THREE.BufferAttribute(scales, 1));

  const uniforms = {
    uMorph: { value: state.morph },
    uTime: { value: 0 },
    uDrift: { value: 1 },
    uSwirl: { value: state.swirl },
    uMouse: { value: new THREE.Vector3(999, 999, 0) },
    uMouseOn: { value: TOUCH ? 0 : 1 },
    uPulse: { value: -20 },
    uOpacity: { value: 0 },
    uTint: { value: state.tint },
    uIce: { value: COLORS.ice },
    uSize: { value: IS_SMALL ? 2.4 : 2.9 },
  };

  const pMat = new THREE.ShaderMaterial({
    uniforms,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    vertexShader: /* glsl */ `
      attribute float aScale;
      uniform float uSize;
      ${MORPH_GLSL}
      void main() {
        vec3 p = morphed(position);
        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        gl_Position = projectionMatrix * mv;
        gl_PointSize = uSize * aScale * (46.0 / -mv.z) * (1.0 + vGlow * 0.9);
        gl_PointSize = min(gl_PointSize, 9.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uOpacity;
      uniform vec3 uTint;
      uniform vec3 uIce;
      varying float vGlow;
      varying float vSeed;
      void main() {
        vec2 uv = gl_PointCoord - 0.5;
        float d = length(uv);
        float disc = smoothstep(0.5, 0.08, d);
        vec3 col = mix(uTint, uIce, vSeed * 0.35 + vGlow * 0.5);
        float alpha = disc * uOpacity * (0.35 + vSeed * 0.65 + vGlow);
        gl_FragColor = vec4(col * (0.8 + vGlow), alpha);
      }
    `,
  });

  const points = new THREE.Points(pGeo, pMat);
  points.frustumCulled = false;
  scene.add(points);

  /* ----------------------------------------------------------
     Neural pathways — lines that live on the same particles
  ---------------------------------------------------------- */

  const SEGMENTS = IS_SMALL ? 420 : 950;
  const lPos = new Float32Array(SEGMENTS * 2 * 3);
  const lCluster = new Float32Array(SEGMENTS * 2 * 3);
  const lShell = new Float32Array(SEGMENTS * 2 * 3);
  const lLattice = new Float32Array(SEGMENTS * 2 * 3);
  const lGlobe = new Float32Array(SEGMENTS * 2 * 3);
  const lSeed = new Float32Array(SEGMENTS * 2);
  const lEnd = new Float32Array(SEGMENTS * 2);

  function copyParticle(srcIdx, dstIdx) {
    for (const [src, dst] of [
      [scatter, lPos], [cluster, lCluster], [shell, lShell],
      [lattice, lLattice], [globe, lGlobe],
    ]) {
      dst[dstIdx * 3] = src[srcIdx * 3];
      dst[dstIdx * 3 + 1] = src[srcIdx * 3 + 1];
      dst[dstIdx * 3 + 2] = src[srcIdx * 3 + 2];
    }
    lSeed[dstIdx] = seeds[srcIdx];
  }

  for (let s = 0; s < SEGMENTS; s++) {
    let a, b;
    if (s % 5 === 0) {
      // occasional long-range connection between clusters
      a = Math.floor(Math.random() * COUNT);
      b = Math.floor(Math.random() * COUNT);
    } else {
      // mostly local connections inside one cluster
      const c = s % CLUSTERS;
      a = c + CLUSTERS * Math.floor(Math.random() * (COUNT / CLUSTERS - 1));
      b = c + CLUSTERS * Math.floor(Math.random() * (COUNT / CLUSTERS - 1));
    }
    copyParticle(a, s * 2);
    copyParticle(b, s * 2 + 1);
    lEnd[s * 2] = 0;
    lEnd[s * 2 + 1] = 1;
  }

  const lGeo = new THREE.BufferGeometry();
  lGeo.setAttribute("position", new THREE.BufferAttribute(lPos, 3));
  lGeo.setAttribute("aCluster", new THREE.BufferAttribute(lCluster, 3));
  lGeo.setAttribute("aShell", new THREE.BufferAttribute(lShell, 3));
  lGeo.setAttribute("aLattice", new THREE.BufferAttribute(lLattice, 3));
  lGeo.setAttribute("aGlobe", new THREE.BufferAttribute(lGlobe, 3));
  lGeo.setAttribute("aSeed", new THREE.BufferAttribute(lSeed, 1));
  lGeo.setAttribute("aEnd", new THREE.BufferAttribute(lEnd, 1));

  const lineUniforms = {
    uMorph: uniforms.uMorph,
    uTime: uniforms.uTime,
    uDrift: uniforms.uDrift,
    uSwirl: uniforms.uSwirl,
    uMouse: uniforms.uMouse,
    uMouseOn: uniforms.uMouseOn,
    uPulse: uniforms.uPulse,
    uTint: uniforms.uTint,
    uIce: { value: COLORS.ice },
    uLineOpacity: { value: 0 },
  };

  const lMat = new THREE.ShaderMaterial({
    uniforms: lineUniforms,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    vertexShader: /* glsl */ `
      attribute float aEnd;
      varying float vEnd;
      ${MORPH_GLSL}
      void main() {
        vec3 p = morphed(position);
        vEnd = aEnd;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uLineOpacity;
      uniform float uTime;
      uniform vec3 uTint;
      uniform vec3 uIce;
      varying float vSeed;
      varying float vEnd;
      varying float vGlow;
      void main() {
        // energy travelling along each pathway
        float flow = 0.35 + 0.65 * pow(
          0.5 + 0.5 * sin(uTime * 1.6 + vSeed * 40.0 - vEnd * 6.283), 3.0);
        vec3 col = mix(uTint, uIce, 0.3 + vGlow);
        gl_FragColor = vec4(col, uLineOpacity * flow * (0.16 + vGlow * 0.4));
      }
    `,
  });

  const lines = new THREE.LineSegments(lGeo, lMat);
  lines.frustumCulled = false;
  scene.add(lines);

  /* ----------------------------------------------------------
     The AI Core — pure intelligence, visualized
  ---------------------------------------------------------- */

  const coreUniforms = {
    uTime: uniforms.uTime,
    uCore: { value: 0 },
    uTint: uniforms.uTint,
  };

  const coreMat = new THREE.ShaderMaterial({
    uniforms: coreUniforms,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    vertexShader: /* glsl */ `
      uniform float uTime;
      varying vec3 vN;
      varying vec3 vView;
      varying float vDisp;
      void main() {
        // slow breathing displacement — alive, not mechanical
        float d =
          sin(position.x * 1.7 + uTime * 0.6) *
          sin(position.y * 2.1 + uTime * 0.5) *
          sin(position.z * 1.9 + uTime * 0.7);
        vDisp = d;
        vec3 p = position + normal * d * 0.22;
        vN = normalMatrix * normal;
        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        vView = -mv.xyz;
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uCore;
      uniform vec3 uTint;
      varying vec3 vN;
      varying vec3 vView;
      varying float vDisp;
      void main() {
        vec3 n = normalize(vN);
        vec3 vd = normalize(vView);
        float fresnel = pow(1.0 - abs(dot(n, vd)), 2.4);
        float veins = smoothstep(0.25, 0.9, abs(vDisp));
        vec3 col = uTint * (fresnel * 1.6 + veins * 0.35) + vec3(0.9, 0.97, 1.0) * fresnel * 0.4;
        gl_FragColor = vec4(col, (fresnel * 0.9 + veins * 0.12) * uCore);
      }
    `,
  });

  const core = new THREE.Mesh(new THREE.IcosahedronGeometry(3.1, 24), coreMat);
  scene.add(core);

  // soft radial halo behind the core
  const glowCanvas = document.createElement("canvas");
  glowCanvas.width = glowCanvas.height = 256;
  const gctx = glowCanvas.getContext("2d");
  const grad = gctx.createRadialGradient(128, 128, 0, 128, 128, 128);
  grad.addColorStop(0, "rgba(160, 225, 255, 0.85)");
  grad.addColorStop(0.25, "rgba(90, 180, 255, 0.28)");
  grad.addColorStop(0.6, "rgba(50, 110, 200, 0.07)");
  grad.addColorStop(1, "rgba(0, 0, 0, 0)");
  gctx.fillStyle = grad;
  gctx.fillRect(0, 0, 256, 256);

  const glowMat = new THREE.SpriteMaterial({
    map: new THREE.CanvasTexture(glowCanvas),
    transparent: true,
    opacity: 0,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const glow = new THREE.Sprite(glowMat);
  glow.scale.setScalar(26);
  scene.add(glow);

  /* ----------------------------------------------------------
     Post-processing — subtle cinematic bloom
  ---------------------------------------------------------- */

  let composer = null;
  if (!IS_SMALL && !REDUCED) {
    composer = new EffectComposer(renderer);
    composer.addPass(new RenderPass(scene, camera));
    const bloom = new UnrealBloomPass(
      new THREE.Vector2(window.innerWidth, window.innerHeight),
      0.38, 0.8, 0.22
    );
    composer.addPass(bloom);
  }

  return {
    renderer, scene, camera, composer,
    uniforms, lineUniforms, coreUniforms,
    core, glow, glowMat,
  };
}

world = buildWorld();

/* ------------------------------------------------------------
   Mouse → world-space energy field + camera parallax
------------------------------------------------------------ */

const mouseNDC = new THREE.Vector2(0, 0);
const mouseTarget = new THREE.Vector3(999, 999, 0);
const raycaster = new THREE.Raycaster();
const plane = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0);

if (!TOUCH) {
  window.addEventListener("mousemove", (e) => {
    mouseNDC.x = (e.clientX / window.innerWidth) * 2 - 1;
    mouseNDC.y = -(e.clientY / window.innerHeight) * 2 + 1;
    if (world) {
      raycaster.setFromCamera(mouseNDC, world.camera);
      raycaster.ray.intersectPlane(plane, mouseTarget) || mouseTarget.set(999, 999, 0);
    }
  });
}

/* ------------------------------------------------------------
   The journey — each scene retargets the universe
------------------------------------------------------------ */

const SCENES = {
  void: { morph: 0, opacity: 0.7, lines: 0, core: 0, drift: 1, swirl: 0.016, camX: 0, camY: 0, camZ: 62, lookX: 0, lookY: 0, tint: COLORS.cyanDim },
  fragments: { morph: 1, opacity: 0.9, lines: 0, core: 0, drift: 1, swirl: 0.02, camX: 0, camY: 1, camZ: 44, lookX: 0, lookY: 0, tint: COLORS.cyanDim },
  awakening: { morph: 1, opacity: 1, lines: 1, core: 0.1, drift: 0.6, swirl: 0.03, camX: 0, camY: 0, camZ: 34, lookX: 0, lookY: 0, tint: COLORS.cyan },
  veritas: { morph: 2, opacity: 1, lines: 0.5, core: 0.8, drift: 0.4, swirl: 0.045, camX: 3, camY: 0, camZ: 21, lookX: -5, lookY: -1.5, tint: COLORS.cyan },
  financial: { morph: 2, opacity: 0.9, lines: 0.45, core: 0.55, drift: 0.5, swirl: 0.06, camX: -5, camY: 1.5, camZ: 25, lookX: 6, lookY: 0, tint: COLORS.gold },
  enterprise: { morph: 2, opacity: 0.9, lines: 0.45, core: 0.55, drift: 0.5, swirl: 0.05, camX: 5, camY: -1, camZ: 25, lookX: -6, lookY: 0, tint: COLORS.violet },
  software: { morph: 2, opacity: 0.9, lines: 0.45, core: 0.55, drift: 0.5, swirl: 0.055, camX: -4, camY: 2, camZ: 25, lookX: 6, lookY: 0, tint: COLORS.green },
  infra: { morph: 3, opacity: 1, lines: 0.7, core: 1.0, drift: 0.35, swirl: 0.07, camX: 0, camY: 5, camZ: 34, lookX: 0, lookY: -2, tint: COLORS.cyan },
  global: { morph: 4, opacity: 0.85, lines: 0.35, core: 0.5, drift: 0.25, swirl: 0.035, camX: 0, camY: 3, camZ: 76, lookX: 0, lookY: -2, tint: COLORS.cyan },
  final: { morph: 4, opacity: 0.22, lines: 0.06, core: 0.2, drift: 0.6, swirl: 0.02, camX: 0, camY: 0, camZ: 92, lookX: 0, lookY: 0, tint: COLORS.deep },
};

document.querySelectorAll("[data-scene]").forEach((section) => {
  const target = SCENES[section.dataset.scene];
  if (!target) return;

  gsap.to(state, {
    morph: target.morph,
    opacity: target.opacity,
    lines: target.lines,
    core: target.core,
    drift: target.drift,
    swirl: target.swirl,
    camX: target.camX,
    camY: target.camY,
    camZ: target.camZ,
    lookX: target.lookX,
    lookY: target.lookY,
    ease: "none",
    scrollTrigger: {
      trigger: section,
      start: "top 90%",
      end: "top 15%",
      scrub: 0.8,
    },
  });

  gsap.to(state.tint, {
    r: target.tint.r,
    g: target.tint.g,
    b: target.tint.b,
    ease: "none",
    scrollTrigger: {
      trigger: section,
      start: "top 90%",
      end: "top 15%",
      scrub: 0.8,
    },
  });
});

// the awakening pulse — fires once as intelligence emerges
ScrollTrigger.create({
  trigger: "#awakening",
  start: "top 70%",
  onEnter: () => {
    if (!world) return;
    gsap.fromTo(world.uniforms.uPulse,
      { value: 0 },
      { value: 55, duration: 3.2, ease: "power2.out" });
  },
});

// opening: darkness, then the first particles appear
gsap.to(state, { opacity: SCENES.void.opacity, duration: 4.5, delay: 0.9, ease: "power2.inOut" });

// progress bar + nav visibility
ScrollTrigger.create({
  start: 0,
  end: () => document.documentElement.scrollHeight - window.innerHeight,
  onUpdate: (self) => {
    document.querySelector(".progress__bar").style.height =
      (self.progress * 100).toFixed(2) + "%";
    document.getElementById("nav").classList.toggle(
      "is-visible", self.scroll() > window.innerHeight * 0.5);
  },
});

/* ------------------------------------------------------------
   Typography reveals
------------------------------------------------------------ */

const io = new IntersectionObserver(
  (entries) => entries.forEach((en) => {
    if (en.isIntersecting) {
      en.target.classList.add("is-in");
      if (!en.target.classList.contains("beat--frags")) io.unobserve(en.target);
    }
  }),
  { threshold: 0.25 }
);
document.querySelectorAll(".reveal, .beat--frags").forEach((el) => io.observe(el));

/* ------------------------------------------------------------
   Living node links — energy burst, then warp to the product
------------------------------------------------------------ */

document.querySelectorAll(".node-link").forEach((link) => {
  link.addEventListener("click", (e) => {
    e.preventDefault();
    const burst = document.createElement("span");
    burst.className = "link-burst";
    burst.style.left = e.clientX + "px";
    burst.style.top = e.clientY + "px";
    document.body.appendChild(burst);
    setTimeout(() => {
      const win = window.open(link.href, "_blank", "noopener");
      if (!win) window.location.href = link.href;
    }, 430);
    setTimeout(() => burst.remove(), 1300);
  });
});

/* ------------------------------------------------------------
   Cursor — an energy field, not a pointer
------------------------------------------------------------ */

if (!TOUCH) {
  const dot = document.querySelector(".cursor-dot");
  const halo = document.querySelector(".cursor-halo");
  const pos = { x: innerWidth / 2, y: innerHeight / 2 };
  const target = { x: pos.x, y: pos.y };

  window.addEventListener("mousemove", (e) => {
    target.x = e.clientX;
    target.y = e.clientY;
    dot.style.transform = `translate(${e.clientX}px, ${e.clientY}px) translate(-50%,-50%)`;
  });

  gsap.ticker.add(() => {
    pos.x += (target.x - pos.x) * 0.14;
    pos.y += (target.y - pos.y) * 0.14;
    halo.style.transform = `translate(${pos.x}px, ${pos.y}px) translate(-50%,-50%)`;
  });

  document.querySelectorAll("a, [data-hover]").forEach((el) => {
    el.addEventListener("mouseenter", () => halo.classList.add("is-hover"));
    el.addEventListener("mouseleave", () => halo.classList.remove("is-hover"));
  });
}

/* ------------------------------------------------------------
   Render loop
------------------------------------------------------------ */

if (world) {
  const { renderer, scene, camera, composer, uniforms, lineUniforms, coreUniforms, core, glow, glowMat } = world;
  const clock = new THREE.Clock();
  const smoothMouse = new THREE.Vector3(999, 999, 0);
  const look = new THREE.Vector3(0, 0, 0);

  gsap.ticker.add(() => {
    const t = clock.getElapsedTime();

    uniforms.uTime.value = t;
    uniforms.uMorph.value = state.morph;
    uniforms.uDrift.value = REDUCED ? 0 : state.drift;
    uniforms.uSwirl.value = REDUCED ? 0 : state.swirl;
    uniforms.uOpacity.value = state.opacity;
    lineUniforms.uLineOpacity.value = state.lines;
    coreUniforms.uCore.value = state.core;
    glowMat.opacity = state.core * 0.55;

    uniforms.uTint.value.copy(state.tint);

    smoothMouse.lerp(mouseTarget, 0.08);
    uniforms.uMouse.value.copy(smoothMouse);

    // the camera breathes — it is the narrator
    const bx = REDUCED ? 0 : Math.sin(t * 0.22) * 0.7;
    const by = REDUCED ? 0 : Math.cos(t * 0.18) * 0.5;
    camera.position.x += (state.camX + bx + mouseNDC.x * 1.6 - camera.position.x) * 0.05;
    camera.position.y += (state.camY + by + mouseNDC.y * 1.1 - camera.position.y) * 0.05;
    camera.position.z += (state.camZ - camera.position.z) * 0.05;
    look.x += (state.lookX - look.x) * 0.05;
    look.y += (state.lookY - look.y) * 0.05;
    camera.lookAt(look.x, look.y, 0);

    const coreScale = 1 + Math.sin(t * 0.8) * 0.03 * state.core;
    core.scale.setScalar(coreScale);
    glow.scale.setScalar(26 * (0.6 + state.core * 0.55));

    if (composer) composer.render();
    else renderer.render(scene, camera);
  });

  window.addEventListener("resize", () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
    if (composer) composer.setSize(window.innerWidth, window.innerHeight);
    ScrollTrigger.refresh();
  });
}

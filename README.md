# Veritas AI — Website

A cinematic, scroll-driven WebGL experience built from `ROLE.docx` (creative direction)
and `VERITAS AI.docx` (company content).

## Run it

Double-click **`OPEN WEBSITE.bat`** — it starts a tiny local server and opens
http://localhost:8137 in your browser. (Internet is required the first time,
for fonts and the Three.js/GSAP libraries loaded from CDN.)

Alternatively, from this folder:

```
python -m http.server 8137
# or
npx serve .
```

## Deploy it

The site is fully static — drop the folder onto any static host
(Vercel, Netlify, Cloudflare Pages, GitHub Pages). No build step.

## Structure

```
index.html      the journey — 9 scenes + finale (all content lives here)
css/style.css   interface layer: glass panels, typography, reveals, cursor
js/main.js      the universe: Three.js particles, neural pathways, AI core,
                GLSL morph shaders, GSAP ScrollTrigger camera, Lenis scroll
```

## The journey (scene map)

1. **The Unknown** — darkness, one sentence, particles appear
2. **Information Without Intelligence** — fragmented clusters, floating data labels
3. **The Awakening** — a pulse fires; neural pathways connect
4. **Veritas AI** — camera approaches the AI Core; mission & vision
5. **Financial Intelligence** — SpikeBulls (Spike Nova, Spike Algo) + Borsel Handler
6. **Enterprise Intelligence** — Neuro Pilot
7. **Software Intelligence** — Project Assurance
8. **Intelligence Infrastructure** — three ecosystems merge into rings
9. **Global Scale** — the network becomes a planet
10. **Finale** — the conviction statement and wordmark

## Tech notes

- Particles morph between five GPU layouts (scatter → clusters → core shell →
  tri-ring lattice → globe) in the vertex shader; scroll drives a single
  `state` object via GSAP ScrollTrigger.
- Neural pathway lines share the same morph attributes, so connections
  persist across every transformation.
- The cursor is a world-space energy field (raycast to the z=0 plane).
- Bloom post-processing on desktop; reduced particle counts on mobile;
  respects `prefers-reduced-motion`.
- Zero build step by design. If you later want the Next.js + React Three Fiber
  version from the brief, this maps cleanly: `main.js` becomes a `<Canvas>`
  scene, sections become components, and the same shaders drop into R3F.

# Kiln Pixel-Heat Hero — Vanilla Port Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the DevSprint hero's node-graph decoration with a full vanilla port of the 21dev "kiln" pixel-heat hero (thermal heat-field canvas, thermal-lens headline, folding Info.exe window, intensity StatusPill), in the existing DevSprint palette, without breaking the 66-test Playwright suite.

**Architecture:** Pure HTML/CSS/JS port — no new dependencies. One new stylesheet (`assets/css/kiln.css`, `@import`ed from `styles.css` so the build still emits a single hashed CSS file) holds all `.kln-*` styles and vars; one new module (`assets/js/hero-heat.js`) exports `initKilnHero(root)` which boots four module-scoped subsystems (heat field, thermal lens, Info window, StatusPill) and is called from `main.js`'s existing `boot()` in place of the deleted `initCanvas()`. The heat canvas takes over the existing `id="hero-canvas"`.

**Tech Stack:** Vanilla ES modules, Canvas 2D, CSS custom properties, Vite build, Playwright suite (66 tests), Google Fonts (`display=swap`).

**Spec:** `docs/superpowers/specs/2026-12-18-kiln-heat-hero-port-design.md` (approved 2026-12-18). Port reference (verbatim original): `docs/superpowers/refs/kiln-pixel-heat-hero.tsx` (3,113 lines — landmarks `const PixelHeatHero`, `const BLOCK_CSS`; read the relevant original function before porting it; "verbatim" commitments in the spec refer to this file).

## Global Constraints

- Palette: `--color-ink` ≈ #161616, `--color-paper` ≈ #faf8f5, `--color-brand` #ff6b2c. Heat ramp (indices 0–4): `['#4a2f24', '#8a4423', '#ff6b2c', '#ff9a5c', '#ffe3d0']`; thresholds `[0.3, 0.44, 0.6, 0.76, 0.9]`; sub-threshold cells = transparent (alpha 0).
- Marquee letters clamp heat to `[0.62, thresholds[3] - 0.01]` (0.62–0.75) → always render `#ff6b2c` (spec ramp table pins letters to brand orange; original's 0.84/0.89 would land band 3 = #ff9a5c — deviation is deliberate). Outline ring: `h - MARQUEE.outline`, capped `thresholds[2] - 0.02`.
- Engine config (pin exactly): `FIELD{cell:10, gap:1, fps:30, speed:1, blob:300, warmth:0.42, contrast:0.9, cloudCap:0.72, body:0.1, grain:0.05, flicker:1.2, reveal:1.4}`; `EDGE{gapAboveCopy:32, drip:160, dripPhone:100, dripWidth:4, dripSpeed:1}`; `FLAMES{count:2, size:160, strength:0.36, speed:1}`; `CURSOR{size:96, strength:0.45, ghost:0.24, cool:0.972, burstReach:340, burstTime:1.1, idleAfter:2.5}`; `MARQUEE{text:'DEVSPRINT', speed:8, gap:18, height:0.5, across:4, outline:0.16}`; `INTENSITY levels [{heat:-0.08, speed:0.6, touch:0.7}, {0,1,1}, {0.09,1.7,1.45}]`, `start:1`, `ease:0.6`.
- Test contracts (must all stay green — full statements in spec §Constraints): `#cdGrid` 4 cells + IDs `cdDays/cdHours/cdMins/cdSecs/cdStatus`; `.hero-meta-item` icon svg ≈18px computed color exactly `rgb(255, 107, 44)`; h1 contains `2027`; no `[style]` attr matching `/background|border-top|--delay/` (JS may write `element.style.width` and custom props like `--kln-lx`, never `background`/`borderTop`/`--delay`); no horizontal overflow at 320px; axe zero serious/critical; reduced-motion leaves nothing at opacity 0; canvas `#hero-canvas` DPR >1.9 at DSF2 (engine caps `min(devicePixelRatio, 2)`), rAF stops when hero off-screen; single stylesheet link `/assets/styles-[hash].css`; no inline `<head>` style; every `<img>` has width+height; first-load images <250 KB; no banned strings (`Reserved`, `(Soon)`, `[To be announced]`, `Integration Point`, `Backend Integration Point`); html-validate: no `aria-label` on plain divs; stylelint: kebab-case selectors, no camelCase ids in selectors (e.g. never `#cdSecs` in CSS — use `.cd-item:nth-child(4)`).
- Hero copy must render without JS (headline text lives in HTML; sr-only text also present).
- No `.keep-motion` class anywhere (base.css L28 `*:not(.keep-motion)` reduce rule must remain the only motion escape).
- lucide `ICONS` import in main.js is NOT modified (spec §Files touched); pill/window glyphs are inline SVG.
- Fonts link stays ONE `<link>` (replace, don't add): `https://fonts.googleapis.com/css2?family=Archivo:wdth,wght@75,800&family=Handjet:wght@600&family=Inter:wght@400;500;600;700&family=Instrument+Serif:ital@1&family=JetBrains+Mono:wght@400;500;700&family=Space+Grotesk:wght@400;500;600;700&display=swap` (existing preconnects at index.html L62-63 stay).
- git: repo exists, branch `frontend-hardening`, commit after each task.

## Review Focus

1. **Inline-style regex (layout.spec `no [style]` matching /background|border-top|--delay/)** — lens and fold JS write only `--kln-*` custom props and `element.style.width`. Expect: suite green; if any write slips in, layout.spec fails at Task 4/5 verification. *(Owner: Tasks 4, 5; pinned by existing layout.spec.)*
2. **320px overflow from the kiln row** (Info window + StatusPill side by side) — pill is `display:none` <640px, window folds to mark+eye only <400px. Expect: layout.spec green at 320px + manual DevTools check. *(Owner: Tasks 2, 5; pinned by layout.spec + manual step in Task 6.)*
3. **Canvas contracts on the NEW engine** — DPR ratio >1.9 at DSF2, rAF frame counter stops after scrolling past hero, `.reveal` opacity≠0 under reduced motion. Expect: canvas.spec green after `initCanvas` deletion. *(Owner: Task 3; pinned by canvas.spec.)*
4. **Contrast of muted text on chrome (paper-2) pills** — axe wcag2a/aa must stay zero serious/critical. Expect: a11y.spec green; if `--color-muted` on `--color-paper-2` <4.5:1, darken the pill label to `--color-ink-2`. *(Owner: Tasks 2, 5; pinned by a11y.spec.)*
5. **Countdown / icon / smoke contracts during hero restructure** — moving the countdown box and rewriting h1 must keep IDs, icon color `rgb(255, 107, 44)`, and `2027` in h1 text. Expect: countdown.spec, icons.spec, smoke.spec green right after Task 2. *(Owner: Task 2; pinned by those three specs.)*
6. **Single stylesheet after `@import`** — assets.spec requires exactly one `/assets/styles-[hash].css` link and no inline head style. Expect: assets.spec green at Task 1. *(Owner: Task 1; pinned by assets.spec.)*

---

### Task 1: Fonts link + kiln.css foundation

**Files:**
- Modify: `index.html:61-64` (fonts `<link>`)
- Create: `assets/css/kiln.css`
- Modify: `assets/css/styles.css:1` (add `@import './kiln.css';` as first statement, after any `@charset`/before all rules — CSS `@import` must precede other rules)

**Interfaces:**
- Produces: `.kln-root` variable block in `kiln.css` (all `--color-kln-*`, `--font-kln-*`, `--kln-*` sizing vars) that later tasks style against; `.sr-only` utility (site has none today); fallback `@font-face`s for Archivo/Handjet. `styles.css` gains the `@import`; build must still emit ONE hashed stylesheet.

- [ ] **Step 1: Replace the fonts link in `index.html`** with the exact Global Constraints URL (families alphabetical: Archivo, Handjet, Inter, Instrument+Serif, JetBrains+Mono, Space+Grotesk), keep preconnects, update the HTML comment above it.

- [ ] **Step 2: Create `assets/css/kiln.css`** containing (values from spec §Palette + pinned builder calls):
  - `.kln-root` vars: `--color-kln-page: var(--color-paper)`; `--color-kln-grid: color-mix(in oklab, var(--color-ink) 88%, var(--color-paper))` (faint light-on-dark panel grid — builder call, spec leaves color-mix exacts open); `--color-kln-chrome: var(--color-paper-2)`; `--color-kln-chrome-hi: color-mix(in oklab, var(--color-paper-2) 88%, var(--color-ink))`; `--color-kln-card: var(--color-paper)`; `--color-kln-ink: var(--color-ink)`; `--color-kln-body: var(--color-ink-2)`; `--color-kln-muted: var(--color-muted)`; `--color-kln-line: var(--color-rule)`; `--color-kln-line-box: var(--color-rule)`; heat ramp `--kln-heat-0…4` = the five ramp hexes; `--font-kln-display: 'Archivo', 'Kln Archivo Fallback', var(--font-display)`; `--font-kln-sans: var(--font-body)`; `--font-kln-mono: var(--font-mono)`; `--font-kln-serif: 'Instrument Serif', ui-serif, Georgia, serif`; `--font-kln-pixel: 'Handjet', 'Kln Handjet Fallback', var(--font-kln-mono)`.
  - Fallback `@font-face`s ported from `BLOCK_CSS` in the ref file: `Kln Archivo Fallback` (size-adjust 81.3%) and `Kln Handjet Fallback` (size-adjust 56.4%) only.
  - `.sr-only` utility (standard visually-hidden pattern).
  - `@keyframes kln-crawl` and `.kln-crawl` animation (translateX(-50%)) — crawl content comes in Task 5.

- [ ] **Step 3: Add `@import './kiln.css';` as the first line of `styles.css`.**

- [ ] **Step 4: Verify**

Run: `npm run lint`
Expected: PASS (build emits single `dist/assets/styles-[hash].css`; html-validate clean).

- [ ] **Step 5: Commit** — `git add index.html assets/css/kiln.css assets/css/styles.css && git commit -m "feat(hero): add kiln foundation — fonts + kiln.css tokens"`

---

### Task 2: Hero HTML restructure + layout CSS + styles.css trim

**Files:**
- Modify: `index.html:116-181` (hero section)
- Modify: `assets/css/kiln.css` (panel, kiln row, window shell, headline, layout grid)
- Modify: `assets/css/styles.css:331-579` + media queries `1467/1518/1524` (trim superseded hero rules)

**Interfaces:**
- Consumes: Task 1 vars + `.sr-only`.
- Produces: final hero DOM — `.hero > .container.kln-root > (.hero-ticker, .kln-row > .kln-slot#kln-info-slot + .kln-status, .kln-panel > canvas#hero-canvas.kln-field + .kln-copy)`; `.kln-copy` = `display:grid; grid-template-columns: minmax(0,1fr) auto; align-items:end; column-gap:2rem` with left stack (`h1.hero-title.kln-title` + `.hero-main`) and `aside.countdown-box` right (stacks to 1 col ≤56rem). h1 markup: `<span class="sr-only">DevSprint 2027</span>` + two `aria-hidden` `data-line` spans, each = `.kln-ink` copy + `.kln-heat` copy of the same text; line 1 `DEVSPRINT`, line 2 `2027`. Static (non-JS) fold/pill appearance is CSS-only; interactions come in Task 5.

- [ ] **Step 1: Rewrite hero markup in `index.html`** per the Produces block, preserving verbatim: ticker block (L119-125), `hero-main` inner (motto/desc/ctas/meta L130-152), entire `countdown-box` (L155-179 with all IDs + `cd-spec`). Add static Info window shell (button `kln-window-bar` with `aria-expanded`/`aria-controls="kln-info-body"` — **button, never div**, html-validate) containing pixel-mark inline SVG (5×5 `k` path from ref `KilnPixelMark`), `Info.exe` label span, eye inline SVG; card `<div id="kln-info-body" class="kln-window-card">` with the real statement: **DevSprint 2027** is a 36-hour offline hackathon hosted by the Department of ICT, Marwadi University. Teams of 1 to 4 build working prototypes under real-world constraints. Add `.kln-status` pill shell (three key buttons: intensity− / play / intensity+; crawl `<p>` with `sr-only` line + `aria-hidden` doubled `.kln-crawl` spans: `36-HOUR OFFLINE SPRINT · ₹1,50,000 PRIZE POOL`). Inline SVG glyphs: eye `M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z` + circle r3; eye-off the standard lucide 4-path set; minus `M5 12h14`; plus `M5 12h14M12 5v14`; play `polygon 6 3 20 12 6 21`; pause two rects (x14/x6, w4, h16, rx1). No `style` attributes anywhere. Keep `canvas#hero-canvas` (move inside `.kln-panel`, add class `kln-field`).

- [ ] **Step 2: Add layout/chrome CSS to `kiln.css`** (static states only): `.kln-root` block vars (`--kln-frame-x` via existing `.container` gutters — do NOT duplicate `.container`; `--kln-ease: cubic-bezier(0.22,1,0.36,1)`, `--kln-title-em: 7.3`); `.kln-row` flex space-between gap, margin-block; `.kln-panel` — `position:relative; isolation:isolate; overflow:hidden; border:1px solid var(--color-rule); border-radius:18px; background:var(--color-ink); min-height:clamp(420px, calc(100dvh - 13rem), 860px); padding:clamp(24px,4.5dvh,44px) var(--space-xl)` (builder-tuned); `.kln-panel::before` dot grid (radial-gradient dots at `--kln-grid` every 32px, `z-index:-1`); `.kln-field` absolute inset-0 w/h 100% pointer-events-none; `.kln-copy` grid per Produces (≤56rem → single col, row-gap 2rem, countdown last); `.kln-title` — `font-family:var(--font-kln-display); font-stretch:75%; font-weight:800; text-transform:uppercase; line-height:0.9; color:var(--color-paper); font-size:clamp(2.5rem, min((100vw - 4rem)/var(--kln-title-em), 17dvh), 11rem); letter-spacing:-0.01em`; `.kln-title-line{display:block; height:0.9em; white-space:nowrap}` + `:has(.kln-px-word){height:0.968em}`; `.kln-px-word` Handjet 600 (font-variation `ELSH 2, ELGR 1`); `.kln-ink` block; `.kln-heat` absolute inset-0 `visibility:hidden` (lens CSS in Task 4); window shell CSS (`.kln-window` chrome bg, radius 19px folded/20px open, `overflow:hidden`, `transition:width .5s var(--kln-ease), border-radius .5s`; `.kln-window-bar` 30px row flex; `.kln-window-card` paper bg radius 16px margin-top 4px; `<400px` `.kln-window-bar:has(.kln-mark) .kln-window-label{display:none}`); pill CSS (`.kln-status` chrome pill h38px, `hidden` via `display:none` at `max-width:639px`, `.kln-round-key` 28px ink circle, `.kln-readout` 124px overflow hidden + mask fade, `.kln-crawl` inline-flex gap 2.5em + animation). Focus: `.kln-root :focus-visible{outline:2px solid var(--color-brand); outline-offset:2px}`.

- [ ] **Step 3: Trim superseded hero rules in `styles.css`** — delete/replace: `.hero` background dot-grid + accent border-bottom (keep `background: var(--color-ink)` + `color: var(--color-paper)`), `.hero-inner` (replaced by `.kln-root` container), `.hero-title` sizing/color (overridden by `.kln-title` — remove its `clamp(…25cqi…)` rule), `.countdown-box` paper→dark treatment if it reverts (keep box on ink: it sits ON the dark panel — keep current dark treatment), `.hero-ticker` stays. Keep untouched: `.hero-meta*`, `.hero .btn-*` inversions, all `.countdown-*`/`.cd-*` rules (they style the dark box), `.hero-motto/desc/ctas/ctas`. Fix media queries that referenced deleted selectors. Verify no orphan rules by spot-reading.

- [ ] **Step 4: Verify**

Run: `npm test`
Expected: 66/66 PASS (countdown/icons/smoke/layout/no-js/a11y all exercise this markup). Then `npm run lint` PASS.

- [ ] **Step 5: Screenshot check** — throwaway Playwright script in `%TEMP%` (not committed): goto `http://localhost:4321` (after `npm run preview`), capture hero desktop 1440×900 + mobile 390×844. Expect: rounded dark panel, ticker on ink above it, chrome Info window + pill row, headline bottom-left, countdown bottom-right, no canvas yet (empty panel OK).

- [ ] **Step 6: Commit** — `git commit -am "feat(hero): restructure hero into kiln panel layout"`

---

### Task 3: Heat-field engine + main.js swap

**Files:**
- Create: `assets/js/hero-heat.js`
- Modify: `assets/js/main.js` (import + `boot()` L525-534; delete `initCanvas` definition + its `drawHeroBg` helpers)

**Interfaces:**
- Consumes: DOM from Task 2 (`.hero` root, `#hero-canvas`, `.kln-copy`, `h1[data-line]` present but unused here).
- Produces: `export function initKilnHero(root: HTMLElement): void` — boots all subsystems; Tasks 4-5 add `initThermalLens(root)`, `initInfoWindow(root)`, `initStatusPill(root)` calls INSIDE this function (module-scoped, no cross-file interface beyond the export). Module-level `const live = { playing, intensity, text }` + `let controls = { sync, draw, spell }` shared between field and pill.

- [ ] **Step 1: Create `assets/js/hero-heat.js`** with pinned config constants (Global Constraints) and `initKilnHero(root)` skeleton that currently only calls `initHeatField(root)`.

- [ ] **Step 2: Port `initHeatField`** — read `HeatField`'s `useEffect` body in the ref file and port 1:1 to vanilla: `measure()` (DPR `min(devicePixelRatio,2)`, `--kln-grid-x`, offscreen cols×rows ImageData/Uint32, `floorPx = copyTop − EDGE.gapAboveCopy` from `.kln-copy` offsetTop + `h1` offsetTop, drip clamp `min(width<640?100:160, floorPx*0.4)`, band rows/`bandTop` from `MARQUEE.height`/`across`), `spell()` (stencil canvas, font `600 ${size}px "Space Grotesk"`, ring dilation, mask Uint8Array), `render()` (heatClouds 3-octave value noise + domain warp + auto-exposure centre, flames, body, grain speckle with `hash2` beat, marquee stencil clamp `[0.62, thresholds[3]-0.01]` for `mark===2` / `h-0.16` cap `thresholds[2]-0.02` for `mark===1`, drip-zone `noise2` ooze + fray → `pixels[i]=0`, band lookup → `palette[band]`, alpha 0 below `thresholds[0]`), seam clear (`clearRect` gap lines), `step(dt)` (intensity easing `1-exp(-dt/(ease/3))`, `crawlPos` only when `live.playing`, `heat[i] *= cool^(dt*60)`, ghost brush when idle, burst waves), `frame()` with `1/FIELD.fps` pending cap, `sync()` = `onScreen && !document.hidden && (!reduce || live.playing) ? start() : stop()` (builder check #3), IntersectionObserver on canvas + `visibilitychange`, `pointermove/pointerdown` handlers (skip `closest('a, button')`), `ResizeObserver`, `document.fonts.ready` re-measure. Canvas gets `id="hero-canvas"` from HTML (do not re-create it). Reduced motion: `revealTime = reduce ? FIELD.reveal : 0` (still frame initially).

- [ ] **Step 3: Wire `main.js`** — `import { initKilnHero } from './hero-heat.js';` at top; in `boot()` replace `initCanvas();` with `initKilnHero(document.querySelector('.hero'));` (keep position after `initFaq()`); delete `initCanvas` + `drawHeroBg` definitions entirely.

- [ ] **Step 4: Verify**

Run: `npm test`
Expected: 66/66 — **canvas.spec is the gate** (DPR >1.9, rAF stops off-viewport, reduce leaves nothing at opacity 0).

- [ ] **Step 5: Screenshot** — desktop hero with engine running: thermal clouds visible, `DEVSPRINT` marquee crawling in brand orange, drips stopping ~32px above the headline/copy (floor mechanism — no scrim), cursor trail works.

- [ ] **Step 6: Commit** — `git commit -am "feat(hero): port kiln heat-field engine, remove node-graph canvas"`

---

### Task 4: Thermal-lens headline

**Files:**
- Modify: `assets/js/hero-heat.js` (add `initThermalLens(root)`, call from `initKilnHero`)
- Modify: `assets/css/kiln.css` (`.kln-heat`, `.kln-hc*`, scanlines, `[data-lens]` states)

**Interfaces:**
- Consumes: `h1.kln-title` with two `data-line` spans (Task 2), `.kln-heat` skeleton CSS (Task 2).
- Produces: lens writes ONLY `--kln-lx`, `--kln-ly`, `--kln-lr` (on h1) and `--kln-ly` (per line) via `style.setProperty`, plus `title.dataset.lens = 'open' | delete` — never `style.background`/`borderTop`/`--delay`.

- [ ] **Step 1: Port `ThermalHeadline` effect verbatim** into `initThermalLens`: `measure()` (rect, fontSize, lineTops) throttled by `performance.now() - measuredAt > 400`, `isNear()` margin `fontSize * 0.05`, rAF glide (`lens.x/y` lerp 0.18, `r` lerp 0.12; jump when `r<1`), `wake()` on pointermove, close on `pointerup/pointercancel/pointerout` (same guards as original), IntersectionObserver + `resize` + `scroll` + `document.fonts.ready` listeners, full cleanup in the effect's return; early-return when `prefers-reduced-motion: reduce`.

- [ ] **Step 2: Add lens CSS in `kiln.css`** ported from `BLOCK_CSS`: `.kln-heat` hidden until `[data-lens='open']`; ink copy `mask-image: radial-gradient(circle var(--kln-lr) at var(--kln-lx) var(--kln-ly), transparent 97%, #000 98.5%)`; heat copy = same radial mask + `background-image: radial-gradient(circle …, var(--kln-heat-4) 0%, … var(--kln-heat-0) 97%, transparent 98.5%)` with `background-clip:text; color:transparent` + scanline mask `repeating-linear-gradient(to bottom, #000 0 2px, rgb(0 0 0/.6) 2px 3px)`; `.kln-hc` inline-grid cells sized by invisible `.kln-hc-size` glyph, `.kln-hc-face` = `var(--font-kln-serif)` italic 1.12em; default `--kln-lx:-9999px` on `.kln-title`.

- [ ] **Step 3: Verify**

Run: `npm run lint && npm test`
Expected: PASS / 66/66 — **layout.spec inline-style regex is the gate** (lens writes only custom props).

- [ ] **Step 4: Screenshot with hover** — script moves mouse over headline mid-frame, captures: round lens open, serif-italic heat-ramp letters + scanlines inside, plain paper Archivo/Handjet outside; also a reduced-motion run (no lens).

- [ ] **Step 5: Commit** — `git commit -am "feat(hero): thermal-lens headline"`

---

### Task 5: Info.exe window + StatusPill interactions

**Files:**
- Modify: `assets/js/hero-heat.js` (add `initInfoWindow(root)`, `initStatusPill(root)`, call from `initKilnHero`; expose `setPlaying/setIntensity` to pill via module `live` + `controls`)
- Modify: `assets/css/kiln.css` (only if interaction states need tweaks)

**Interfaces:**
- Consumes: static shells from Task 2; `controls.sync/draw/spell` + `live` from Task 3.
- Produces: window fold — JS measures label width + `BAR_EXTRA=60`, sets `element.style.width` (`${open ? INFO.width : folded}px`, `INFO.width=420`, clamp to `min(420, innerWidth-24)`; ResizeObserver + `document.fonts.ready` re-measure; card width `width-8` via `style.width` — regex-safe); `aria-expanded` toggles; Escape/outside-click closes. Pill — `−`/`+` step `live.intensity` 0..2 (disable at ends) then `controls.draw()`; play key toggles `live.playing` + `controls.sync()` (this is the reduced-motion override, builder check #3); both play/pause SVGs in DOM, toggle `hidden` attr.

- [ ] **Step 1: Implement `initInfoWindow`** per Produces (port `NavWindow` measure/fold logic; `infoOpen` initial = `wide && !scrolled`? NO — windows live below sticky nav here (spec §Layout), so initial state = open on ≥900px, folded otherwise; user toggle thereafter; scroll-past is irrelevant since it scrolls away naturally).

- [ ] **Step 2: Implement `initStatusPill`** per Produces; crawl line is CSS-only (Task 1 keyframes) — no JS in crawl; keys update `live` and call `controls`.

- [ ] **Step 3: Verify**

Run: `npm test && npm run lint`
Expected: 66/66 + lint PASS. Then manual 320px check (browser devtools): no horizontal scroll; pill absent; Info window folded to mark+eye.

- [ ] **Step 4: Screenshots** — desktop: Info window open (statement card) + folded states, pill keys (− disabled at level 0 visual), crawl running; mobile 390: window folded/open full-width, no pill.

- [ ] **Step 5: Commit** — `git commit -am "feat(hero): info window fold + status pill controls"`

---

### Task 6: Full QA pass + fixes

**Files:**
- Possibly: any task's files (fix regressions found)

**Interfaces:**
- Consumes: Tasks 1-5 complete.
- Produces: green `npm run lint`, 66/66 `npm test`, screenshot matrix reviewed, manual checks recorded; no leftover temp files in repo.

- [ ] **Step 1: `npm run lint`** — Expected: PASS (fix anything stylelint/html-validate flags, e.g. selector patterns).

- [ ] **Step 2: `npm test`** — Expected: 66/66 desktop + mobile.

- [ ] **Step 3: Screenshot matrix** (throwaway script, temp dir): desktop 1440 + mobile 390 × {hero at rest, lens hover, Info open, countdown close-up, full-page scroll}. Review each as an image; fix visual regressions and re-run Steps 1-2 after any fix.

- [ ] **Step 4: Manual checks** — (a) reduced-motion emulation: canvas holds still frame, crawl frozen, nothing at opacity 0, page fully usable; (b) 320px width: zero horizontal overflow; (c) scroll to #prizes and back: canvas rAF paused then resumed (visually: clouds resume); (d) play key under reduced motion: field starts animating.

- [ ] **Step 5: Commit** — `git commit -am "chore(hero): kiln port QA fixes"` (only if fixes were needed; otherwise no-op).

---

## Self-review notes (recorded at write time)

- **Spec coverage:** heat field → T3; lens → T4; Info.exe → T5; StatusPill → T5; fonts → T1; palette/ramp → Global Constraints (T3); layout sketch → T2; dropped components → simply never built (non-goals); verification § → T6; risks (font payload, inline-style, 320px, contrast, headline fit) → each has a Review Focus line + owning task.
- **Type/interface consistency:** only cross-file contract is `initKilnHero(root)` + `live`/`controls` module state; `#hero-canvas`, `#cdGrid` IDs, `data-line` attrs used consistently across T2-T5.
- **Proportion:** engine port deliberately references the ref file instead of transcribing ~500 lines; config constants and pinned deviate-from-original values (marquee heat band) are spelled out because an implementer cannot derive them.

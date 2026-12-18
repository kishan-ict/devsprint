# Kiln Pixel-Heat Hero — Vanilla Port Design

Date: 2026-12-18 · Status: **approved** by user (2026-12-18) — builder check resolved; proceeding to implementation plan

## Intent

The user wants the "kiln" pixel-heat hero (originally `kiln-pixel-heat-hero.tsx`, a React/Tailwind component from 21dev) applied to the DevSprint Hackathon 2027 landing site, **keeping the DevSprint palette** (ink `#161616`, paper `#faf8f5`, brand orange `#ff6b2c`). The site is vanilla HTML/CSS/JS + Vite with a Playwright suite (66 tests) — no React, shadcn, Tailwind, or TypeScript. The user chose the **vanilla port** approach when offered: (1) port to this site in vanilla, (2) scaffold a separate React+shadcn+Tailwind app, (3) convert the whole site to React.

## Goals

- Replace the current dark "command-center" hero visual with a kiln-style hero:
  - **Heat-field canvas**: drifting thermal clouds of square pixels, cursor heat trails, click bursts, wandering ghost brush, ragged dripping bottom edge, and a giant marquee word (`DEVSPRINT`) crawling sideways through the field in the hot band.
  - **Thermal-lens headline**: the h1 rests as plain condensed caps; while hovering, a round lens follows the pointer and inside it letters become Instrument Serif italic filled with the heat ramp, striped with scanlines (stacked ink/heat copies masked by one radial gradient — no reflow).
  - **Kiln chrome**: a folding `Info.exe` window (title bar toggles a card with event facts) and a status pill (`−` / `▶❚❚` / `+` intensity + play keys, plus a dot-matrix crawl line).
- Everything rendered in the DevSprint palette; heat ramp rebuilt inside ink↔orange↔paper.
- Existing hero content survives: status ticker, T-Minus countdown (`#cdGrid`), hero meta (dates/location with orange lucide icons), primary/secondary CTAs, h1 containing `2027`.
- `npm run lint` and `npm test` (66/66) stay green; desktop + mobile visual QA passes.

## Non-goals / anti-goals

- No React, shadcn, Tailwind, or TypeScript setup (explicitly rejected by the user).
- No kiln **bottom bar** (client voices / page tabs / socials) — the site already has a sticky nav and footer.
- No **client-voices** pill: its testimonials are fictional placeholders and don't belong on a real event site. The pixel-avatar code (`FACES`, `KilnPixelAvatar`) is dropped with it.
- No **services accordion** — the site already has a real `#domains` / `#tracks` section below.
- No **Work window** (nav already links Timeline/Prizes) and no `Contact us` nav pill (nav has Register CTA).
- Not a standalone demo page: this **replaces the current hero** on `index.html` (my call, stated for correction).
- No `SLOTS` fiction ("2 slots left") in the crawl line — crawl shows real event facts.

## Constraints (must-not-break contracts)

From the existing test suite:

- `#cdGrid` keeps its four cells; JS clears it to a "concluded" state after the event; ticking pauses/resumes on `visibilitychange`. The countdown box moves but keeps IDs (`cdDays`…`cdSecs`, `cdStatus`).
- `.hero-meta-item` icon renders as `<svg>` ≈18px wide with computed color exactly `rgb(255, 107, 44)`; no third-party script origins (web fonts OK).
- h1 text contains `2027` (smoke test).
- No `[style]` attributes in the DOM matching `/background|border-top|--delay/` → no inline style props in HTML; JS may set custom properties (`--kln-lx` etc.) but never `background`/`border-top`.
- No horizontal overflow at 320px viewport.
- axe (wcag 2.0/2.1 A+AA): zero serious/critical — orange text only on ink, muted-on-paper contrast maintained.
- Reduced motion: nothing left at `opacity 0`; canvas holds a still frame until the user presses play; CSS animations are already killed globally by `base.css`.
- Canvas: DPR > 1.9 at DSF2 (cap at 2), rAF stops when hero scrolls out of view (IntersectionObserver), restarts on return. **The heat canvas takes over `id="hero-canvas"`**, so these contracts are asserted against the new engine (its DPR cap and IntersectionObserver + `visibilitychange` pausing satisfy them — see builder check #2).
- First-load image payload < 250 KB (canvas adds none), every `<img>` keeps width/height, single hashed stylesheet link.
- html-validate: no `aria-label` on plain `div`s, valid nesting; stylelint: kebab-case selectors, no camelCase ids in selectors.
- Banned strings unchanged (`Reserved`, `(Soon)`, `[To be announced]`, etc.).
- no-js tests target `#about`/`#domains`/`#tracks`/`#timeline`/`#prizes`/`#faq` (not the hero), but hero copy must not depend on JS to become visible: headline renders as text in HTML; lens/heat copy is an enhancement.

## Approaches considered

1. **Vanilla port (chosen).** Rebuild the kiln hero in plain HTML/CSS/JS inside the existing site. Keeps the tested stack, zero new dependencies, palette swaps cleanly. Cost: `motion/react` → CSS transitions/WAAPI, `cn()` → template strings, hooks → small vanilla modules.
2. **Separate React + TS + Tailwind + shadcn app** hosting the component as-is. Truest to the original code and gives a reusable `/components/ui`, but it's a second project the hackathon page doesn't use — the design would never appear on the site.
3. **Convert the site to React.** Rewrites a green, fully tested codebase for one section — heavy cost, no benefit.

## Design decisions (the how)

### Component mapping

| Kiln element | DevSprint port |
|---|---|
| `HeatField` canvas engine | Port ~1:1 to `assets/js/hero-heat.js` (module imported by `main.js`). Word = `DEVSPRINT`. Noise, drips, flames, cursor, bursts, ghost, reveal, FPS cap, DPR cap, visibility/Intersection pausing all preserved. |
| `ThermalHeadline` | h1 with two `data-line` spans + `sr-only` full text: line 1 `DEVSPRINT` (Archivo condensed 800 caps), line 2 `2027` set in **Handjet** (pixel face — keeps the kiln's pixel signature; my call). Lens logic ported verbatim (rAF, measure throttling, `data-lens` toggle). |
| `Info.exe` window | Kept. Statement: "**DevSprint 2027** is a 36-hour offline hackathon hosted by the Department of ICT, Marwadi University. Teams of 1 to 4 build working prototypes under real-world constraints." Folding width, eye/eye-closed toggle, measured folded width — ported. |
| `StatusPill` | Kept: `−` / play-pause / `+` keys drive intensity + marquee pause (the site's existing reduced-motion default = paused). Crawl line: `36-HOUR OFFLINE SPRINT · ₹1,50,000 PRIZE POOL` (no month/slots logic). Hidden < 640px as in the original. |
| `NavPill`, `WorkWindow`, `BottomBar`, `ClientVoices`, `ServicesCard`, `KilnPixelAvatar`, `FACES` | Dropped (see non-goals). |
| `LateFonts` + `preconnect` | Simplified: one Google Fonts `<link>` with `display=swap` plus existing preconnects; no JS font injection. |
| `DIAL_VARS` inline style | Static CSS custom properties on `.kln-root` in the stylesheet (inline-style test). |

### Palette mapping (kiln → DevSprint)

| Kiln token | DevSprint value |
|---|---|
| page `#ffffff` | `var(--color-paper)` |
| grid `#f1f1f1` | hairline grid: `color-mix(in oklab, var(--color-ink) 6%, var(--color-paper))` |
| chrome `#f1f1f1` / chrome-hi `#e6e6e6` | `var(--color-paper-2)` / one step darker mix |
| card `#ffffff` | `var(--color-paper)` |
| ink `#141414` | `var(--color-ink)` |
| body `#5e5e5e` / muted `#767676` | `var(--color-ink-2)` / `var(--color-muted)` (verify 4.5:1 on paper) |
| line `#e8e8e8` / line-box `#dcdcdc` | `var(--color-rule)` / rule at full strength |
| focus outline `heat-1` | `var(--color-brand)` |

**Heat ramp** (cool → hot, thresholds unchanged `[0.3, 0.44, 0.6, 0.76, 0.9]`), all within the ink↔orange↔paper family, designed to sit on the dark ink panel where sub-threshold cells stay transparent (the panel's dot grid shows through):

1. `#4a2f24` — dark warmed ink (coolest visible band)
2. `#8a4423` — burnt orange
3. `#ff6b2c` — brand orange (marquee letters cap just below band 5, as original)
4. `#ff9a5c` — light orange
5. `#ffe3d0` — paper-hot (hottest cores / pointer centre)

**The old node-graph canvas decoration (`initCanvas()` in `main.js`) is removed** and replaced by the heat field, which keeps `id="hero-canvas"` (builder check #2). All other `#ff6b2c` accents across the site stay as-is.

### Layout (text sketch)

```
┌ ticker: [● REGISTRATIONS OPEN] · 36-HOUR OFFLINE SPRINT · ₹1,50,000 PRIZE POOL ┐   ← kept
├ sticky site nav (unchanged) ───────────────────────────────────────────────────┤
│ [◨ Info.exe ................]              [− ▶ +] [crawl: 36-HOUR · ₹1,50,000]│   ← kiln row
│ ┌ panel: rounded 18px, hairline box, heat canvas behind ─────────────────────┐ │
│ │  ▒▒ canvas: clouds + crawling DEVSPRINT + drips at the lower edge ▒▒       │ │
│ │                                                                             │ │
│ │  DEVSPRINT          ← h1, thermal lens on hover      ┌ T-Minus clock ┐      │ │
│ │  2027               ← Handjet pixel                  │ (existing     │      │ │
│ │  INNOVATE. BUILD. IMPACT. + description               │  #cdGrid box) │      │ │
│ │  [REGISTER NOW →] [EXPLORE EVENT]                     └───────────────┘      │ │
│ │  [📅 19 and 20 February 2027] [📍 Marwadi University Campus]                 │ │
│ └─────────────────────────────────────────────────────────────────────────────┘ │
└──────────────────────────────────────────────────────────────────────────────────┘
```

- The panel replaces the old `.hero` background treatment; `.hero` stays the dark ink section wrapper (ticker + kiln row + panel).
- Windows sit **below** the sticky nav and scroll away (simplification vs. kiln's sticky header — the site nav owns stickiness).
- Desktop: headline bottom-left, countdown bottom-right (grid `1fr auto`, align-end). ≤56rem: stacks to one column (existing rule pattern), status pill hides < 640px, Info window folds to title bar < 400px (label hidden, mark + eye only) to protect the 320px no-overflow test.
- Panel min-height `calc(100dvh - nav - ticker - kiln-row)` capped like the original's clamp padding so phones don't get a 2000px hero.

### Fonts

- **Critical (main `<link>`):** Archivo `wdth 75, wght 800` (kln display), Handjet `wght 600` (pixel `2027`), plus the already-loaded Inter / JetBrains Mono / Space Grotesk.
- **Late:** Instrument Serif italic (only inside the lens) — added to the same link with `display=swap` (dropping the LateFonts split is a deliberate simplification; `swap` keeps it non-blocking).
- Scoped in `kiln.css` as component variables on `.kln-root` (self-contained block, mirroring the original's `BLOCK_CSS`), so global `h2/h3` keep Space Grotesk.

### Files touched

| File | Change |
|---|---|
| `index.html` | Restructure hero: keep ticker/`#cdGrid` box/hero-meta/CTAs; new kiln row (Info window, status pill); h1 → two `data-line` spans + sr-only text; fonts link + 3 families. |
| `assets/css/kiln.css` | **New.** All `.kln-*` styles + kiln CSS vars (ported `BLOCK_CSS`, palette-mapped), `@import`ed from `styles.css` so the build still emits one hashed stylesheet. |
| `assets/css/styles.css` | Trim hero rules superseded by kiln (old dot-grid bg, hero-title sizing, ticker styling tweaks); keep `.hero` wrapper, meta, buttons, countdown-box (may get minor kiln-chrome alignment). |
| `assets/js/hero-heat.js` | **New.** `HeatField` engine + thermal lens + window/pill interactions, exported as `initKilnHero(root)`; pure DOM/canvas, no deps. |
| `assets/js/main.js` | Import and boot `initKilnHero` with the existing init order; lucide `ICONS` untouched (Calendar/MapPin stay). |
| `assets/css/tokens.css` | No change (kiln vars stay component-scoped) unless a shared token is missing. |

### Verification

1. `npm run lint` (eslint + stylelint + build + html-validate on dist).
2. `npm test` → 66/66 desktop + mobile.
3. Playwright screenshot pass (desktop 1440 / mobile 390): hero with canvas running, lens hover state, Info window open/closed, countdown intact, full-page scroll for regressions.
4. Manual checks: reduced-motion (still frame, no crawl), 320px width, rAF pause when scrolled away.

## Risks

- **Font payload**: three new families; all `display=swap`, no JS origin → tests unaffected, but first paint uses fallbacks (kln ships `size-adjust` fallback `@font-face`s — port the Archivo/Handjet ones, skip the rest if metrics shift proves minor).
- **Inline-style regex**: lens/crawl JS writes only custom properties; verify no `style.background`/`borderTop` writes anywhere.
- **320px overflow**: the kiln row (window + pill) is the danger zone — port the `crowded`/fold logic, keep the pill `hidden` on small screens.
- **Contrast**: `--color-muted` on `--color-paper-2` chrome must stay ≥ 4.5:1 for axe; adjust if needed.
- **Headline fit**: Archivo condensed at `clamp()` — tune the `--kln-title-em` constant for `DEVSPRINT` / `2027` widths; `overflow: hidden` on the panel guards the rest.

## Builder check (resolved 2026-12-18)

A fresh-context reviewer read the spec plus `index.html`, `main.js`, the CSS and the Playwright suite, and raised five questions. All five are resolved; none required the user (piles: answered-already ×2, minor/builder-call ×3):

1. **Where is the original component? (blocker)** — The source existed only in the conversation; it is now persisted verbatim at **`docs/superpowers/refs/kiln-pixel-heat-hero.tsx`** (3,113 lines; eslint ignores `*.tsx`, build ignores `docs/`). Every "port ~1:1 / verbatim" commitment in this doc refers to that file. Sub-question on legibility: **no heat scrim is needed** — the port keeps kiln's floor mechanism (`floorPx = copyTop − EDGE.gapAboveCopy`), so drips stop 32px above the headline/countdown and body copy sits on clean panel, never under hot cores. *My call.*
2. **Node-graph canvas vs heat field** — The heat field **replaces** the node graph: `initCanvas()` is deleted, and the heat canvas **inherits `id="hero-canvas"`** so `canvas.spec.js` keeps asserting DPR > 1.9 (engine caps at 2), rAF stops when the hero leaves the viewport (IntersectionObserver + `visibilitychange` → `sync()`), and reduced-motion leaves nothing at opacity 0. One animation engine, no test changes. *My call.*
3. **Reduced motion + play key** — The play key overrides reduced motion **for the canvas only**, exactly as the original (`sync(): onScreen && !hidden && (!reduce || playing)`). The pill's crawl line stays a plain CSS animation killed by the existing `base.css` `prefers-reduced-motion` rule — **no `.keep-motion` opt-out is introduced**, so the site-wide accessibility contract is untouched. Under reduce: still canvas frame + no crawl until the user presses play (consistent with this doc's verification line "still frame, no crawl"). *My call.*
4. **What were the prior reviewer's questions?** — None existed; this builder check *was* the review round.
5. **Is "66/66" literal?** — It means "the existing suite stays green." Acceptance = lint + the current 66 tests + screenshots + the manual checks listed under Verification. **No new tests are required** (adding interaction specs for window/pill/lens would change the count and is out of scope). *My call.*

## What's left to the builder

Exact `color-mix` values for grid/chrome, headline `em` constants and clamp tuning, mobile drip/height clamps, faithful port of the noise/render loop from `docs/superpowers/refs/kiln-pixel-heat-hero.tsx`, and the fallback `@font-face` metric tuning. All builder-check questions are resolved above; no open product questions remain.

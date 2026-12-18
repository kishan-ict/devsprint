# DevSprint 2027 — "Command Center" Redesign (Design Doc)

Date: 2026-12-18 · Status: approved and implemented (lint green, 66/66 tests, visual QA passed)

## Direction

Keep the print-editorial bones (hairline rules, generous whitespace, paper stock,
vermilion accent) but flip the voice from *vintage editorial* to *engineering
console*: dark command-center hero, technical typography, spec-sheet data blocks,
build-pipeline timeline. **Palette is frozen**: `--color-ink` `#161616`,
`--color-paper` `#faf8f5`, accent `#ff6b2c` only.

## Type system

| Role | Old | New |
|------|-----|-----|
| Display | Six Caps / Bevan | **Space Grotesk** |
| Body | Archivo Narrow | **Inter** |
| Mono (new) | — | **JetBrains Mono** (numbers, timestamps, tags, statuses) |

- Swap the Google Fonts `<link>` in `index.html:61-64`.
- Update `--font-display`, `--font-display-2`, `--font-body` and add
  `--font-mono` in `assets/css/tokens.css`.

## Components

### 1. Hero → dark command center
- `.hero` background flips to `--color-ink`, text to paper; blueprint treatment:
  dot-grid + hairline column rules in `--color-ink-2`.
- Ticker strip above the title (mono, small caps):
  `[ ● REGISTRATIONS OPEN ] · 36-HOUR OFFLINE SPRINT · ₹1,50,000 PRIZE POOL`
  (orange dot with a slow pulse; static text, no JS).
- `#about` below stays paper — hard contrast break between the two sections.

### 2. Countdown → T-Minus clock
- 4-column `DD : HH : MM : SS` grid, large tabular mono figures, unit labels
  beneath each cell, seconds digit in `#ff6b2c`.
- Spec row below: `TEAM SIZE: 2–4 · ENTRY: ₹100 · MODE: ON-CAMPUS`.
- **Contract**: `#cdGrid` keeps exactly four cells with ids
  `#cd-days/-hours/-mins/-secs` (countdown.spec asserts four zeroed cells).

### 3. Domain/track cards → spec sheets
- Mono index headers: `[01 // AI & ML]`, `[02 // CYBERSECURITY]` …
- Lucide technical icons: `cpu`, `terminal`, `radio`, `shield-check` (added to
  the `main.js` ICONS import).
- Example-build tags at card bottom, mono chips: `LLMs · Computer Vision`,
  `Zero-Trust · AppSec`, etc.
- Hover: top border + index tag snap to `#ff6b2c`.

### 4. Timeline → git log / build pipeline
- Each phase gets a mono phase code (`PHASE_01` …) and an exact timestamp.
- Vertical rail in `--color-rule`; milestone nodes (Registration → Idea
  Submission → 36h Finale Kickoff → Jury Pitch) highlighted in `#ff6b2c`.

### 5. Prizes → podium
- 1st place: `--color-ink` slab, `#ff6b2c` top bar, oversized mono amount.
- 2nd/3rd: `--color-paper` slabs with hairline borders.
- **Contract**: `#prizes .prize-hero-amount` text content unchanged
  (prize.spec.js asserts it is readable).

### 6. Logo swap (user-supplied asset)
- Source: `C:\Users\MSI\Downloads\ICT_logo-BG-less.svg` (white-knockout mask
  SVG, 339 KB — embedded ~1024px PNG).
- Shrink the embedded raster with sharp (devDependency) to ~400px wide →
  target < 50 KB, then save as `assets/img/ict-logo.svg`.
- Replace `ict-logo-96.webp` at `index.html:202` (`#about`) and `index.html:549`
  (footer). Keep `width`/`height` attributes (images.spec requires them).
- Rendering: footer is dark → white logo as-is; `#about` is paper →
  `filter: brightness(0)` so it reads as ink.

## Interfaces & constraints

- `main.js`: extend the lucide `ICONS` import only; countdown/reveal/anchor
  logic untouched; `#cdGrid` DOM structure untouched.
- Tests that must keep passing: `countdown.spec.js` (four zero cells),
  `icons.spec.js` (hero icons `rgb(255, 107, 44)`), `images.spec.js`
  (intrinsic dimensions + first-load image payload < 250 KB), `no-js.spec.js`,
  `content.spec.js` (no banned placeholder strings), prize amount text.
- `npm run lint` (HTMLHint + PSScriptAnalyzer) must pass.

## Error handling / edge cases

- **Payload budget**: shrink SVG before install; verify with the images test.
- **Light-bg logo invisibility**: handled via CSS filter (above).
- **`prefers-reduced-motion`**: ticker pulse and reveal animations disabled
  (existing `main.js` reveal guard already respects it).
- **Responsive**: countdown collapses to 2×2 under existing breakpoints;
  cards/timeline reflow via existing grid rules.

## Verification

1. `npm run lint`
2. `npm test` (full Playwright suite, 155 tests)
3. Visual pass in browser (dev server) for hero contrast, ticker, clock,
   cards hover, timeline rail, podium, logo on both backgrounds.

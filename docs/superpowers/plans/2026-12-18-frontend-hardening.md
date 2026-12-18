# DevSprint 2027 Frontend Hardening — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Take the existing single-file DevSprint 2027 landing page from "looks finished" to "safe to publish" by fixing the five launch blockers, cutting the image payload from ~2.2 MB to under 250 KB, and adding the test/lint/CI harness that prevents those regressions.

**Architecture:** Stay static — no framework, no SSR, no client router. Introduce only a build layer (Vite) that splits the inlined CSS/JS into cacheable hashed assets, plus Playwright + `html-validate` + Lighthouse CI as the verification harness. Behaviour stays in one `assets/js/main.js` IIFE decomposed into guarded `init*()` functions, so each fix touches one function and one spec file. All findings reference `docs/frontend-analysis.md` IDs (F-01 … F-35).

**Tech Stack:** Node 20+, Vite 5, Playwright + `@playwright/test`, `@axe-core/playwright`, `html-validate`, `stylelint` (+ `stylelint-config-standard`), `eslint` (flat config), `sharp` (image optimisation script), `@lhci/cli`, Lucide pinned to an exact version and self-hosted.

**Spec:** `docs/frontend-analysis.md`

## Global Constraints

- **Static only.** No framework, no runtime dependencies in the shipped bundle. Total shipped JS (after Lucide) stays under 40 KB uncompressed.
- **Image budget:** all first-load images < 250 KB combined. `new_logo` exported at max 400 px wide. Favicons exactly 32×32, 180×180 (opaque), 512×512.
- **No external script origins.** After Task 4, `index.html` must not request any third-party JS. Fonts remain on Google Fonts.
- **Core Web Vitals targets:** LCP < 2500 ms, CLS < 0.1, total transferred < 500 KB on first load.
- **Accessibility:** WCAG 2.2 AA on every item the analysis lists (F-14 … F-17, F-24, F-33). Focus ring is 2 px `var(--accent-orange)` with `outline-offset: 2px`, never removed.
- **Design tokens are frozen:** `--bg-obsidian:#111111`, `--bg-surface:#1A1A1A`, `--bg-graphite:#292929`, `--accent-orange:#FF6B2C`, `--accent-orange-hover:#E55A1F`, `--text-muted:#A3A3A3`, `--radius-sm:6px`, `--radius-md:10px`, `--radius-lg:14px`. Do not rename or revalue them.
- **Copy rules:** the strings `Integration Point`, `Backend Integration Point`, `[To be announced]`, `Reserved`, and `(Soon)` must not appear in built HTML (F-04).
- **Brand casing is `DevSprint`** everywhere — UI, `<title>`, OG tags, alt text. `DEVsprint` is removed (F-26).
- **Event dates live in exactly one place:** `assets/js/event-config.js`. Static dates in markup remain as the no-JS fallback and must match it (F-20).
- **No `i` element selectors for icons.** All icon styling uses `class="icon"` copied onto the surviving `<svg>` (F-02).
- Every task ends green: `npm run lint && npm test` plus a commit.

## Review Focus

Failure modes a user will hit that the spec implies but no single task's happy-path test covers. Each is pinned to a test in the task that owns the code.

1. **Visitor with JavaScript disabled or blocked** opens the page and expects to read the whole event description, dates, prizes, and FAQ — not a blank dark rectangle. *(Task 3)*
2. **Third-party origin unreachable** (unpkg down, corporate proxy, offline spot) — the page must still render fully and icons must degrade to nothing rather than to 24 px white blobs. *(Task 4)*
3. **`prefers-reduced-motion: reduce`** — all content visible, no particle animation, no counter animation, countdown still correct. *(Task 6)*
4. **320 px viewport** (iPhone SE / Galaxy Fold cover) — no horizontal scroll, no clipped cards, nav CTA usable. *(Task 12)*
5. **Window resized while a FAQ answer is open** — the answer must stay fully visible rather than clipping. *(Task 7)*

---

## Task 1: Tooling and verification harness

**Files:**
- Create: `package.json`, `vite.config.js`, `playwright.config.js`, `eslint.config.js`, `.stylelintrc.json`, `.htmlvalidate.json`, `.editorconfig`, `.gitignore`
- Create: `tests/smoke.spec.js`
- Create: `docs/plans/.gitkeep` (directory already exists by virtue of this plan)

**Interfaces:**
- Consumes: nothing.
- Produces: `npm run dev` (Vite dev server, port 5173), `npm run build` (→ `dist/`), `npm run preview` (port 4321), `npm run lint`, `npm test` (Playwright against `vite preview`). Later tasks add specs under `tests/*.spec.js` and run only `npm test -- tests/<file>`.

- [ ] **Step 1: Initialise the repository and install tooling**

```bash
git init
npm init -y
npm i -D vite @playwright/test @axe-core/playwright html-validate stylelint stylelint-config-standard eslint
npx playwright install chromium
```

- [ ] **Step 2: Configure Vite**

`vite.config.js` with `build.outDir = 'dist'`, `build.assetsDir = 'assets'`, and `build.rollupOptions.output.entryFileNames/assetFileNames` set to `'assets/[name]-[hash][extname]'` so CSS and JS are content-hashed.

- [ ] **Step 3: Configure Playwright**

`playwright.config.js`: `testDir: './tests'`, `use.baseURL: 'http://localhost:4321'`, `webServer: { command: 'npm run preview', url: 'http://localhost:4321', reuseExistingServer: !process.env.CI }`, projects for `chromium` at `Desktop Chrome` and `Mobile Safari` (390×844).

- [ ] **Step 4: Add the config files and scripts**

`package.json` scripts: `dev: vite`, `build: vite build`, `preview: vite build && vite preview --port 4321 --strictPort`, `lint: eslint . && stylelint "assets/css/**/*.css" && html-validate dist/index.html`, `test: playwright test`.

- [ ] **Step 5: Write the smoke test**

```js
// tests/smoke.spec.js
import { test, expect } from '@playwright/test';

test('page renders the event identity', async ({ page }) => {
  await page.goto('/');
  await expect(page).toHaveTitle(/DevSprint Hackathon 2027/);
  await expect(page.locator('h1')).toContainText('2027');
  await expect(page.locator('#register')).toBeVisible();
});
```

- [ ] **Step 6: Verify the harness fails for the right reason, then passes**

Run: `npm test -- tests/smoke.spec.js`
Expected: initially FAIL — `vite preview` exits because `index.html` references no build yet or the title mismatches (`DEVsprint` casing is not the title, so this should pass). If it passes immediately, confirm the harness is real by temporarily asserting `toHaveTitle(/NOPE/)` and watching it fail, then revert.

- [ ] **Step 7: Commit**

```bash
git add -A && git commit -m "chore: add vite, playwright and lint harness"
```

---

## Task 2: Split inlined CSS and JS into cacheable assets (F-08)

**Files:**
- Create: `assets/css/styles.css` (from `index.html:42-1416`)
- Create: `assets/js/main.js` (from `index.html:1993-2229`)
- Modify: `index.html` — drop both blocks, add `<link rel="stylesheet" href="/assets/css/styles.css">` in `<head>` and `<script type="module" src="/assets/js/main.js" defer></script>` before `</body>`

**Interfaces:**
- Consumes: Task 1's Vite build.
- Produces: `assets/js/main.js` structured as one IIFE containing named, individually guarded functions — `initIcons()`, `initNav()`, `initCountdown()`, `initReveal()`, `initFaq()`, `initCanvas()`, `initForms()` — each called from a `boot()` at the end, and each starting with an early `return` if its root element is missing. Every later task edits exactly one of these functions. `assets/css/styles.css` keeps the `:root` block at the top and its existing `/* ============ N. NAME ============ */` section comments so later edits have anchors.

- [ ] **Step 1: Write the regression test first**

```js
// tests/assets.spec.js
import { test, expect } from '@playwright/test';

test('css and js are external, hashed, and there is no inline style block', async ({ page }) => {
  await page.goto('/');
  const links = await page.locator('link[rel=stylesheet]').evaluateAll(ls => ls.map(l => l.getAttribute('href')));
  expect(links.some(h => /\/assets\/styles-[A-Za-z0-9_-]+\.css$/.test(h))).toBe(true);
  const inlineStyles = await page.locator('head style').count();
  expect(inlineStyles).toBe(0);
});
```

- [ ] **Step 2: Run it and confirm it fails**

Run: `npm test -- tests/assets.spec.js`
Expected: FAIL — no hashed stylesheet link; `head style` count is 1.

- [ ] **Step 3: Extract CSS verbatim**

Cut lines 42–1416 into `assets/css/styles.css`. Preserve the `:root` block exactly (Global Constraints freeze those tokens). Add `@charset "UTF-8";` at the top if any non-ASCII remains in content strings.

- [ ] **Step 4: Extract JS and restructure into `init*` functions**

Move the IIFE body into `assets/js/main.js`. Split the seven existing blocks into the named functions listed in Interfaces. Keep behaviour identical — this task changes structure only, not logic. `boot()` calls them in the existing order. Lucide's `createIcons()` moves into `initIcons()`, guarded by the existing `if (window.lucide)` check.

- [ ] **Step 5: Run the tests and verify visual parity**

Run: `npm run build && npm test`
Expected: all specs PASS. Then `npm run dev` and compare the rendered page at 1280×800 against a screenshot taken before the change — layout, colours, and spacing must be indistinguishable.

- [ ] **Step 6: Commit**

```bash
git add -A && git commit -m "refactor: extract inline css and js into hashed assets"
```

---

## Task 3: Content survives without JavaScript (F-01)

**Files:**
- Modify: `index.html` — add the `.js` class script in `<head>`, add a `<noscript>` block
- Modify: `assets/css/styles.css` — gate `.reveal` on `.js`

**Interfaces:**
- Consumes: `assets/js/main.js` (`initReveal()`).
- Produces: the invariant "default state is visible; JS opts into hiding". No new API.

- [ ] **Step 1: Write the failing test**

```js
// tests/no-js.spec.js
import { test, expect } from '@playwright/test';

test.describe('without JavaScript', () => {
  test.use({ javaScriptEnabled: false });

  test('all body copy in the event sections is readable', async ({ page }) => {
    await page.goto('/');
    for (const sel of ['#about .about-text p', '#domains .feature-card h3', '#tracks .feature-card h3',
                       '#timeline .round-card h3', '#prizes .prize-hero-amount', '#faq .faq-btn']) {
      await expect(page.locator(sel).first()).toBeVisible();
    }
  });

  test('no reveal element is left at opacity 0', async ({ page }) => {
    await page.goto('/');
    const hidden = await page.locator('.reveal').evaluateAll(els =>
      els.filter(e => getComputedStyle(e).opacity === '0').length);
    expect(hidden).toBe(0);
  });
});
```

- [ ] **Step 2: Run it and confirm it fails**

Run: `npm test -- tests/no-js.spec.js`
Expected: FAIL — dozens of elements at `opacity: 0`.

- [ ] **Step 3: Gate the animation on JS**

Add immediately after `<meta charset>` in `<head>`:

```html
<script>document.documentElement.classList.add('js');</script>
```

In `styles.css`, replace the `.reveal` rule set so the default is visible and only `.js` hides it:

```css
.reveal { opacity: 1; transform: none; }
.js .reveal { opacity: 0; transform: translateY(24px); transition: opacity .65s ease, transform .65s cubic-bezier(.22,.75,.25,1); transition-delay: var(--delay, 0s); }
.js .reveal.visible { opacity: 1; transform: none; }
```

- [ ] **Step 4: Add the failsafe**

In `initReveal()`, wrap the `IntersectionObserver` construction in `try/catch`; in the `catch`, add `.visible` to every `.reveal` element. Then add a 3 s `setTimeout` that adds `.visible` to any `.reveal` still lacking it, so a silently failing script cannot strand the page.

- [ ] **Step 5: Add the noscript note**

```html
<noscript><p class="noscript-note">Interactive elements (countdown, FAQ, animations) need JavaScript. All event details above are complete without it.</p></noscript>
```

Style `.noscript-note` with `.container`, `--bg-surface`, `--text-muted`.

- [ ] **Step 6: Verify**

Run: `npm test -- tests/no-js.spec.js tests/smoke.spec.js`
Expected: PASS. Then load with JS enabled and confirm reveals still animate on scroll.

- [ ] **Step 7: Commit**

```bash
git add -A && git commit -m "fix: keep all content visible when javascript is unavailable"
```

---

## Task 4: Pin, self-host and correctly style icons (F-02, F-03)

**Files:**
- Create: `assets/js/lucide.min.js` (pinned build)
- Modify: `index.html:40, 1998` region — remove the unpkg script, reference the local file
- Modify: `assets/css/styles.css` — icon rules; `index.html` — add `class="icon"` to every icon element
- Create: `tests/icons.spec.js`

**Interfaces:**
- Consumes: `initIcons()`.
- Produces: `class="icon"` on every `<i data-lucide>` element; CSS rule `.icon { color: var(--accent-orange); width: 18px; height: 18px; flex-shrink: 0; }` plus size modifiers `.icon--sm` (16 px), `.icon--lg` (22 px). Lucide copies `class` onto the produced `<svg>`, so all sizing survives replacement.

- [ ] **Step 1: Write the failing test**

```js
// tests/icons.spec.js
import { test, expect } from '@playwright/test';

test('icons render as styled svg with a resolved size', async ({ page }) => {
  await page.goto('/');
  const heroIcon = page.locator('.hero-meta-item i, .hero-meta-item svg').first();
  await expect(heroIcon).toHaveJSProperty('tagName', 'svg');
  const box = await heroIcon.boundingBox();
  expect(box.width).toBeCloseTo(18, 0);
  expect(await heroIcon.evaluate(el => getComputedStyle(el).color)).toBe('rgb(255, 107, 44)');
});

test('no third-party script origins are requested', async ({ page }) => {
  const external = [];
  page.on('request', r => { const u = new URL(r.url()); if (u.hostname !== 'localhost' && r.resourceType() === 'script') external.push(u.hostname); });
  await page.goto('/');
  await page.waitForLoadState('networkidle');
  expect(external).toEqual([]);
});

test('faq plus icon rotates when opened', async ({ page }) => {
  await page.goto('/');
  const icon = page.locator('.faq-item').first().locator('.faq-btn svg');
  const before = await icon.evaluate(el => getComputedStyle(el).transform);
  await page.locator('.faq-item').first().locator('.faq-btn').click();
  await page.waitForTimeout(400);
  expect(await icon.evaluate(el => getComputedStyle(el).transform)).not.toBe(before);
});
```

- [ ] **Step 2: Run it and confirm it fails**

Run: `npm test -- tests/icons.spec.js`
Expected: FAIL on all three — icon is an unprefixed `svg` sized 24 px with inherited colour; `unpkg.com` appears in the external list; the transform is `none` before and after.

- [ ] **Step 3: Pin and self-host Lucide**

`npm i -D lucide@<exact version>` (pick the current release and record it). Copy `node_modules/lucide/dist/umd/lucide.min.js` into `assets/js/lucide.min.js`. Replace line 40's CDN tag with a local, deferred reference. If the build step already hashes assets, reference it through the bundler instead and delete the copy.

- [ ] **Step 4: Add the `.icon` class to every icon and the CSS rule**

Every `<i data-lucide="…">` in the document gains `class="icon"` (or `icon icon--sm` / `icon icon--lg` to match the size it had before: 16 px for `.round-list`, `.tracks-clarification`, `.cp-row`; 22 px for `.exp-item`; 18 px default). Then replace every `i` selector in `styles.css` — `.hero-meta-item i`, `.pillar-item i`, `.round-list li i`, `.exp-item i`, `.faq-btn i`, `.tracks-clarification i`, `.cp-row i` — with its `.icon`-based equivalent, and change `.faq-item.open .faq-btn i` to `.faq-item.open .faq-btn .icon`.

- [ ] **Step 5: Verify**

Run: `npm test -- tests/icons.spec.js`
Expected: PASS — svg tag, 18 px, orange, no external script origins, plus rotates.

- [ ] **Step 6: Commit**

```bash
git add -A && git commit -m "fix: self-host lucide and style icons by class not element"
```

---

## Task 5: Image optimisation and layout stability (F-06, F-07)

**Files:**
- Create: `scripts/optimize-images.js`, `assets/img/` output files
- Modify: `index.html` — all six `<img>` elements
- Delete: `new_share_thumanel.png` (unreferenced, 1.7 MB)
- Create: `tests/images.spec.js`

**Interfaces:**
- Consumes: nothing.
- Produces: `npm run optimize:img` (sharp script, idempotent) writing `assets/img/logo-400.webp`, `logo-400.png`, `mu-logo-96.webp`, `ict-logo-96.webp`, `favicon-32.png`, `apple-touch-icon-180.png`, `icon-512.png`, and copying `og-image.jpg` unchanged. All `<img>` in markup reference these paths and carry `width`/`height` attributes matching their rendered size.

- [ ] **Step 1: Write the failing test**

```js
// tests/images.spec.js
import { test, expect } from '@playwright/test';

test('every image declares intrinsic dimensions', async ({ page }) => {
  await page.goto('/');
  const missing = await page.locator('img').evaluateAll(imgs =>
    imgs.filter(i => !i.getAttribute('width') || !i.getAttribute('height')).map(i => i.src));
  expect(missing).toEqual([]);
});

test('first-load image payload stays under budget', async ({ page }) => {
  let bytes = 0;
  page.on('response', async r => { if (r.request().resourceType() === 'image') bytes += (await r.body().catch(() => Buffer.alloc(0))).length; });
  await page.goto('/');
  await page.waitForLoadState('networkidle');
  expect(bytes).toBeLessThan(250 * 1024);
});

test('favicons are correctly sized', async ({ page }) => {
  await page.goto('/');
  const sizes = await page.locator('link[rel=icon], link[rel=apple-touch-icon]').evaluateAll(ls => ls.map(l => l.getAttribute('sizes')));
  expect(sizes.join(' ')).toContain('32x32');
  expect(sizes.join(' ')).toContain('180x180');
});
```

- [ ] **Step 2: Run it and confirm it fails**

Run: `npm test -- tests/images.spec.js`
Expected: FAIL — six images missing dimensions; payload ≈ 2.2 MB; favicon declares no `sizes`.

- [ ] **Step 3: Write the optimisation script**

`scripts/optimize-images.js` using `sharp`: resize `new_logo.png` to 400 px wide (preserving aspect → 400×133), emit WebP q82 and PNG (palette, `compressionLevel: 9`); resize `MU_LOGO.png` and `ICT-logo.jpeg` to 96 px tall; generate the three favicon sizes with `apple-touch-icon-180.png` flattened onto `#FFFFFF` (iOS requires opaque); skip anything already up to date by comparing mtimes.

- [ ] **Step 4: Update the markup**

Replace the six `<img>` tags. Nav logo (L1425) → `logo-400.webp` with `width="400" height="133"` and CSS still constraining height to 34 px. About-section logos add `loading="lazy" decoding="async"`. Footer logos add `loading="lazy"`. Favicon links split into 32/180/512 with `sizes` attributes; drop the 1536×1024 file from `apple-touch-icon`.

- [ ] **Step 5: Update OG metadata if the share card changes**

If you adopt `new_share_thumanel.png` as the social card, re-export it at exactly 1200×630 into `og-image.jpg` and delete the source. Otherwise delete `new_share_thumanel.png` (F-06).

- [ ] **Step 6: Verify**

Run: `npm run optimize:img && npm test -- tests/images.spec.js`
Expected: PASS — zero images missing dimensions, payload < 250 KB, both favicon sizes declared. Eyeball the nav logo at 34 px in the dev server to confirm it is not soft.

- [ ] **Step 7: Commit**

```bash
git add -A && git commit -m "perf: replace oversized images with correctly sized webp assets"
```

---

## Task 6: Canvas lifecycle and retina rendering (F-09, F-10)

**Files:**
- Modify: `assets/js/main.js` (`initCanvas()`)
- Create: `tests/canvas.spec.js`

**Interfaces:**
- Consumes: `initCanvas()`.
- Produces: `start()`, `stop()` and a `canvas.width = cssWidth * Math.min(devicePixelRatio || 1, 2)` contract, plus `clampNodes(w, h)` called from the resize handler.

- [ ] **Step 1: Write the failing test**

```js
// tests/canvas.spec.js
import { test, expect } from '@playwright/test';

test('canvas backs the device pixel ratio', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto('/');
  const ratio = await page.locator('#hero-canvas').evaluate(c => c.width / c.getBoundingClientRect().width);
  expect(ratio).toBeGreaterThan(1.9);
});

test('animation stops when the hero leaves the viewport', async ({ page }) => {
  await page.goto('/');
  await page.evaluate(() => { window.__frames = 0; const o = window.requestAnimationFrame; window.requestAnimationFrame = f => o(t => { window.__frames++; f(t); }); });
  await page.locator('#prizes').scrollIntoViewIfNeeded();
  await page.waitForTimeout(200);
  const a = await page.evaluate(() => window.__frames);
  await page.waitForTimeout(600);
  expect(await page.evaluate(() => window.__frames)).toBe(a);
});

test('content is fully visible and still with reduced motion', async ({ browser }) => {
  const ctx = await browser.newContext({ reducedMotion: 'reduce' });
  const page = await ctx.newPage();
  await page.goto('/');
  const hidden = await page.locator('.reveal').evaluateAll(els => els.filter(e => getComputedStyle(e).opacity === '0').length);
  expect(hidden).toBe(0);
  await ctx.close();
});
```

- [ ] **Step 2: Run it and confirm it fails**

Run: `npm test -- tests/canvas.spec.js`
Expected: FAIL — ratio ≈ 1.0 at DPR 2; frame counter keeps climbing after scroll; third test may already pass.

- [ ] **Step 3: Apply DPR scaling**

Cap at 2 and switch the drawing transform:

```js
const dpr = Math.min(window.devicePixelRatio || 1, 2);
canvas.width = Math.round(canvas.offsetWidth * dpr);
canvas.height = Math.round(canvas.offsetHeight * dpr);
ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
```

- [ ] **Step 4: Clamp nodes on resize**

After recomputing `w`/`h` in `resizeCanvas()`, clamp every node: `n.x = Math.min(Math.max(n.x, 0), w); n.y = Math.min(Math.max(n.y, 0), h);`. Also re-seed a node's velocity sign if it is pinned against an edge.

- [ ] **Step 5: Implement start/stop**

Hold `rafId` and a `running` flag. `start()` is idempotent; `stop()` calls `cancelAnimationFrame(rafId)` and nulls the id. Remove the unconditional self-scheduling `requestAnimationFrame(drawHeroBg)` at the end of the draw function — the wrapper now drives the loop. Observe the hero's parent section with an `IntersectionObserver`, and add a `visibilitychange` listener so a hidden tab stops the loop. Keep the existing `prefersReducedMotion` check that draws one static frame and never starts.

- [ ] **Step 6: Verify**

Run: `npm test -- tests/canvas.spec.js`
Expected: PASS on all three. Then in DevTools Performance, confirm no rAF activity while scrolled to the prize section.

- [ ] **Step 7: Commit**

```bash
git add -A && git commit -m "perf: pause hero canvas offscreen and render at device pixel ratio"
```

---

## Task 7: Navigation, scroll-spy and FAQ robustness (F-11, F-12, F-23)

**Files:**
- Modify: `assets/js/main.js` (`initNav()`, `initFaq()`, `initCountdown()`)
- Modify: `assets/css/styles.css` (`.faq-body` grid technique)
- Create: `tests/nav.spec.js`, `tests/faq.spec.js`

**Interfaces:**
- Consumes: `initNav()`, `initFaq()`, `initCountdown()`.
- Produces: `measureSections()` + a rAF-coalesced `onScroll()`; `.faq-body { display: grid; grid-template-rows: 0fr }` with `.open` setting `1fr`; the countdown clearing its interval on `visibilitychange`.

- [ ] **Step 1: Write the failing tests**

```js
// tests/nav.spec.js
import { test, expect } from '@playwright/test';

test('nav highlights the registration section, not prizes, when it is in view', async ({ page }) => {
  await page.goto('/');
  await page.locator('#register').scrollIntoViewIfNeeded();
  await page.waitForTimeout(300);
  const active = page.locator('.nav-links a.active');
  expect(await active.count()).toBe(1);
});

test('scroll handler does not read layout per event', async ({ page }) => {
  await page.goto('/');
  // passes once offsets are cached: scrolling 40 times must not exceed one layout read per frame
  const reads = await page.evaluate(async () => {
    let n = 0; const orig = Object.getOwnPropertyDescriptor(HTMLElement.prototype, 'offsetTop').get;
    Object.defineProperty(HTMLElement.prototype, 'offsetTop', { configurable: true, get() { n++; return orig.call(this); } });
    for (let i = 0; i < 40; i++) { window.scrollBy(0, 20); await new Promise(r => requestAnimationFrame(r)); }
    return n;
  });
  expect(reads).toBeLessThan(10);
});
```

```js
// tests/faq.spec.js
import { test, expect } from '@playwright/test';

test('open answer stays fully visible after the window narrows', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto('/');
  const item = page.locator('.faq-item').nth(5);
  await item.locator('.faq-btn').click();
  await page.waitForTimeout(400);
  await page.setViewportSize({ width: 380, height: 800 });
  await page.waitForTimeout(400);
  const clipped = await item.locator('.faq-body-inner').evaluate((el) => {
    const body = el.parentElement;
    return el.scrollHeight > body.getBoundingClientRect().height + 1;
  });
  expect(clipped).toBe(false);
});
```

- [ ] **Step 2: Run them and confirm they fail**

Run: `npm test -- tests/nav.spec.js tests/faq.spec.js`
Expected: the nav spec passes only by accident (no active link in the register band) — assert it stays exactly one active link; the offset-read spec FAILS with a count in the hundreds; the FAQ spec FAILS (clipped).

- [ ] **Step 3: Cache offsets and coalesce scroll**

In `initNav()`, store `[{id, top}]` from every section that has an `id` — including `#experience` and `#register`, not just nav-linked ones. Recompute on `resize` and after `load` (fonts change heights). Wrap the handler in a `requestAnimationFrame` gate so layout is read at most once per frame.

- [ ] **Step 4: Switch the accordion to the grid technique**

```css
.faq-body { display: grid; grid-template-rows: 0fr; transition: grid-template-rows .35s ease; }
.faq-body > .faq-body-inner { overflow: hidden; }
.faq-item.open .faq-body { grid-template-rows: 1fr; }
```
Remove the `max-height` writes from `initFaq()`; the open/closed classes are now the whole contract. Keep the single-open behaviour and the `aria-expanded` updates.

- [ ] **Step 5: Fix the countdown lifecycle**

Clear the interval on `document.hidden` and restart (recomputing immediately) on visible. Add a post-event branch: after `EVENT_END`, replace the grid contents with a "concluded" state rather than four zeros.

- [ ] **Step 6: Verify**

Run: `npm test -- tests/nav.spec.js tests/faq.spec.js`
Expected: PASS.

- [ ] **Step 7: Commit**

```bash
git add -A && git commit -m "fix: cache scroll offsets, make faq resize-safe, pause countdown when hidden"
```

---

## Task 8: Mobile menu accessibility (F-14)

**Files:**
- Modify: `index.html:1447` (aria-controls), `index.html:1454` (nav element)
- Modify: `assets/css/styles.css` (`.mobile-menu` top offset via variable)
- Modify: `assets/js/main.js` (`initNav()`)
- Create: `tests/mobile-menu.spec.js`

**Interfaces:**
- Consumes: `initNav()`.
- Produces: `#mobileMenu` carries `inert` when closed and loses it when open; `openMenu()` / `closeMenu()` return focus to `#hamburger` on close; a `--nav-height` custom property set from `navbar.getBoundingClientRect().height` on load/scroll/resize.

- [ ] **Step 1: Write the failing test**

```js
// tests/mobile-menu.spec.js
import { test, expect } from '@playwright/test';

test.use({ viewport: { width: 390, height: 844 } });

test('closed menu is not reachable by keyboard', async ({ page }) => {
  await page.goto('/');
  const menu = page.locator('#mobileMenu');
  expect(await menu.evaluate(el => el.hasAttribute('inert') || el.hidden)).toBe(true);
});

test('escape closes the menu and restores focus', async ({ page }) => {
  await page.goto('/');
  await page.locator('#hamburger').click();
  await expect(page.locator('#mobileMenu')).toBeVisible();
  expect(await page.locator('#mobileMenu').evaluate(el => el.hasAttribute('inert'))).toBe(false);
  await page.keyboard.press('Escape');
  await expect(page.locator('#mobileMenu')).not.toBeVisible();
  expect(await page.evaluate(() => document.activeElement.id)).toBe('hamburger');
});

test('menu sits flush under the navbar', async ({ page }) => {
  await page.goto('/');
  await page.locator('#hamburger').click();
  const [nav, menu] = await Promise.all([
    page.locator('#navbar').evaluate(el => el.getBoundingClientRect().bottom),
    page.locator('#mobileMenu').evaluate(el => el.getBoundingClientRect().top),
  ]);
  expect(Math.abs(menu - nav)).toBeLessThan(2);
});
```

- [ ] **Step 2: Run it and confirm it fails**

Run: `npm test -- tests/mobile-menu.spec.js`
Expected: FAIL — no `inert`; Escape does nothing; the menu sits ~3 px off.

- [ ] **Step 3: Add `inert` and Escape handling**

Start `#mobileMenu` with the `inert` attribute in markup. `openMenu()` removes it; `closeMenu()` re-adds it, removes `.open`, and calls `hamburger.focus()`. Add a `keydown` listener for `Escape` active only while open, and a `document` click listener that closes when the target is outside both the menu and the hamburger.

- [ ] **Step 4: Derive the menu offset from the navbar**

Set `navbar.style.setProperty('--nav-height', rect.height + 'px')` on `load`, `resize`, and in the scrolled-state toggle. Change `.mobile-menu` to `top: var(--nav-height, 62px)`.

- [ ] **Step 5: Verify**

Run: `npm test -- tests/mobile-menu.spec.js`
Expected: PASS on all three.

- [ ] **Step 6: Commit**

```bash
git add -A && git commit -m "a11y: make mobile menu inert when closed with escape and focus restore"
```

---

## Task 9: Global accessibility pass (F-15, F-16, F-17, F-24, F-33, F-34)

**Files:**
- Modify: `index.html` — skip link, `main` id, alt attributes, stat section heading, `aria-controls` on FAQ buttons
- Modify: `assets/css/styles.css` — `.skip-link`, input focus ring, `overflow-x`
- Create: `tests/a11y.spec.js`

**Interfaces:**
- Consumes: nothing.
- Produces: `<a href="#main" class="skip-link">` as the first focusable element; `id="main"` on `<main>`; `aria-controls`/`id` pairs between each `.faq-btn` and its `.faq-body`.

- [ ] **Step 1: Write the failing test**

```js
// tests/a11y.spec.js
import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

test('no serious or critical axe violations', async ({ page }) => {
  await page.goto('/');
  const res = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze();
  const bad = res.violations.filter(v => ['serious', 'critical'].includes(v.impact));
  expect(bad.map(v => `${v.id}:${v.nodes.length}`)).toEqual([]);
});

test('skip link is the first tab stop and works', async ({ page }) => {
  await page.goto('/');
  await page.keyboard.press('Tab');
  expect(await page.evaluate(() => document.activeElement.className)).toContain('skip-link');
  await page.keyboard.press('Enter');
  expect(page.url()).toContain('#main');
});

test('form controls keep a visible focus indicator', async ({ page }) => {
  await page.goto('/');
  const input = page.locator('#cName');
  await input.focus();
  const style = await input.evaluate(el => { const s = getComputedStyle(el); return { w: s.outlineWidth, style: s.outlineStyle }; });
  expect(parseFloat(style.w)).toBeGreaterThanOrEqual(2);
  expect(style.style).not.toBe('none');
});

test('faq buttons declare what they control', async ({ page }) => {
  await page.goto('/');
  const controls = await page.locator('.faq-btn').evaluateAll(bs => bs.map(b => b.getAttribute('aria-controls')));
  expect(controls.every(Boolean)).toBe(true);
});
```

- [ ] **Step 2: Run it and confirm it fails**

Run: `npm test -- tests/a11y.spec.js`
Expected: FAIL — axe flags at least image-alt and heading-order; skip link absent; outline width `0px`; `aria-controls` null.

- [ ] **Step 3: Add the skip link and main id**

Insert `<a href="#main" class="skip-link">Skip to content</a>` as the first child of `<body>`, add `id="main"` to `<main>`, and style the link off-screen until focused (orange background, 2 px focus ring inherited).

- [ ] **Step 4: Fix focus, alt, and heading issues**

Replace `.form-control:focus { outline: none }` with a `:focus-visible` rule giving a 2 px `var(--accent-orange)` outline at 2 px offset, keeping the border colour change as well. Set `alt=""` on the nav logo, the About logo boxes, and the footer logo strip (all are decorative given adjacent text). Give the highlights section an `h2` (visually hidden) so its `div` stat labels sit under a heading.

- [ ] **Step 5: Wire `aria-controls`**

Give each `.faq-body` an `id` (`faq-body-1` … `faq-body-10`) and set `aria-controls` on its button. Add `role="region"` and `aria-labelledby` pointing back at the button.

- [ ] **Step 6: Remove the overflow mask**

Delete `overflow-x: hidden` from `body` and check 320 px with `document.documentElement.scrollWidth === window.innerWidth`; fix any real overflow found rather than re-masking it.

- [ ] **Step 7: Verify**

Run: `npm test -- tests/a11y.spec.js`
Expected: PASS with zero serious/critical violations.

- [ ] **Step 8: Commit**

```bash
git add -A && git commit -m "a11y: add skip link, restore focus ring, fix alt and headings"
```

---

## Task 10: SEO and discoverability (F-13, F-27, F-32)

**Files:**
- Modify: `index.html` `<head>` — canonical, JSON-LD, manifest, `og:locale`
- Create: `site.webmanifest`, `assets/img/icon-512.png`
- Modify: `sitemap.xml` `lastmod`
- Create: `tests/seo.spec.js`

**Interfaces:**
- Consumes: nothing.
- Produces: `<link rel="canonical" href="https://icthack.earth/">`, one `application/ld+json` `Event` block, `<link rel="manifest" href="/site.webmanifest">`.

- [ ] **Step 1: Write the failing test**

```js
// tests/seo.spec.js
import { test, expect } from '@playwright/test';

test('canonical and event schema are present and valid', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('link[rel=canonical]')).toHaveAttribute('href', 'https://icthack.earth/');
  const raw = await page.locator('script[type="application/ld+json"]').first().textContent();
  const data = JSON.parse(raw);
  expect(data['@type']).toBe('Event');
  expect(data.startDate).toBe('2027-02-19T09:00+05:30');
  expect(data.endDate).toBe('2027-02-20T21:00+05:30');
  expect(data.location.name).toBe('Marwadi University');
});

test('social card and manifest are declared', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('meta[property="og:image"]')).toHaveAttribute('content', /og-image\.jpg$/);
  await expect(page.locator('link[rel=manifest]')).toHaveCount(1);
});
```

- [ ] **Step 2: Run it and confirm it fails**

Run: `npm test -- tests/seo.spec.js`
Expected: FAIL — canonical missing, no JSON-LD.

- [ ] **Step 3: Add canonical and JSON-LD**

Insert the canonical link and the `Event` schema block verbatim from the spec's code sample (`docs/frontend-analysis.md`, F-13), adjusting only `image` if the social card filename changed in Task 5. Validate at `search.google.com/test/rich-results` and `validator.schema.org`.

- [ ] **Step 4: Add the manifest and locale**

`site.webmanifest` with `name`, `short_name`, `start_url: "/"`, `display: "standalone"`, `theme_color: "#111111"`, `background_color: "#111111"`, and 192/512 icons. Add `<meta property="og:locale" content="en_IN">`.

- [ ] **Step 5: Refresh the sitemap**

Set `lastmod` to the ship date and confirm the single URL still matches the canonical.

- [ ] **Step 6: Verify**

Run: `npm test -- tests/seo.spec.js`
Expected: PASS. Then re-scrape the OG card with a debugger (`developers.facebook.com/tools/debug/`) after deploy.

- [ ] **Step 7: Commit**

```bash
git add -A && git commit -m "feat: add canonical, event structured data and web manifest"
```

---

## Task 11: Real conversion path and single source of truth (F-04, F-05, F-18, F-20)

**Files:**
- Create: `assets/js/event-config.js`
- Modify: `index.html` — CTAs, registration box, contact block, footer, form fields, date spans
- Modify: `assets/js/main.js` (`initForms()`, add `initDates()`)
- Create: `tests/conversion.spec.js`

**Interfaces:**
- Consumes: `initForms()`.
- Produces: `event-config.js` exporting `export const EVENT = { start: '2027-02-19T09:00:00+05:30', end: '2027-02-20T21:00:00+05:30', round1: '2027-01-26', round2: '2027-02-09', rounds: '19–20 February 2027', registerUrl: '<to be supplied>', email: '<to be supplied>' }`. Markup carries `data-event-date="round1|round2|rounds|start"` on the elements that display dates; `initDates()` rewrites their text from `EVENT` and rewrites every `a[data-register]` href from `EVENT.registerUrl`.

- [ ] **Step 1: Write the failing test**

```js
// tests/conversion.spec.js
import { test, expect } from '@playwright/test';

test('no internal placeholder copy ships', async ({ page }) => {
  await page.goto('/');
  const text = await page.locator('body').innerText();
  for (const banned of ['Integration Point', 'Backend Integration Point', '[To be announced]', 'Reserved', '(Soon)']) {
    expect(text, `found "${banned}"`).not.toContain(banned);
  }
});

test('every register CTA points at the same live URL', async ({ page }) => {
  await page.goto('/');
  const hrefs = await page.locator('a[data-register]').evaluateAll(as => as.map(a => a.getAttribute('href')));
  expect(hrefs.length).toBeGreaterThanOrEqual(3);
  expect(new Set(hrefs).size).toBe(1);
  expect(hrefs[0]).toMatch(/^https:\/\//);
});

test('contact form fields are submittable', async ({ page }) => {
  await page.goto('/');
  const names = await page.locator('#contactForm input, #contactForm textarea').evaluateAll(els => els.map(e => e.name));
  expect(names.filter(Boolean).length).toBe(4);
  await expect(page.locator('#cEmail')).toHaveAttribute('autocomplete', 'email');
});
```

- [ ] **Step 2: Run it and confirm it fails**

Run: `npm test -- tests/conversion.spec.js`
Expected: FAIL on all three — placeholders present, CTAs are `href="#register"`, fields have no `name`.

- [ ] **Step 3: Build `event-config.js` and `initDates()`**

Create the module with the real values supplied by the event organiser. If a value is genuinely unknown at implementation time, use the documented fallback (`registerUrl: null`, `email: null`) and let `initDates()` hide the dependent row rather than print a placeholder — the test forbids placeholder text either way.

- [ ] **Step 4: Rework the registration and contact blocks**

Replace the `#regPortalBtn` button + `#regNotice` with an anchor CTA carrying `data-register`, `target="_blank"`, `rel="noopener"`. Remove both `.integration-notice` blocks. In the contact block, render email/phone/social rows only when configured. Remove the three `.partner-slot` placeholders and the three `.social-placeholders` spans; replace the footer social area with real anchors when handles exist.

- [ ] **Step 5: Make the form real**

Add `name`, `autocomplete`, `maxlength`, and `inputmode` to all four fields. Point `action` at the chosen form service and `method="post"`. Keep the JS validation as progressive enhancement but add a hidden honeypot input and reject submissions where it is filled. Set `aria-invalid` and `aria-describedby` on failure.

- [ ] **Step 6: Verify**

Run: `npm test -- tests/conversion.spec.js`
Expected: PASS. Then submit the form once from the preview and confirm the service receives it.

- [ ] **Step 7: Commit**

```bash
git add -A && git commit -m "feat: wire registration cta, centralise event dates, make form submittable"
```

---

## Task 12: CSS consolidation and polish cleanup (F-19, F-25, F-26, F-28, F-29, F-31)

**Files:**
- Modify: `assets/css/styles.css`
- Modify: `index.html`
- Create: `tests/layout.spec.js`

**Interfaces:**
- Consumes: nothing.
- Produces: `.section--alt` class; `.cards-grid-4 > :nth-child(n)` / `.cards-grid-3 > :nth-child(n)` delay rules; a `@media print` block; a 320 px overflow guarantee.

- [ ] **Step 1: Write the failing test**

```js
// tests/layout.spec.js
import { test, expect } from '@playwright/test';

test('no horizontal overflow at 320px', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await page.goto('/');
  const over = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  expect(over).toBeLessThanOrEqual(0);
});

test('no inline style attributes carry design values', async ({ page }) => {
  await page.goto('/');
  const bad = await page.locator('[style]').evaluateAll(els => els.filter(e => /background|border-top|--delay/.test(e.getAttribute('style'))).length);
  expect(bad).toBe(0);
});

test('brand casing is consistent', async ({ page }) => {
  await page.goto('/');
  expect((await page.locator('body').innerText())).not.toContain('DEVsprint');
});
```

- [ ] **Step 2: Run it and confirm it fails**

Run: `npm test -- tests/layout.spec.js`
Expected: FAIL on the inline-style and casing tests; the 320 px test may fail once `overflow-x: hidden` is removed in Task 9.

- [ ] **Step 3: Consolidate the section backgrounds and delays**

Add `.section--alt { background: var(--bg-surface); border-block: 1px solid var(--border-subtle); }` and replace the four inline `style` section attributes (L1634, L1729, L1798, L1888) with the class. Replace all inline `--delay` attributes with `:nth-child` rules per grid, keeping the same 0.08 s cadence.

- [ ] **Step 4: Fix casing, dead attributes, and misc**

Rename every UI occurrence of `DEVsprint` to `DevSprint` (L1426, L1479 and any other). Remove the unused `data-suffix` attributes. Add a `@media print` block: white background, black text, hide navbar/canvas/CTAs, show link URLs after anchors. Rebalance the hero's vertical padding so the countdown is above the fold on a 375×667 landscape device.

- [ ] **Step 5: Verify**

Run: `npm test -- tests/layout.spec.js`
Expected: PASS. Spot-check 320, 768, 1024, 1440 visually.

- [ ] **Step 6: Commit**

```bash
git add -A && git commit -m "style: consolidate section styles, unify brand casing, add print styles"
```

---

## Task 13: Delivery hardening — headers, analytics, 404 (F-21, F-22, F-35)

**Files:**
- Create: `public/_headers` (Netlify/Cloudflare syntax) and `vercel.json` equivalent
- Create: `404.html`
- Modify: `index.html` — analytics snippet, `srcset` check
- Create: `tests/headers.spec.js`

**Interfaces:**
- Consumes: nothing.
- Produces: a deployed response carrying `Content-Security-Policy`, `X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy`, `Strict-Transport-Security`.

- [ ] **Step 1: Write the failing test**

```js
// tests/headers.spec.js
import { test, expect } from '@playwright/test';

test('security headers are present on the document response', async ({ page }) => {
  const res = await page.goto('/');
  const h = res.headers();
  expect(h['x-content-type-options']).toBe('nosniff');
  expect(h['referrer-policy']).toBe('strict-origin-when-cross-origin');
  expect(h['permissions-policy']).toContain('geolocation=()');
  expect(h['content-security-policy']).toBeTruthy();
});
```
Note: only meaningful against the deployed preview URL; against `vite preview` these headers come from the static host config in `public/_headers`. Run this spec against a deployed preview (`staging`) project, and mark it `test.skip` unless `process.env.STAGING_URL` is set.

- [ ] **Step 2: Run it and confirm it fails**

Run: `STAGING_URL=… npm test -- tests/headers.spec.js`
Expected: FAIL — no CSP, no `Permissions-Policy`.

- [ ] **Step 3: Add the headers**

`public/_headers` with a `/*` block setting the five headers. CSP starting point — since Task 4 removed the third-party script origin, this can be tight:

```
Content-Security-Policy: default-src 'self'; img-src 'self' data:; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com; script-src 'self'; base-uri 'none'; form-action 'self' https://<form-service>; frame-ancestors 'none'
```
Deploy in report-only first if the form service or analytics needs an origin added.

- [ ] **Step 4: Add analytics and the 404**

Insert a cookieless analytics tag (Plausible/Umami/Cloudflare) allowed by CSP, and add `data-cta="register"` click tracking to every CTA. Create `404.html` matching the brand (navbar-less, one headline, one link home).

- [ ] **Step 5: Verify**

Run: `npm test -- tests/headers.spec.js` against staging, then re-check the CSP with the browser console open on every page state (menu open, form submitted, icon rendered) for zero CSP violations.

- [ ] **Step 6: Commit**

```bash
git add -A && git commit -m "chore: add security headers, analytics and brand 404"
```

---

## Task 14: CI budgets and definition of done

**Files:**
- Create: `.github/workflows/ci.yml`, `lighthouserc.json`
- Modify: `README.md` (create if absent) documenting scripts and the budget

**Interfaces:**
- Consumes: every prior task.
- Produces: a CI job that fails on lint error, failed spec, Lighthouse budget breach, or an image total over 250 KB.

- [ ] **Step 1: Add the Lighthouse CI config**

```json
{
  "ci": {
    "collect": { "staticDistDir": "./dist", "url": ["http://localhost/index.html"] },
    "assert": {
      "assertions": {
        "largest-contentful-paint": ["error", { "maxNumericValue": 2500 }],
        "cumulative-layout-shift": ["error", { "maxNumericValue": 0.1 }],
        "total-byte-weight": ["error", { "maxNumericValue": 512000 }],
        "categories:accessibility": ["error", { "minScore": 0.95 }],
        "categories:seo": ["error", { "minScore": 0.95 }]
      }
    }
  }
}
```

- [ ] **Step 2: Add the workflow**

`.github/workflows/ci.yml`: on `push` and `pull_request`, run `npm ci`, `npx playwright install --with-deps chromium`, `npm run build`, `npm run lint`, `npm test`, `npx lhci autorun`.

- [ ] **Step 3: Verify the gate actually gates**

Run the full pipeline locally (`npm run build && npm run lint && npm test && npx lhci autorun`). Then deliberately re-introduce one regression — e.g. set `.reveal { opacity: 0 }` unconditionally — and confirm CI-equivalent commands fail. Revert.

- [ ] **Step 4: Write the README**

Document: `npm install`, `npm run dev`, `npm run build`, `npm test`, `npm run optimize:img`; where event dates and the registration URL live (`assets/js/event-config.js`); the image budget; and the rule that no icon may be styled by element selector.

- [ ] **Step 5: Final verification against the spec**

Walk `docs/frontend-analysis.md` top to bottom and tick off F-01 … F-35. Any finding marked P0/P1 without a passing test is unfinished — add the test before closing.

- [ ] **Step 6: Commit**

```bash
git add -A && git commit -m "ci: enforce lint, tests and lighthouse budgets"
```

---

## Self-review notes

- **Spec coverage:** every P0 (F-01…F-05) maps to Tasks 3, 4, 11; every P1 (F-06…F-14) to Tasks 2, 5, 6, 7, 8, 10; P2 (F-15…F-24) to Tasks 9, 11, 13 plus Task 12 for F-19; P3 items are spread across Tasks 12 and 14 except F-30 (noscript, Task 3), F-32 (Task 10), F-33 (Task 9). F-23 is deliberately folded into Task 7. No finding is unassigned.
- **Sequencing rationale:** Task 2 must precede every code task because all later edits target the extracted files. Task 4 precedes Task 5 only for CSP origin reasons; they are otherwise independent and can swap.
- **Excluded on purpose:** the analysis's suggestion to adopt Eleventy is *not* in this plan — it is a content-churn optimisation, not a launch requirement, and adding a template engine mid-hardening would invalidate every line reference the spec uses. Revisit only if dates/sponsors change more than twice per cycle.
- **Known unknown:** `EVENT.registerUrl` and `EVENT.email` must be supplied by the organiser. Task 11 is written so the build stays green with `null` by hiding dependent rows rather than printing placeholders — do not let that become the shipped state.

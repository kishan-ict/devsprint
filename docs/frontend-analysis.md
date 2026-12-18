# Frontend Analysis — DevSprint Hackathon 2027

**Subject:** `index.html` (2,231 lines) + static assets
**Scope:** Frontend only — markup, CSS, client-side JS, assets, SEO metadata, accessibility, delivery
**Reviewed commit state:** working tree as of 18 Dec 2026, no VCS present
**Reviewer role:** senior full-stack engineer (frontend specialisation)
**Method:** full source read, asset dimension/size audit, static analysis of JS control flow, WCAG 2.2 AA / Core Web Vitals heuristics applied manually

> **Verification caveat:** every finding below is derived from reading source and measuring files on disk. I did **not** run a browser, Lighthouse, axe, or a device matrix. Findings marked **[verify]** should be reproduced in DevTools before you spend time on them — they are high-confidence but not observed. Section 9 lists exactly what remains unmeasured.

---

## 1. Executive summary

The site is a **well-organised, visually coherent single-page static landing page**. The CSS is genuinely token-driven, the JS is written in a single strict-mode IIFE with no leaks, `prefers-reduced-motion` is honoured, focus rings are defined, and the content structure (13 numbered sections) matches a real event narrative. This is better than most hackathon sites and above the median for hand-written static HTML.

It is **not launch-ready**, for four reasons that are independent of each other:

1. **The page goes blank if JavaScript fails.** `.reveal { opacity: 0 }` is applied unconditionally in CSS (L194) and only removed by JS (L2093). Any JS error, CDN failure, or a user with JS disabled sees an almost empty page.
2. **The only conversion action is a dead button.** `#regPortalBtn` (L1824) has no destination — it flashes a notice box (L2148–2152). The contact form (L2154–2173) validates and then reports that no backend exists. Every placeholder notice is visible to end users.
3. **The page ships ~2.2 MB of images to render two logos at 34 px and 44 px.** `new_logo.png` is 885 KB for a 2172×724 asset displayed at 34 px tall; the favicon is 962 KB at 1536×1024. A 1.7 MB image is deployed and referenced nowhere.
4. **Icon rendering is likely broken [verify].** Every icon rule in the stylesheet targets the `i` element (`i { color: orange; width: 18px }`), but Lucide *replaces* `<i data-lucide>` with an `<svg>`. If that is confirmed, all icons render 24 px and inherit white instead of orange — i.e. the site's accent language is gone.

Fix the first three and you have a shippable site. Fix the fourth and it looks like the design intended.

### Scorecard

| Dimension | Grade | Basis |
|---|---|---|
| Visual design & consistency | **B+** | coherent token system, good type scale, real hierarchy |
| Markup semantics | **B** | correct landmark/section usage; minor heading and alt issues |
| CSS architecture | **C+** | strong tokens, weakened by ~4 duplicated inline blocks and per-element `--delay` |
| JavaScript correctness | **B−** | clean scoping; several lifecycle bugs (FAQ, canvas, scroll) |
| Accessibility | **C** | strong contrast + focus ring, but no skip link, no-JS blackout, focusable hidden menu |
| Performance | **D** | 2.2 MB images, 73 KB uncacheable HTML, always-on canvas |
| SEO | **C** | good OG/Twitter; missing canonical and zero structured data |
| Security | **C−** | no CSP/SRI, unpinned CDN dependency |
| Maintainability | **C** | one 2,231-line file, 28 hand-duplicated card blocks |
| **Overall** | **C+** | solid craft, undermined by delivery and resilience gaps |

---

## 2. Severity legend

| Level | Meaning |
|---|---|
| **P0** | Blocks launch. User-visible breakage or zero conversion path. |
| **P1** | High. Materially hurts performance, accessibility, or SEO. Fix before publicising. |
| **P2** | Medium. Real defect or debt; ship-then-fix acceptable with a dated plan. |
| **P3** | Polish. Correctness or professionalism; batch into a cleanup pass. |

Effort is engineering hours for one competent frontend developer, excluding review/QA.

---

## 3. P0 — Launch blockers

### F-01 · Page is invisible without JavaScript
**Where:** L194–204 (`.reveal`), L2080–2098 (observer)
**Effort:** 0.5 h

```css
.reveal { opacity: 0; transform: translateY(24px); transition: … }  /* L194 */
```
`.visible` is added **only** by `IntersectionObserver` (L2093). If `lucide@latest` throws, if the IIFE hits an uncaught error earlier, or if JS is disabled/blocked by a corporate proxy, roughly 60 elements — every section title, every card, all body copy — stay at `opacity: 0`.

This is the single most dangerous defect in the file because it fails *silently and totally*.

**Fix — gate the animation on JS being present:**

```html
<!-- in <head>, before the stylesheet -->
<script>document.documentElement.classList.add('js');</script>
```
```css
.reveal { opacity: 1; transform: none; }          /* default: visible */
.js .reveal { opacity: 0; transform: translateY(24px); }
.js .reveal.visible { opacity: 1; transform: none; }
```

Belt and braces: add a `catch` around the observer setup so one throw cannot strand the page, and set a 3 s failsafe timer that adds `.visible` to anything still hidden.

---

### F-02 · Icon styling targets an element Lucide deletes **[verify]**
**Where:** script L40; CSS L477–481, L590–595, L755–759, L843–849, L997–1002, L1107–1117, L1187–1192
**Effort:** 1 h

Markup uses the icon font pattern: `<i data-lucide="mail"></i>`. CSS styles the `i`:

```css
.hero-meta-item i { color: var(--accent-orange); width: 18px; height: 18px; }  /* L477 */
.pillar-item i   { color: var(--accent-orange); width: 18px; height: 18px; }   /* L590 */
.round-list li i { … width: 16px; height: 16px; }                              /* L843 */
.exp-item i      { … width: 22px; height: 22px; }                              /* L997 */
.faq-item.open .faq-btn i { transform: rotate(45deg); }                        /* L1115 */
```

`lucide.createIcons()` (L1998) **replaces** each `<i>` node with an `<svg>` element, carrying over the original attributes. No rule in the file matches `svg`. Consequence, if confirmed: icons fall back to Lucide's intrinsic `width="24" height="24"` and inherit `currentColor` from the parent — white, not orange, and sized wrong — and the FAQ "+" no longer rotates to an "×" on open.

`<i>` selectors are dead weight either way, so this fix is correct regardless of the outcome.

**Fix:** make every icon rule tag-agnostic and pin the size to a custom property.

```css
/* add once */
.icon { color: var(--accent-orange); width: 18px; height: 18px; flex-shrink: 0; }

/* then, per component */
.hero-meta-item :is(i, svg.lucide) { … }
```
Cleaner: put `class="icon icon--sm"` on the `<i>` — Lucide copies `class` to the SVG, so sizing survives replacement and the CSS stops depending on element name.

**Verify first:** open DevTools, inspect the mail icon in the hero meta. `<svg class="lucide lucide-mail" width="24" …>` = confirmed broken. `<i>` = not broken, skip.

---

### F-03 · Unpinned, render-blocking, SRI-less CDN dependency
**Where:** L40
```html
<script src="https://unpkg.com/lucide@latest"></script>
```
**Effort:** 0.5 h

Three problems stacked:
- `@latest` is a **moving target**. Any upstream release can change the icon set, drop a name (`message-square-code` is already an unusual one), or change the replacement markup. Your visual design then breaks with no code change on your side.
- It is **render-blocking**: parsing of `<body>` halts until unpkg responds. A slow unpkg = a slow first paint, on a site whose entire hero is above the fold.
- No `integrity` hash — third-party script executes with full page privileges.

**Fix:** pin the exact version, self-host the file, defer it, and add an SRI hash.

```html
<script src="assets/js/lucide-0.468.0.min.js" defer></script>
```
If you keep the CDN, at minimum use an exact version and `integrity`.

---

### F-04 · Placeholder and internal-integration copy is shipped to users
**Where:** L1828–1830, L1933–1935, L1906–1911, L1975–1979, L1984–1988
**Effort:** 0.5 h

Rendered verbatim in production:

| Line | What the visitor reads |
|---|---|
| L1829 | *"**Integration Point:** Connect your official registration form / payment URL to `#regPortalBtn` when live."* |
| L1934 | *"**Backend Integration Point:** Connect this form's `submit` handler to your email/API endpoint before production launch."* |
| L1907–1910 | *"Official Event Email: [To be announced]"*, phone, socials, university link |
| L1975–1977 | *"Partner 01 / Reserved"* ×3 |
| L1985–1987 | *"LinkedIn (Soon)"*, *"Instagram (Soon)"*, *"X (Soon)"* |

For a hackathon, *contact details* are the second most-used element after registration. Four of them read "[To be announced]". Ship-blocking from a credibility standpoint even though nothing is technically broken.

**Fix:** delete the two integration notices entirely (they are developer notes, not UI). Replace contact placeholders with real values, or conditionally hide rows that have no data. Reserved partner slots should render nothing until a partner exists — the dashed boxes read as unfinished.

---

### F-05 · There is no registration funnel
**Where:** L1824–1830 (button), L2145–2152 (handler)
**Effort:** 0.5 h (once the URL exists)

```js
regBtn.addEventListener('click', () => {
  regNotice.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  regNotice.style.borderColor = 'var(--accent-orange)';   // flashes a border
  …
});
```

The primary CTA — repeated in the navbar (L1446), hero (L1500), and mobile menu (L1463) — leads to a button that animates a box saying "connect me later". The entire page is a funnel into a dead end.

**Fix:** point all four CTAs at the real registration URL with `target="_blank" rel="noopener"`. If the portal is not live, replace the button with a **date the portal opens** and an email-capture form — "notify me" converts; a fake button does not.

Also add `data-event="register_click"` on each CTA now so analytics exists the day it goes live (see F-24).

---

## 4. P1 — High priority

### F-06 · Asset payload is ~2.2 MB to render two small logos
**Where:** L1425, L1430, L1563, L1566, L1948–1950; assets on disk
**Effort:** 3 h

Measured on disk:

| File | Pixels | Size | Rendered at | Verdict |
|---|---|---|---|---|
| `new_logo.png` | 2172 × 724 | **885 KB** | 34 px tall (L252) | ~64× the pixels needed |
| `new_favicon.png` | 1536 × 1024 | **962 KB** | 16–32 px | ~1500× too large |
| `new_share_thumanel.png` | 1672 × 941 | **1,686 KB** | **never referenced** | dead weight, delete |
| `ICT-logo.jpeg` | 1080 × 572 | 93 KB | 44 px tall | ~25× |
| `MU_LOGO.png` | 666 × 221 | 42 KB | 30–44 px | acceptable |
| `og-image.jpg` | 1200 × 630 | 124 KB | social card only | correct |

First-load image budget (excluding the unused file and og): **≈ 2.2 MB**. Target for this page: **< 250 KB**.

A 34 px-tall logo at 2× DPR needs 68 px of height → ~204 × 68. That compresses to roughly **3 KB** as WebP. Same visual result, 300× smaller.

**Fix:**
1. Export each logo at 2× its largest rendered size (`new_logo` → 400 px wide max, MU/ICT → 96 px tall).
2. Serve AVIF with WebP/PNG fallback via `<picture>`.
3. Separate favicons: 32×32 PNG/ICO, 180×180 opaque `apple-touch-icon`, 512×512 for the manifest. A 1536×1024 transparent PNG as `apple-touch-icon` (L32) is wrong on both axes — iOS masks it and it must be opaque.
4. Delete `new_share_thumanel.png` (or use it instead of `og-image.jpg` if it is the intended card).
5. `ICT-logo.jpeg` is a JPEG at 1080 px for a 44 px slot, on white — JPEG artifacts on logo edges. Use PNG/SVG.

---

### F-07 · No intrinsic dimensions on `<img>` → layout shift
**Where:** L1425, L1430, L1563, L1566, L1948–1950
**Effort:** 0.5 h

No `<img>` in the document has `width`/`height`, and none has `loading="lazy"` or `decoding="async"`. The 885 KB nav logo reserves zero space until decoded, so the navbar and every element below it shift on load. This is the dominant CLS contributor and it will look particularly bad on a slow connection — exactly the conditions this page will be scanned in.

**Fix:** add intrinsic `width`/`height` to every `<img>` (CSS already constrains height, so aspect ratio is preserved). Add `loading="lazy" decoding="async"` to the below-the-fold logos (L1563, L1566, L1948–1950). Add `<link rel="preload" as="image" href="…logo" fetchpriority="high">` for the nav logo if it is the LCP element.

---

### F-08 · 73 KB uncacheable document; 1,374 lines of inline CSS
**Where:** L42–1416 (CSS), L1993–2229 (JS)
**Effort:** 4 h

Everything is in one file. Consequences:
- **No caching.** Every page view re-downloads 73 KB of CSS and JS that never change. With separate, hashed files, repeat visits transfer ~5 KB (HTML only).
- **No incremental parsing.** The browser cannot start on the body until 1,374 lines of CSS are parsed.
- **No tooling.** Nothing to lint, minify, or track in isolation.
- **Review cost.** Every future diff is inside a 2,231-line file.

**Fix:** split to `assets/css/styles.css` and `assets/js/main.js`, add a build step (Vite, or `esbuild` + `lightningcss`), emit hashed filenames, minify. For a site this size you do not need a framework — you need three files and a `package.json` with `dev`, `build`, `lint`.

Note: extracting CSS as a render-blocking `<link>` is the *right* trade here — it is a single page, the CSS is needed for first paint regardless, and cacheability across visits dominates.

---

### F-09 · Hero canvas animates forever, including off-screen
**Where:** L2176–2227
**Effort:** 1 h

```js
function drawHeroBg() {
  …                                   // redraws grid, 28 nodes, 378 pair distances
  if (!prefersReducedMotion) requestAnimationFrame(drawHeroBg);   // L2225 — never stops
}
```

Once the user scrolls to the About section the hero is entirely out of view, yet the loop keeps clearing and repainting a canvas, plus an O(n²) distance pass, every frame, for the life of the session. On a mid-range Android this is measurable battery drain and continuous main-thread work that competes with scroll smoothness. `prefers-reduced-motion` is respected (good) but has no bearing here.

**Fix:** stop the loop when the hero leaves the viewport and on tab hide.

```js
let rafId = null, running = false;
function start() { if (!running) { running = true; rafId = requestAnimationFrame(drawHeroBg); } }
function stop()  { running = false; if (rafId) cancelAnimationFrame(rafId); rafId = null; }
new IntersectionObserver(([e]) => e.isIntersecting ? start() : stop()).observe(canvas.parentElement);
document.addEventListener('visibilitychange', () => document.hidden ? stop() : start());
```
Then remove the self-referencing `requestAnimationFrame` at L2225 and let the wrapper drive it. Also consider `alpha: false` on `getContext('2d')` since the canvas is fully painted.

---

### F-10 · Canvas ignores device pixel ratio; nodes desync on resize
**Where:** L2179–2184, L2186–2192
**Effort:** 1 h

```js
w = canvas.width  = canvas.offsetWidth;    // CSS px, not device px
h = canvas.height = canvas.offsetHeight;
```
On any 2×/3× display the canvas is upscaled by the compositor → visibly soft grid lines and blurry dots. On a retina laptop this is the most noticeable visual flaw on the page.

Second bug: nodes are seeded once (L2186) using the *initial* dimensions. After `resizeCanvas()` the node coordinates are not rescaled or clamped, so a node at `x = 1400` in a window narrowed to 900 has `x > w`. The bounce logic at L2210 only flips `vx`; the node stays outside the visible area, so the constellation visibly "empties out" on the right and slowly refills. Resizing from desktop to mobile permanently degrades the effect.

**Fix:**
```js
const dpr = Math.min(window.devicePixelRatio || 1, 2);
canvas.width  = canvas.offsetWidth  * dpr;
canvas.height = canvas.offsetHeight * dpr;
ctx.setTransform(dpr, 0, 0, dpr, 0, 0);   // draw in CSS px
```
and in `resizeCanvas`, after recomputing `w`/`h`, clamp every node: `n.x = Math.min(Math.max(n.x, 0), w)`. Cap DPR at 2 to bound the fill cost.

---

### F-11 · Scroll listener reads layout on every event, no rAF throttle
**Where:** L2004–2023
**Effort:** 1 h

```js
window.addEventListener('scroll', updateNav, { passive: true });   // L2022
…
for (const sec of sections) {
  if (sec.offsetTop <= scrollPos) currentId = sec.id;              // L2014 — layout read ×8, per event
}
```
`offsetTop` forces a layout flush. On a trackpad or momentum scroll this fires 60+ times a second with 8 layout reads each, and then writes 8 `classList.toggle` calls — a read/write/read pattern that can thrash. It also silently mis-highlights: `sections` is derived from nav links (L2006–2007), so `#experience` and `#register` are not in the array — while the user is in that 2-section band (the *primary conversion area*, L1778–1834) the nav still claims they are on "Prizes".

**Fix:** cache each section's offset once, recompute on `resize`, and coalesce updates into one `requestAnimationFrame`.

```js
let offsets = [], ticking = false;
function measure() { offsets = sections.map(s => ({ id: s.id, top: s.offsetTop })); }
function onScroll() { if (!ticking) { ticking = true; requestAnimationFrame(() => { updateNav(); ticking = false; }); } }
window.addEventListener('scroll', onScroll, { passive: true });
window.addEventListener('resize', () => { measure(); onScroll(); });
measure();
```
Better: drive the active state from an `IntersectionObserver` with a `rootMargin` band and drop the scroll handler for navigation entirely.

---

### F-12 · FAQ `max-height` is computed once and goes stale
**Where:** L1119–1123 (CSS), L2137–2141 (JS)
**Effort:** 0.5 h

```js
body.style.maxHeight = body.scrollHeight + 'px';   // L2140 — frozen forever
```
`scrollHeight` is sampled at click time. Then:
- resizing the window narrower **reflows the answer taller** → content is clipped with no way to scroll it (`overflow: hidden`, L1121);
- a late webfont swap changes line count → same clip;
- any future dynamic content is truncated.

**Fix:** use the `grid-template-rows` technique, which needs no measurement and cannot go stale:

```css
.faq-body { display: grid; grid-template-rows: 0fr; transition: grid-template-rows .35s ease; }
.faq-body > div { overflow: hidden; }
.faq-item.open .faq-body { grid-template-rows: 1fr; }
```
Fallback if you must keep `max-height`: set it to a generous value (`scrollHeight + 200px`) or recompute on `resize` for the open item.

---

### F-13 · Missing canonical and zero structured data on an *event* page
**Where:** L10–28
**Effort:** 1 h

Present and correct: `description`, `og:type/site_name/url/title/description/image` with explicit dimensions and `og:image:alt`, `twitter:card=summary_large_image`. That is better than most.

Missing:
- **`<link rel="canonical" href="https://icthack.earth/">`** — nothing prevents `www.`, a Netlify preview domain, or a `?utm=` variant from being indexed as separate pages. For a site with one URL this is a 1-line fix with real ranking value.
- **`Event` JSON-LD.** This is a dated, prize-bearing, physically-located event — the single highest-leverage schema type available, and it unlocks Google's event rich results. All the data is already in the page.
- `og:locale`, `twitter:site`.

```html
<link rel="canonical" href="https://icthack.earth/">
<script type="application/ld+json">
{
  "@context": "https://schema.org",
  "@type": "Event",
  "name": "DevSprint Hackathon 2027",
  "startDate": "2027-02-19T09:00+05:30",
  "endDate": "2027-02-20T21:00+05:30",
  "eventAttendanceMode": "https://schema.org/OfflineEventAttendanceMode",
  "eventStatus": "https://schema.org/EventScheduled",
  "location": {
    "@type": "Place",
    "name": "Marwadi University",
    "address": { "@type": "PostalAddress", "addressLocality": "Rajkot", "addressRegion": "Gujarat", "addressCountry": "IN" }
  },
  "image": "https://icthack.earth/og-image.jpg",
  "description": "36-hour hackathon hosted by the Department of ICT, Marwadi University.",
  "organizer": { "@type": "Organization", "name": "Department of ICT, Marwadi University", "url": "https://icthack.earth/" },
  "offers": { "@type": "Offer", "price": "100", "priceCurrency": "INR", "availability": "https://schema.org/InStock" }
}
</script>
```
Validate at `search.google.com/test/rich-results` before shipping.

---

### F-14 · Mobile menu is keyboard-focusable while closed
**Where:** L339–362 (CSS), L1454–1464 (markup), L2026–2037 (JS)
**Effort:** 1.5 h

```css
.mobile-menu { opacity: 0; pointer-events: none; }   /* L353–354 */
```
`pointer-events: none` blocks the mouse. It does **not** remove links from the tab order. A keyboard or screen-reader user tabbing through the header enters a menu they cannot see — 9 invisible focus stops, and the focus ring renders off in a transparent panel. Below 1024 px the `.nav-links` list is `display: none` (L1385), so the mobile menu is the *only* nav — and it is unreachable in practice.

Also missing: `aria-controls` on the hamburger, `Escape` to close, close-on-outside-click, focus management on open/close, and any scroll lock. And `top: 65px` (L341) is hardcoded while the navbar is `padding: 14px` (L213) unscrolled → ~62 px, `10px` scrolled (L224) → ~54 px, so the panel sits 3–11 px away from the bar it belongs to.

**Fix:**
```html
<button … aria-expanded="false" aria-controls="mobileMenu">
<nav id="mobileMenu" class="mobile-menu" inert>
```
Toggle `inert` (or `hidden`) alongside `.open`, add an `Escape` handler that returns focus to the hamburger, close on `click` outside, and set `top` from `navbar.getBoundingClientRect().bottom` or use a CSS variable updated on scroll. A `<dialog>` with `showModal()` gives you Escape, focus trap, and backdrop for free if you want it to be bulletproof.

---

## 5. P2 — Medium priority

### F-15 · No skip link *(accessibility, WCAG 2.4.1)*
**Where:** L1418, `<main>` L1466
**Effort:** 0.25 h

There is a fixed navbar with 8 links and a logo block before `<main>`. Every keyboard user re-tabs through all of it on each page load.

```html
<a href="#main" class="skip-link">Skip to content</a>
```
```css
.skip-link { position: absolute; left: -9999px; }
.skip-link:focus { left: 16px; top: 16px; z-index: 200; background: var(--accent-orange); color: #111; padding: 12px 18px; }
```
Add `id="main"` to `<main>`.

### F-16 · Focus indicator removed on form inputs *(WCAG 2.4.7 / 1.4.11)*
**Where:** L1228–1231
**Effort:** 0.25 h

```css
.form-control:focus { outline: none; border-color: var(--accent-orange); }
```
The global `:focus-visible` ring (L86–89) is explicitly cancelled here and replaced with a 1 px border colour change — below the 2 px / 3:1 non-text contrast expectation, and invisible to users with low vision. Keep the ring:

```css
.form-control:focus-visible { outline: 2px solid var(--accent-orange); outline-offset: 2px; }
.form-control:focus { border-color: var(--accent-orange); }
```

### F-17 · Decorative/duplicated `alt` text
**Where:** L1425–1426, L1948–1950
**Effort:** 0.25 h

```html
<img src="new_logo.png" alt="DevSprint 2027 Logo">
<span>DEVsprint <span>2027</span></span>
```
A screen reader announces "DevSprint 2027 Logo, DEVsprint 2027" — the brand twice, with "image" implied. Since the text label carries the name, the image is decorative: `alt=""`. Same for the footer logo strip (L1948–1950), where the surrounding links already name each institution, and for the About-section logo boxes (L1563, L1566).

### F-18 · Contact form cannot be submitted anywhere
**Where:** L1914–1936, L2154–2173
**Effort:** 0.5 h structure + backend

Markup gaps, independent of the missing endpoint:
- **No `name` attribute** on any field — even with a working `action`, nothing would be posted. This is the detail that bites when someone "just adds Formspree".
- No `autocomplete="name" / "email"`, no `maxlength`, no `inputmode`.
- `novalidate` (L1914) disables native validation, so the JS regex (L2163) is the only check — and it is not anchored to length, allows consecutive dots, and provides no per-field error.
- Errors are announced via one shared `aria-live` div (L1932) but are not linked to fields with `aria-describedby`, and the invalid field is not marked.
- No spam mitigation planned (honeypot or Turnstile).

**Fix:** add `name`, `autocomplete`, `maxlength` to each input; wire `action` to a form service (Formspree/Netlify Forms) and keep the JS as progressive enhancement; on failure set `aria-invalid="true"` and `aria-describedby` on the offending field.

### F-19 · Repeated inline styles instead of classes
**Where:** L1634, L1729, L1798, L1888 (section backgrounds); ~20 `style="--delay: …"` instances (e.g. L1509, L1585, L1609)
**Effort:** 1 h

```html
<section id="tracks" style="background: var(--bg-surface); border-top: 1px solid var(--border-subtle); border-bottom: 1px solid var(--border-subtle);">
```
This exact string appears on four sections — while the fifth instance of the same visual treatment (`#prizes`… and `.highlights-section`, L640–645) is already a class. So the same design decision exists in two mechanisms, and you will change one and miss the other.

The `--delay` pattern (`style="--delay: 0.08s"`) is a reasonable technique but is applied by hand ~20 times with arbitrary 0.08 s steps. A single rule replaces all of them:

```css
.cards-grid-4 > *:nth-child(1) { --delay: 0s }
.cards-grid-4 > *:nth-child(2) { --delay: .08s }
…
```
**Fix:** add `.section--alt { background: var(--bg-surface); border-block: 1px solid var(--border-subtle); }` and replace all five inline blocks.

### F-20 · Event dates are hardcoded in 8 places
**Where:** L1512, L1524–1531, L1688, L1701, L1714, L1845, L1865, L1955, and JS L2040–2041
**Effort:** 2 h

`19–20 February 2027` and the round dates appear as literal strings across hero, timeline, FAQ, footer — plus twice as JS `Date` constants. If any date moves (R01 26 Jan, R02 9 Feb, R03 19–20 Feb), you must find and edit all of them, and any miss produces a site that contradicts itself.

**Fix:** a single `data/event.js` (or JSON) consumed at build time. If you stay framework-free, at minimum centralise in one JS object and hydrate `[data-date]` spans from it; keep the static text as the no-JS fallback.

### F-21 · No measurement or error visibility
**Where:** absent
**Effort:** 1 h

No analytics, no consent banner, no error monitoring. You therefore cannot answer "did anyone register", "how far do people scroll", or "is the form broken for a subset of users" — and F-05 (dead CTA) would go unnoticed for the entire campaign. Add a privacy-friendly, cookieless analytics tag (Plausible/Umami/Cloudflare Web Analytics) and click events on every CTA.

### F-22 · No security headers, no CSP
**Where:** deployment layer (absent — no `_headers`, `vercel.json`, or `.htaccess`)
**Effort:** 0.5 h

Static host defaults usually cover this, but it should be explicit and version-controlled:
`Content-Security-Policy` (start in report-only), `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy` (deny geolocation/camera/mic), `Strict-Transport-Security`. Combined with F-03, self-hosting Lucide removes your only third-party script origin and lets CSP be tight.

### F-23 · Countdown has no reduced-motion or zero-state fallback
**Where:** L2048–2077
**Effort:** 0.5 h
The countdown is correct (fixed-offset ISO parse, proper start/end states). Two gaps: `setInterval` at 1 Hz is never cleared (harmless, but a `visibilitychange` pause is free), and after 20 Feb 2027 the hero shows four zeros under "EVENT CONCLUDED" indefinitely. For a dated event, replace the block with a post-event state (recap/highlights link) rather than dead zeros. Screenshot and video content should also gain a reduced-motion alternative — the canvas is already handled.

### F-24 · Heading order and heading semantics
**Where:** L1582 (stat labels use `div`), L1735, L1802–1803
**Effort:** 0.5 h
The document outline is otherwise sound (one `h1`, `h2` per section, `h3` per card). Two nits: the stat cards' text (`.stat-label`, L1582) are `div`s inside a section with no heading of its own — the section has `aria-label` (L1578) but no `h2`; and `#register`'s "Participate" kicker + `h2` sit inside a `div` (L1802–1803) rather than establishing the section's heading at the top level. Low impact, but worth one pass.

---

## 6. P3 — Polish

| ID | Finding | Where | Effort |
|---|---|---|---|
| F-25 | `data-suffix=""` is set on four counters and never read — dead attribute | L1582–1594 | 0.1 h |
| F-26 | Brand casing is inconsistent: `DEVsprint` in UI, `DevSprint` in `<title>`/OG/body copy, `DEVsprint 2027` in `alt` | L1426, L1479 vs L7, L12 | 0.25 h |
| F-27 | No `site.webmanifest` / PWA meta (`apple-mobile-web-app-*`), no `favicon.ico` fallback for old clients | head | 0.5 h |
| F-28 | No print stylesheet — event pages get printed/saved as PDF by coordinators | L42–1416 | 0.5 h |
| F-29 | `-webkit-font-smoothing: antialiased` only; no `text-rendering` / `font-display` consideration for the Google Fonts request (already `swap`, fine) | L72 | 0.1 h |
| F-30 | No `<noscript>` message for the FAQ/countdown; with F-01 fixed, content is readable but interactive bits silently do nothing | head | 0.25 h |
| F-31 | `.hero { min-height: 100svh }` + 120 px top padding puts the countdown box below the fold on landscape phones | L374–379 | 0.5 h |
| F-32 | `og:image` is cached aggressively by social scrapers; changing the card later needs a new filename (e.g. `og-image-v2.jpg`) | L16 | — |
| F-33 | FAQ bodies are not linked to their buttons (`aria-controls` + `role="region"`) | L1843–1882 | 0.5 h |
| F-34 | `body { overflow-x: hidden }` masks any real overflow bug rather than fixing it; remove after auditing at 320 px | L76 | 0.5 h |
| F-35 | No 404 page; static hosts will show a default that does not match the brand | deploy | 0.5 h |

---

## 7. Structural / maintainability assessment

**What is working, and should be preserved:**

- The `:root` token set (L43–59) is real design-system work — colours, fonts, three radii, one shared `--transition` curve. Keep it and extend it.
- Single IIFE with `'use strict'`, no globals leaked, `passive: true` on scroll, `IntersectionObserver` instead of scroll math for reveals, `unobserve` after firing. This is competent.
- `prefers-reduced-motion` handled in both CSS (L1411–1415) and JS (L2083–2088) — including skipping the canvas animation. Rare and correct.
- Consistent 13-section narrative with numbered comments; easy to navigate.

**What is costing you:**

| Issue | Scale | Consequence |
|---|---|---|
| One 2,231-line file | CSS 1,374 + JS 236 lines inline | no caching, no tooling, review-hostile |
| Hand-written repetition | 4 domains, 6 tracks, 8 experience items, 10 FAQs, 3 rounds, 4 stats ≈ **28 blocks** | content edits are copy-paste; one typo in one card is invisible |
| Two mechanisms for one style | `.highlights-section` class vs 4× inline `style` | divergence (already happened) |
| 8 locations for dates | hero, timeline, FAQ ×2, footer, JS ×2 | contradictory dates after any schedule change |
| No build, no lint, no CI | — | no guard against F-01/F-02 class regressions |

**Recommended target structure** (no framework required):

```
/
├── index.html                      ← hand-authored shell + content
├── assets/
│   ├── css/styles.css
│   ├── js/main.js
│   ├── js/lucide-<pinned>.min.js
│   └── img/  logo-400.webp, logo-400.png, mu-logo-96.webp, ict-logo-96.webp,
│             favicon-32.png, apple-touch-icon-180.png, icon-512.png, og-image.jpg
├── docs/frontend-analysis.md
├── robots.txt · sitemap.xml · site.webmanifest
├── _headers                        ← CSP + security headers
└── package.json                    ← dev / build / lint / optimize:img
```

If content churn is expected (dates, sponsors, tracks, prizes), go one step further and template with **Eleventy** — any static host runs it, and the 28 duplicated blocks collapse into 5 data arrays + 5 loops. That converts "edit 8 date strings" into "edit one object".

**Tooling to add:** `html-validate`, `stylelint` (`stylelint-config-standard`), `eslint` (`no-undef`, `no-unused-vars`), `prettier`, `sharp` or `squoosh-cli` for an `optimize:img` script, and **Lighthouse CI** in GitHub Actions with budgets (`LCP < 2500 ms`, `CLS < 0.1`, total image bytes `< 250 KB`). The budget is what stops F-06 from recurring when someone drops in a 4 MB sponsor PNG.

---

## 8. Remediation plan

| Phase | Items | Outcome | Est. |
|---|---|---|---|
| **0 — Ship blockers** | F-01, F-02, F-03, F-04, F-05 | Page works without JS, icons correct, dependency pinned, no internal notes visible, registration path real | **1 day** |
| **1 — Performance** | F-06, F-07, F-08, F-09, F-10 | Image payload 2.2 MB → < 250 KB, CLS ≈ 0, hero canvas cheap, retina-crisp | **1 day** |
| **2 — Accessibility & SEO** | F-11 → F-18, F-13 | WCAG AA on the audit points, canonical + Event schema live | **1.5 days** |
| **3 — Structure & guardrails** | F-19 → F-24, §7 tooling, CI budgets | Split assets, single source of truth for dates, regression protection | **2–3 days** |
| **4 — Polish** | §6 table | Finished product | **1 day** |

**Total to a defensible public launch: ~2.5 days.** Phases 0–1 get you 90% of the real-world benefit; everything after is risk reduction and professionalism.

**If you only have four hours:** do F-01, F-05, F-06 (nav logo + favicon only), and F-04. Those four convert "embarrassing if a student opens it" into "respectable".

---

## 9. What I did not verify

Stated plainly so nothing here is over-trusted:

- **No browser was run.** Layout, z-index stacking, hover states, and the actual rendered icon markup (F-02) are unconfirmed. F-02 is reasoning from Lucide's documented replacement behaviour — reproduce it in DevTools first.
- **No Lighthouse/axe/WebPageTest run.** All performance and accessibility statements come from source and file measurements, not a score.
- **No cross-device testing** (iOS Safari, Samsung Internet, Firefox, 320 px–3440 px).
- **No W3C validator pass.** Markup was read, not validated; a validator may surface nesting errors I did not spot.
- **No network throttling measurement.** The 2.2 MB figure is raw transfer size, not time-to-LCP.
- **No analytics or real-user data** exists to confirm which sections are actually reached.
- **No backend/registration research** — whether `icthack.earth` is live, which host serves it, or where the portal will point is outside this repository.

Confirm F-02, then start Phase 0. Everything in Phases 0–1 is low-risk and self-contained.

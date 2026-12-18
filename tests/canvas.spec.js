import { test, expect } from '@playwright/test';

test('canvas backs the device pixel ratio', async ({ browser }) => {
  // Desktop project runs at DPR 1; emulate a retina display explicitly.
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 2 });
  const page = await ctx.newPage();
  await page.goto('/');
  const ratio = await page.locator('#hero-canvas').evaluate(c => c.width / c.getBoundingClientRect().width);
  expect(ratio).toBeGreaterThan(1.9);
  await ctx.close();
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

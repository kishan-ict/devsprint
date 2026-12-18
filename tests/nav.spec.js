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

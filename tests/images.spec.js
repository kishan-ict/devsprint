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

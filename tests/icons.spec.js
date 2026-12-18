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

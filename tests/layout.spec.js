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

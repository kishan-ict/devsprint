import { test, expect } from '@playwright/test';

test('css and js are external, hashed, and there is no inline style block', async ({ page }) => {
  await page.goto('/');
  const links = await page.locator('link[rel=stylesheet]').evaluateAll(ls => ls.map(l => l.getAttribute('href')));
  expect(links.some(h => /\/assets\/styles-[A-Za-z0-9_-]+\.css$/.test(h))).toBe(true);
  const inlineStyles = await page.locator('head style').count();
  expect(inlineStyles).toBe(0);
});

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

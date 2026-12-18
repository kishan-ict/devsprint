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
  expect(names.filter(Boolean).length).toBeGreaterThanOrEqual(4);
  await expect(page.locator('#cEmail')).toHaveAttribute('autocomplete', 'email');
});

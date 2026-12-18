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

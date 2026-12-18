import { test, expect } from '@playwright/test';

test('canonical and event schema are present and valid', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('link[rel=canonical]')).toHaveAttribute('href', 'https://icthack.earth/');
  const raw = await page.locator('script[type="application/ld+json"]').first().textContent();
  const data = JSON.parse(raw);
  expect(data['@type']).toBe('Event');
  expect(data.startDate).toBe('2027-02-19T09:00+05:30');
  expect(data.endDate).toBe('2027-02-20T21:00+05:30');
  expect(data.location.name).toBe('Marwadi University');
});

test('social card and manifest are declared', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('meta[property="og:image"]')).toHaveAttribute('content', /og-image\.jpg$/);
  await expect(page.locator('link[rel=manifest]')).toHaveCount(1);
});

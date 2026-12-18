import { test, expect } from '@playwright/test';

test('countdown replaces the four zeros with a concluded state after the event ends', async ({ page }) => {
  await page.clock.install({ time: new Date('2027-02-21T00:00:00+05:30') });
  await page.goto('/');
  const gridText = await page.locator('#cdGrid').innerText();
  expect(gridText).toMatch(/concluded/i);
  expect(gridText).not.toMatch(/Days/);
});

test('countdown stops ticking while hidden and resumes when visible', async ({ page }) => {
  await page.clock.install({ time: new Date('2027-02-01T10:00:00+05:30') });
  await page.goto('/');
  const secs = page.locator('#cdSecs');
  const before = await secs.textContent();

  await page.evaluate(() => {
    Object.defineProperty(document, 'hidden', { configurable: true, get: () => true });
    document.dispatchEvent(new Event('visibilitychange'));
  });
  await page.clock.runFor(5000);
  expect(await secs.textContent()).toBe(before);

  await page.evaluate(() => {
    Object.defineProperty(document, 'hidden', { configurable: true, get: () => false });
    document.dispatchEvent(new Event('visibilitychange'));
  });
  await page.clock.runFor(1000);
  expect(await secs.textContent()).not.toBe(before);
});

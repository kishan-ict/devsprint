import { test, expect } from '@playwright/test';

test.use({ viewport: { width: 390, height: 844 } });

test('closed menu is not reachable by keyboard', async ({ page }) => {
  await page.goto('/');
  const menu = page.locator('#mobileMenu');
  expect(await menu.evaluate(el => el.hasAttribute('inert') || el.hidden)).toBe(true);
});

test('escape closes the menu and restores focus', async ({ page }) => {
  await page.goto('/');
  await page.locator('#hamburger').click();
  await expect(page.locator('#mobileMenu')).toBeVisible();
  expect(await page.locator('#mobileMenu').evaluate(el => el.hasAttribute('inert'))).toBe(false);
  await page.keyboard.press('Escape');
  await expect(page.locator('#mobileMenu')).not.toBeVisible();
  expect(await page.evaluate(() => document.activeElement.id)).toBe('hamburger');
});

test('menu sits flush under the navbar', async ({ page }) => {
  await page.goto('/');
  await page.locator('#hamburger').click();
  const [nav, menu] = await Promise.all([
    page.locator('#navbar').evaluate(el => el.getBoundingClientRect().bottom),
    page.locator('#mobileMenu').evaluate(el => el.getBoundingClientRect().top),
  ]);
  expect(Math.abs(menu - nav)).toBeLessThan(2);
});

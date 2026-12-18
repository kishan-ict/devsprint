import { test, expect } from '@playwright/test';

test('open answer stays fully visible after the window narrows', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto('/');
  const item = page.locator('.faq-item').nth(5);
  await item.locator('.faq-btn').click();
  await page.waitForTimeout(400);
  await page.setViewportSize({ width: 380, height: 800 });
  await page.waitForTimeout(400);
  const clipped = await item.locator('.faq-body-inner').evaluate((el) => {
    const body = el.parentElement;
    return el.scrollHeight > body.getBoundingClientRect().height + 1;
  });
  expect(clipped).toBe(false);
});

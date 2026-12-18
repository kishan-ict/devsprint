// tests/smoke.spec.js
import { test, expect } from '@playwright/test';

test('page renders the event identity', async ({ page }) => {
  await page.goto('/');
  await expect(page).toHaveTitle(/DevSprint Hackathon 2027/);
  await expect(page.locator('h1')).toContainText('2027');
  await expect(page.locator('#register')).toBeVisible();
});

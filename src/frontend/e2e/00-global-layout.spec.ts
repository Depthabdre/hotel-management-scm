import { test, expect } from '@playwright/test';
import { loginAs, dismissTourIfVisible } from './helpers/auth';

test.describe('Module 0: Global Layout, Theme & Language', () => {
  test.beforeEach(async ({ page }) => {
    await loginAs(page, 'manager');
  });

  test('should toggle dark mode and light mode via header theme selector', async ({ page }) => {
    await page.goto('/en/dashboard');
    await dismissTourIfVisible(page);

    // Locate theme toggle trigger
    const themeBtn = page.locator('[data-tour="header-theme"] button').or(page.locator('button[aria-label*="Toggle theme"]')).first();
    await expect(themeBtn).toBeVisible();

    // Switch to Dark Mode
    await themeBtn.click();
    await page.waitForTimeout(300);
    const darkOption = page.locator('[role="menuitem"]:has-text("Dark")').or(page.locator('text=Dark')).first();
    await darkOption.click({ force: true });

    // Verify HTML has 'dark' class
    await expect(page.locator('html')).toHaveClass(/dark/, { timeout: 5000 });

    // Wait for dropdown to close
    await page.waitForTimeout(500);

    // Switch back to Light Mode
    await themeBtn.click();
    await page.waitForTimeout(300);
    const lightOption = page.locator('[role="menuitem"]:has-text("Light")').or(page.locator('text=Light')).first();
    await lightOption.click({ force: true });

    // Verify HTML does not have 'dark' class
    await expect(page.locator('html')).not.toHaveClass(/dark/, { timeout: 5000 });
  });

  test('should switch language between English and Amharic', async ({ page }) => {
    await page.goto('/en/dashboard');
    await dismissTourIfVisible(page);

    // Locate language switcher
    const langBtn = page.locator('[data-tour="header-language"] button').or(page.locator('button[aria-label="Select Language"]')).first();
    await expect(langBtn).toBeVisible();

    // Switch to Amharic
    await langBtn.click();
    const amharicOption = page.locator('text=አማርኛ').first();
    await amharicOption.click();

    // Verify URL updates to /am/
    await expect(page).toHaveURL(/\/am\//);

    // Switch back to English
    const langBtnAm = page.locator('[data-tour="header-language"] button').or(page.locator('button[aria-label="Select Language"]')).first();
    await langBtnAm.click();
    const englishOption = page.locator('text=English').first();
    await englishOption.click();

    // Verify URL updates back to /en/
    await expect(page).toHaveURL(/\/en\//);
  });

  test('should open Command Palette via shortcut/button and navigate to Housekeeping', async ({ page }) => {
    await page.goto('/en/dashboard');
    await dismissTourIfVisible(page);

    // Trigger Command Palette via header search button or Meta+K
    const searchBtn = page.locator('button:has-text("Search... ⌘ K")').or(page.locator('[data-tour="header-search"]')).first();
    if (await searchBtn.isVisible({ timeout: 3000 })) {
      await searchBtn.click();
    } else {
      await page.keyboard.press('Meta+k');
    }

    // Verify Command Palette Dialog is open
    const cmdkInput = page.locator('input[placeholder*="search"]').or(page.locator('[cmdk-input]')).first();
    await expect(cmdkInput).toBeVisible({ timeout: 5000 });

    // Type query
    await cmdkInput.fill('Housekeeping');
    await page.waitForTimeout(300);

    // Select Housekeeping option
    const item = page.locator('[cmdk-item]').filter({ hasText: /Housekeeping/i }).first();
    if (await item.isVisible()) {
      await item.click();
    } else {
      await page.keyboard.press('Enter');
    }

    // Verify navigated to /en/housekeeping
    await expect(page).toHaveURL(/\/housekeeping/, { timeout: 8000 });
  });
});

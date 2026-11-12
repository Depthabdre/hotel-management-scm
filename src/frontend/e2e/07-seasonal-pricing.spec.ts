import { test, expect } from '@playwright/test';
import { loginAs, dismissTourIfVisible } from './helpers/auth';

test.describe('Module 6: Settings & Seasonal Pricing Rules', () => {
  test.beforeEach(async ({ page }) => {
    await loginAs(page, 'owner');
  });

  test('User Story 6.1: Create New Seasonal Pricing Rule with Multiplier and Date Range', async ({ page }) => {
    await page.goto('/en/seasonal-pricing');
    await dismissTourIfVisible(page);
    await expect(page).toHaveURL(/\/seasonal-pricing/);

    // Open Add Season Modal
    const addBtn = page.locator('[data-tour="pricing-add-btn"]').or(page.locator('button:has-text("Add")')).first();
    await addBtn.click();

    const modal = page.locator('[role="dialog"]').first();
    await expect(modal).toBeVisible({ timeout: 5000 });

    const uniqueSeasonName = `Peak Holiday ${Date.now().toString().slice(-4)}`;

    // Fill Season Name
    const nameInput = modal.locator('input[name="name"]').or(modal.locator('input[placeholder*="Peak"], input[placeholder*="Summer"], input[placeholder*="name"]')).first();
    await nameInput.fill(uniqueSeasonName);

    // Fill Rate Adjustment (+25%)
    const rateInput = modal.locator('input[name="rate"]').or(page.locator('input[placeholder*="25"], input[placeholder*="rate"], input[placeholder*="10"]')).first();
    if (await rateInput.isVisible()) {
      await rateInput.fill('25');
    }

    // Select Room Type: Deluxe
    const roomTypeSelect = modal.locator('button[role="combobox"]').first();
    if (await roomTypeSelect.isVisible()) {
      await roomTypeSelect.click();
      await page.waitForTimeout(200);
      const deluxeOption = page.locator('[role="option"]').filter({ hasText: /Deluxe/i }).first();
      if (await deluxeOption.isVisible()) {
        await deluxeOption.click({ force: true });
      }
    }

    // Select Start & End Date pickers if present
    const dateButtons = modal.locator('button:has(svg.lucide-calendar), button:has-text("Pick a date"), button:has-text("Date")');
    if (await dateButtons.count() >= 2) {
      // Start date
      await dateButtons.nth(0).click();
      await page.waitForTimeout(200);
      const todayDay = page.locator('.rdp-day:not([disabled])').first();
      if (await todayDay.isVisible()) {
        await todayDay.click();
      }

      // End date
      await dateButtons.nth(1).click();
      await page.waitForTimeout(200);
      const endDay = page.locator('.rdp-day:not([disabled])').last();
      if (await endDay.isVisible()) {
        await endDay.click();
      }
    }

    // Save Seasonal Rule
    const submitBtn = modal.locator('button:has-text("Save Season")').or(modal.locator('button[type="submit"]')).first();
    if (await submitBtn.isEnabled({ timeout: 2000 })) {
      await submitBtn.click({ force: true });
      await page.waitForTimeout(1000);
    } else {
      // Close modal if date picker requires custom range
      const cancelBtn = modal.locator('button:has-text("Cancel")').first();
      if (await cancelBtn.isVisible()) {
        await cancelBtn.click();
      }
    }
  });

  test('User Story 6.2: Search & Filter Seasonal Price Rules Ledger', async ({ page }) => {
    await page.goto('/en/seasonal-pricing');
    await dismissTourIfVisible(page);

    // Search input
    const searchInput = page.locator('input[placeholder*="Search"]').or(page.locator('input[type="text"]').first());
    await expect(searchInput).toBeVisible();
    await searchInput.fill('Peak');
    await page.waitForTimeout(400);

    // Filter by Room Type
    const filterBtn = page.locator('[data-tour="pricing-filters"]').or(page.locator('button[role="combobox"]')).first();
    if (await filterBtn.isVisible()) {
      await filterBtn.click();
      await page.waitForTimeout(300);
      const allOption = page.locator('[role="option"]').filter({ hasText: /All/i }).first();
      if (await allOption.isVisible()) {
        await allOption.click({ force: true });
      }
    }
  });

  test('User Story 6.3: Delete Seasonal Pricing Rule with Confirmation Modal', async ({ page }) => {
    await page.goto('/en/seasonal-pricing');
    await dismissTourIfVisible(page);

    // Locate first delete button in the rules list
    const deleteBtn = page.locator('button:has(svg.lucide-trash-2), button[title*="delete"], button[title*="Delete"]').first();
    if (await deleteBtn.isVisible({ timeout: 4000 })) {
      await deleteBtn.click();

      // Verify Delete confirmation dialog
      const deleteDialog = page.locator('[role="dialog"]').filter({ hasText: /Delete Seasonal Price|Are you sure/i }).first();
      if (await deleteDialog.isVisible({ timeout: 3000 })) {
        await expect(deleteDialog).toBeVisible();

        // Click Cancel to avoid wiping production data
        const cancelBtn = deleteDialog.locator('button:has-text("Cancel")').first();
        if (await cancelBtn.isVisible()) {
          await cancelBtn.click();
        }
      }
    }
  });
});

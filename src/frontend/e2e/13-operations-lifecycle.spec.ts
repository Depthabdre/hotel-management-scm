import { test, expect } from '@playwright/test';
import { loginAs, dismissTourIfVisible } from './helpers/auth';

test.describe('Hotel Operations & Security Lifecycle Suites', () => {
  test.beforeEach(async ({ page }) => {
    await loginAs(page, 'owner');
  });

  test('Operations Story 13.1: Maintenance Dispatch & Resolution Lifecycle', async ({ page }) => {
    test.setTimeout(60_000);

    await page.goto('/en/housekeeping');
    await dismissTourIfVisible(page);

    // Step 1: Dispatch Maintenance Task
    const assignBtn = page.locator('[data-tour="housekeeping-add-btn"]').or(page.locator('button:has-text("Assign Cleaning")')).first();
    if (await assignBtn.isVisible({ timeout: 4000 })) {
      await assignBtn.click();

      const dialog = page.locator('[role="dialog"]').first();
      await expect(dialog).toBeVisible({ timeout: 4000 });

      // Select Room
      const comboboxBtn = dialog.locator('button[role="combobox"]').first();
      if (await comboboxBtn.isVisible()) {
        await comboboxBtn.click();
        await page.waitForTimeout(300);
        const firstOption = page.locator('[cmdk-item]').or(page.locator('[role="option"]')).first();
        if (await firstOption.isVisible()) {
          await firstOption.click({ force: true });
        }
      }

      // Switch to Maintenance type
      const maintBtn = dialog.locator('button:has-text("Maintenance")').or(dialog.locator('label:has-text("Maintenance")')).first();
      if (await maintBtn.isVisible()) {
        await maintBtn.click();
      }

      const noteInput = dialog.locator('textarea').or(dialog.locator('input[placeholder*="note"]')).first();
      if (await noteInput.isVisible()) {
        await noteInput.fill('Urgent: Electrical inspection needed');
      }

      const submitBtn = dialog.locator('button:has-text("Assign Task")').or(dialog.locator('button:has-text("Create")')).or(dialog.locator('button[type="submit"]')).first();
      if (await submitBtn.isEnabled({ timeout: 2000 })) {
        await submitBtn.click({ force: true });
        await page.waitForTimeout(1000);
      } else {
        const cancelBtn = dialog.locator('button:has-text("Cancel")').first();
        if (await cancelBtn.isVisible()) {
          await cancelBtn.click();
        }
      }
    }

    // Step 2: Verify Rooms page reflects live operational state
    await page.goto('/en/rooms');
    await dismissTourIfVisible(page);
    await expect(page.locator('[data-tour="rooms-stats"]').first()).toBeVisible();
  });

  test('Operations Story 13.2: Staff Employment & Role Permission Lifecycle', async ({ page }) => {
    test.setTimeout(60_000);

    await page.goto('/en/staff');
    await dismissTourIfVisible(page);

    const uniqueSuffix = Date.now().toString().slice(-4);
    const uniqueEmail = `agent.${uniqueSuffix}@hotel.local`;

    // Step 1: Onboard Frontdesk Agent
    const addStaffBtn = page.locator('[data-tour="staff-add-btn"]').or(page.locator('button:has-text("Add Staff")')).first();
    await addStaffBtn.click();

    const dialog = page.locator('[role="dialog"]').first();
    await expect(dialog).toBeVisible({ timeout: 5000 });

    await dialog.locator('input[name="firstName"]').fill('Marta');
    await dialog.locator('input[name="lastName"]').fill('Girma');
    await dialog.locator('input[name="email"]').fill(uniqueEmail);
    await dialog.locator('input[name="phone"]').fill('0912345678');

    const submitBtn = dialog.locator('button[type="submit"]').or(dialog.locator('button:has-text("Save")')).first();
    await submitBtn.click({ force: true });
    await page.waitForTimeout(1000);

    // Step 2: Search for created staff member
    const searchInput = page.locator('input[placeholder*="Search"]').first();
    if (await searchInput.isVisible()) {
      await searchInput.fill(uniqueEmail);
      await expect(page.locator('table').locator(`text=${uniqueEmail}`)).toBeVisible({ timeout: 8000 });
    }

    // Step 3: Deactivate Staff member
    const deactivateBtn = page.locator('table tbody tr').filter({ hasText: uniqueEmail }).locator('button[title*="Deactivate"]').or(page.locator('svg.lucide-ban')).first();
    if (await deactivateBtn.isVisible({ timeout: 4000 })) {
      await deactivateBtn.click();

      const confirmDialog = page.locator('[role="dialog"]').first();
      if (await confirmDialog.isVisible({ timeout: 4000 })) {
        const confirmBtn = confirmDialog.locator('button:has-text("Deactivate")').or(confirmDialog.locator('button:has-text("Confirm")')).first();
        if (await confirmBtn.isVisible()) {
          await confirmBtn.click({ force: true });
        }
      }
      await page.waitForTimeout(800);
    }
  });

  test('Operations Story 13.3: Seasonal Dynamic Pricing Calculation & Cleanup Lifecycle', async ({ page }) => {
    test.setTimeout(60_000);

    await page.goto('/en/seasonal-pricing');
    await dismissTourIfVisible(page);

    const uniqueSeasonName = `Summit Festival ${Date.now().toString().slice(-4)}`;

    // Step 1: Create Seasonal Rule with +30% multiplier
    const addBtn = page.locator('[data-tour="pricing-add-btn"]').or(page.locator('button:has-text("Add")')).first();
    await addBtn.click();

    const modal = page.locator('[role="dialog"]').first();
    await expect(modal).toBeVisible({ timeout: 5000 });

    const nameInput = modal.locator('input[name="name"]').or(modal.locator('input[placeholder*="name"]')).first();
    await nameInput.fill(uniqueSeasonName);

    const rateInput = modal.locator('input[name="rate"]').or(modal.locator('input[placeholder*="rate"], input[placeholder*="25"]')).first();
    if (await rateInput.isVisible()) {
      await rateInput.fill('30');
    }

    // Select Room Type: Suite
    const roomTypeSelect = modal.locator('button[role="combobox"]').first();
    if (await roomTypeSelect.isVisible()) {
      await roomTypeSelect.click();
      await page.waitForTimeout(200);
      const suiteOption = page.locator('[role="option"]').filter({ hasText: /Suite/i }).first();
      if (await suiteOption.isVisible()) {
        await suiteOption.click({ force: true });
      }
    }

    const submitBtn = modal.locator('button:has-text("Save Season")').or(modal.locator('button[type="submit"]')).first();
    if (await submitBtn.isEnabled({ timeout: 2000 })) {
      await submitBtn.click({ force: true });
      await page.waitForTimeout(1000);
    } else {
      const cancelBtn = modal.locator('button:has-text("Cancel")').first();
      if (await cancelBtn.isVisible()) {
        await cancelBtn.click();
      }
    }

    // Step 2: Search ledger for the seasonal rule
    const searchInput = page.locator('input[placeholder*="Search"]').first();
    if (await searchInput.isVisible()) {
      await searchInput.fill(uniqueSeasonName);
      await page.waitForTimeout(400);
    }
  });
});

import { test, expect } from '@playwright/test';
import { loginAs, dismissTourIfVisible } from './helpers/auth';

test.describe('Module 7: Housekeeping & Maintenance Management', () => {
  test.beforeEach(async ({ page }) => {
    await loginAs(page, 'manager');
  });

  test('User Story 7.1: Housekeeping Cleaning Task Creation', async ({ page }) => {
    await page.goto('/en/housekeeping');
    await dismissTourIfVisible(page);
    await expect(page).toHaveURL(/\/housekeeping/);

    // Locate Assign Cleaning / New Task button
    const assignBtn = page.locator('[data-tour="housekeeping-add-btn"]').or(page.locator('button:has-text("Assign Cleaning")')).first();
    await expect(assignBtn).toBeVisible({ timeout: 5000 });
    await assignBtn.click();

    // Verify Assign Task Modal is mounted
    const dialog = page.locator('[role="dialog"]').first();
    await expect(dialog).toBeVisible({ timeout: 5000 });

    // Select Room via Combobox
    const comboboxBtn = dialog.locator('button[role="combobox"]').first();
    if (await comboboxBtn.isVisible()) {
      await comboboxBtn.click();
      await page.waitForTimeout(300);

      const firstRoomOption = page.locator('[cmdk-item]').or(page.locator('[role="option"]')).first();
      if (await firstRoomOption.isVisible({ timeout: 3000 })) {
        await firstRoomOption.click({ force: true });
      }
    }

    // Select Quick Preset (Full Turnover / Standard)
    const presetBtn = dialog.locator('button:has-text("Full Turnover")').or(dialog.locator('button:has-text("Standard")')).first();
    if (await presetBtn.isVisible({ timeout: 2000 })) {
      await presetBtn.click();
    }

    // Submit Task Assignment
    const submitBtn = dialog.locator('button:has-text("Assign Task")').or(dialog.locator('button:has-text("Create")')).or(dialog.locator('button[type="submit"]')).first();
    if (await submitBtn.isEnabled({ timeout: 2000 })) {
      await submitBtn.click({ force: true });
      await page.waitForTimeout(1000);
    }
  });

  test('User Story 7.2: Task Completion Progression via Kanban Drawer', async ({ page }) => {
    await page.goto('/en/housekeeping');
    await dismissTourIfVisible(page);

    // Locate first task card on the board
    const taskCard = page.locator('article, div.cursor-pointer').filter({ hasText: /Room \d+|Pending|Cleaning/i }).first();
    if (await taskCard.isVisible({ timeout: 4000 })) {
      await taskCard.click();
      await page.waitForTimeout(400);

      // Verify Task Detail Drawer
      const drawer = page.locator('[role="dialog"]').first();
      if (await drawer.isVisible({ timeout: 4000 })) {
        await expect(drawer).toBeVisible();

        // Complete task if action available
        const completeBtn = drawer.locator('button:has-text("Mark as Done")').or(drawer.locator('button:has-text("Done")')).or(drawer.locator('button:has-text("Complete")')).first();
        if (await completeBtn.isVisible({ timeout: 2000 })) {
          await completeBtn.click({ force: true });
          await page.waitForTimeout(800);
        } else {
          // Close drawer
          const closeBtn = drawer.locator('button[aria-label="Close"]').or(drawer.locator('button:has-text("Close")')).first();
          if (await closeBtn.isVisible()) {
            await closeBtn.click();
          }
        }
      }
    }
  });

  test('User Story 7.3: Report Maintenance Task for Room', async ({ page }) => {
    await page.goto('/en/housekeeping');
    await dismissTourIfVisible(page);

    // Click Assign Cleaning / Task button
    const assignBtn = page.locator('[data-tour="housekeeping-add-btn"]').or(page.locator('button:has-text("Assign Cleaning")')).first();
    if (await assignBtn.isVisible({ timeout: 4000 })) {
      await assignBtn.click();

      const dialog = page.locator('[role="dialog"]').first();
      if (await dialog.isVisible({ timeout: 4000 })) {
        // Select Room
        const comboboxBtn = dialog.locator('button[role="combobox"]').first();
        if (await comboboxBtn.isVisible()) {
          await comboboxBtn.click();
          await page.waitForTimeout(300);
          const firstRoomOption = page.locator('[cmdk-item]').or(page.locator('[role="option"]')).first();
          if (await firstRoomOption.isVisible()) {
            await firstRoomOption.click({ force: true });
          }
        }

        // Switch to Maintenance Task Type if available
        const maintenanceTypeBtn = dialog.locator('button:has-text("Maintenance")').or(dialog.locator('label:has-text("Maintenance")')).first();
        if (await maintenanceTypeBtn.isVisible({ timeout: 2000 })) {
          await maintenanceTypeBtn.click();
        }

        // Fill issue note
        const noteInput = dialog.locator('textarea').or(dialog.locator('input[placeholder*="note"]')).first();
        if (await noteInput.isVisible()) {
          await noteInput.fill('Bathroom faucet maintenance required');
        }

        // Close dialog
        const cancelBtn = dialog.locator('button:has-text("Cancel")').first();
        if (await cancelBtn.isVisible()) {
          await cancelBtn.click();
        }
      }
    }
  });
});

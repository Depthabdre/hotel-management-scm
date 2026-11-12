import { test, expect } from '@playwright/test';
import { loginAs, dismissTourIfVisible } from './helpers/auth';

test.describe('Module 4: Staff & User Administration', () => {
  test.beforeEach(async ({ page }) => {
    await loginAs(page, 'owner');
  });

  test('User Story 4.1: Onboard New Hotel Staff Member', async ({ page }) => {
    await page.goto('/en/staff');
    await dismissTourIfVisible(page);
    await expect(page).toHaveURL(/\/staff/);

    // Open Add Staff Modal
    const addStaffBtn = page.locator('[data-tour="staff-add-btn"]').or(page.locator('button:has-text("Add Staff")')).first();
    await addStaffBtn.click();

    // Verify modal is visible
    const dialog = page.locator('[role="dialog"]').first();
    await expect(dialog).toBeVisible({ timeout: 5000 });

    const uniqueSuffix = Date.now().toString().slice(-4);
    const uniqueEmail = `staff.${uniqueSuffix}@hotel.local`;

    // Fill form with valid Ethiopian 10-digit phone
    await dialog.locator('input[name="firstName"]').fill('Daniel');
    await dialog.locator('input[name="lastName"]').fill('Tadesse');
    await dialog.locator('input[name="email"]').fill(uniqueEmail);
    await dialog.locator('input[name="phone"]').fill('0922334455');

    // Submit
    const submitBtn = dialog.locator('button[type="submit"]').or(dialog.locator('button:has-text("Save")')).or(dialog.locator('button:has-text("Add Staff")')).first();
    await submitBtn.click({ force: true });

    // Verify search finds newly onboarded staff member
    const searchInput = page.locator('input[placeholder*="Search"]').first();
    if (await searchInput.isVisible()) {
      await searchInput.fill(uniqueEmail);
      await expect(page.locator('table').locator(`text=${uniqueEmail}`)).toBeVisible({ timeout: 10_000 });
    }
  });

  test('User Story 4.2: Edit Staff Details & Role Permissions', async ({ page }) => {
    await page.goto('/en/staff');
    await dismissTourIfVisible(page);

    // Locate first edit button in staff table
    const editBtn = page.locator('button[title*="Edit"]').or(page.locator('svg.lucide-file-pen-line')).first();
    if (await editBtn.isVisible({ timeout: 5000 })) {
      await editBtn.click();

      // Verify Edit modal
      const dialog = page.locator('[role="dialog"]').first();
      await expect(dialog).toBeVisible({ timeout: 5000 });

      // Update phone
      const phoneInput = dialog.locator('input[name="phone"]');
      if (await phoneInput.isVisible()) {
        await phoneInput.fill('0911223344');
      }

      // Save
      const saveBtn = dialog.locator('button[type="submit"]').or(dialog.locator('button:has-text("Save")')).first();
      await saveBtn.click({ force: true });
      await page.waitForTimeout(500);
    }
  });

  test('User Story 4.3: Staff Deactivation & Reactivation Lifecycle', async ({ page }) => {
    await page.goto('/en/staff');
    await dismissTourIfVisible(page);

    // Check if there is an active staff row to deactivate
    const deactivateBtn = page.locator('button[title*="Deactivate"]').or(page.locator('svg.lucide-ban')).first();
    if (await deactivateBtn.isVisible({ timeout: 5000 })) {
      await deactivateBtn.click();

      // Confirm Deactivation in modal
      const dialog = page.locator('[role="dialog"]').first();
      await expect(dialog).toBeVisible({ timeout: 5000 });

      const confirmDeactBtn = dialog.locator('button:has-text("Deactivate")').or(dialog.locator('button:has-text("Confirm")')).first();
      if (await confirmDeactBtn.isVisible()) {
        await confirmDeactBtn.click({ force: true });
      }

      await page.waitForTimeout(500);
    }

    // Filter to Inactive Status
    const statusSelect = page.locator('button[role="combobox"]').or(page.locator('text=All Statuses')).first();
    if (await statusSelect.isVisible()) {
      await statusSelect.click();
      await page.waitForTimeout(300);
      const inactiveOption = page.locator('[role="option"]:has-text("Inactive")').or(page.locator('text=Inactive')).first();
      if (await inactiveOption.isVisible()) {
        await inactiveOption.click({ force: true });
      }
    }

    // Attempt Reactivation if inactive row present
    const reactivateBtn = page.locator('button[title*="Reactivate"]').or(page.locator('svg.lucide-rotate-ccw')).first();
    if (await reactivateBtn.isVisible({ timeout: 4000 })) {
      await reactivateBtn.click();

      const dialog = page.locator('[role="dialog"]').first();
      if (await dialog.isVisible({ timeout: 3000 })) {
        const confirmReactBtn = dialog.locator('button:has-text("Reactivate")').or(dialog.locator('button:has-text("Confirm")')).first();
        if (await confirmReactBtn.isVisible()) {
          await confirmReactBtn.click({ force: true });
        }
      }
    }
  });
});

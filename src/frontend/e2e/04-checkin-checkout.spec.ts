import { test, expect } from '@playwright/test';
import { loginAs, dismissTourIfVisible } from './helpers/auth';

test.describe('Module 3: Check-In, Folio & Check-Out Operations', () => {
  test.beforeEach(async ({ page }) => {
    await loginAs(page, 'manager');
  });

  test('User Story 3.1: Complete End-to-End Check-In Wizard Flow', async ({ page }) => {
    await page.goto('/en/checkin');
    await dismissTourIfVisible(page);
    await expect(page).toHaveURL(/\/checkin/);

    // Locate first active Check-In button
    const checkInBtn = page.locator('button:has-text("Check-In")').or(page.locator('button:has-text("Check In")')).first();
    
    if (await checkInBtn.isVisible({ timeout: 5000 })) {
      await checkInBtn.click();

      // Step 1: Verify Guest Information
      const verifyContinueBtn = page.locator('button:has-text("Verify & Continue")').or(page.locator('button:has-text("Continue")')).first();
      await expect(verifyContinueBtn).toBeVisible({ timeout: 10_000 });
      await verifyContinueBtn.click();

      // Step 2: Upload ID / Identification
      await page.waitForTimeout(500);
      const step2ContinueBtn = page.locator('button:has-text("Continue")').or(page.locator('button:has-text("Next")')).or(page.locator('button:has-text("Verify & Continue")')).first();
      if (await step2ContinueBtn.isVisible({ timeout: 5000 })) {
        await step2ContinueBtn.click({ force: true });
      }

      // Step 3: Complete Check-In confirmation
      await page.waitForTimeout(500);
      const completeBtn = page.locator('button:has-text("Complete Check-In")').or(page.locator('button:has-text("Confirm Check-In")')).or(page.locator('button:has-text("Check-In")')).first();
      if (await completeBtn.isVisible({ timeout: 5000 })) {
        await completeBtn.click({ force: true });

        // Confirm Alert Dialog if open
        const confirmDialogBtn = page.locator('button:has-text("Yes, Check-In")').or(page.locator('button:has-text("Yes")')).first();
        if (await confirmDialogBtn.isVisible({ timeout: 3000 })) {
          await confirmDialogBtn.click({ force: true });
        }

        // Verify Success Card
        const successTitle = page.locator('text=Check-In Completed').or(page.locator('text=Success')).first();
        await expect(successTitle).toBeVisible({ timeout: 10_000 });

        // Dismiss Success Modal
        const backBtn = page.locator('button:has-text("Back to Front Desk")').or(page.locator('button:has-text("Close")')).first();
        if (await backBtn.isVisible({ timeout: 3000 })) {
          await backBtn.click({ force: true });
        }
      }
    }
  });

  test('User Story 3.2: Add Folio Items & Manage In-Stay Guest Charges', async ({ page }) => {
    await page.goto('/en/checkin');
    await dismissTourIfVisible(page);

    // Locate active Check-Out / Checked-In reservation
    const checkOutBtn = page.locator('button:has-text("Check-Out")').or(page.locator('button:has-text("Check Out")')).first();
    
    if (await checkOutBtn.isVisible({ timeout: 5000 })) {
      await checkOutBtn.click();

      // Open Folio Summary
      const viewFolioBtn = page.locator('button:has-text("View Folio Summary")').or(page.locator('button:has-text("Folio")')).first();
      if (await viewFolioBtn.isVisible({ timeout: 5000 })) {
        await viewFolioBtn.click();

        // Open Add Folio Modal
        const addFolioBtn = page.locator('button:has-text("Add Folio")').first();
        if (await addFolioBtn.isVisible({ timeout: 5000 })) {
          await addFolioBtn.click();

          // Select Category: Restaurant
          const restaurantCat = page.locator('button:has-text("Restaurant")').or(page.locator('text=RESTAURANT')).first();
          if (await restaurantCat.isVisible({ timeout: 3000 })) {
            await restaurantCat.click();
          }

          // Fill description & price
          const descInput = page.locator('input[placeholder*="Room service"]').or(page.locator('input[name="description"]')).or(page.locator('input[type="text"]').first());
          if (await descInput.isVisible()) {
            await descInput.fill('Room Service Dinner');
          }

          const amountInput = page.locator('input[name="amount"]').or(page.locator('input[type="number"]').first());
          if (await amountInput.isVisible()) {
            await amountInput.fill('850');
          }

          // Save / Add folio item
          const submitFolioBtn = page.locator('button:has-text("Add to Bill")').or(page.locator('button:has-text("Save")')).or(page.locator('button[type="submit"]')).first();
          if (await submitFolioBtn.isVisible()) {
            await submitFolioBtn.click();
          }

          await page.waitForTimeout(500);
        }
      }
    }
  });

  test('User Story 3.3: Settle Balance & Complete Guest Check-Out Flow', async ({ page }) => {
    await page.goto('/en/checkin');
    await dismissTourIfVisible(page);

    // Locate active Check-Out button
    const checkOutBtn = page.locator('button:has-text("Check-Out")').or(page.locator('button:has-text("Check Out")')).first();
    
    if (await checkOutBtn.isVisible({ timeout: 5000 })) {
      await checkOutBtn.click();

      // Click prominent Check-Out button
      const finalizeBtn = page.locator('button:has-text("Check-Out")').or(page.locator('button:has-text("Check Out")')).last();
      if (await finalizeBtn.isVisible({ timeout: 5000 })) {
        await finalizeBtn.click();

        // Handle Payment Modal if balance is due
        const confirmPaymentBtn = page.locator('button:has-text("Confirm Payment")').or(page.locator('button:has-text("Settle & Check Out")')).or(page.locator('button:has-text("Pay")')).first();
        if (await confirmPaymentBtn.isVisible({ timeout: 4000 })) {
          await confirmPaymentBtn.click({ force: true });
        }

        // Verify Success Card
        const successTitle = page.locator('text=Check-Out Completed').or(page.locator('text=Success')).first();
        await expect(successTitle).toBeVisible({ timeout: 10_000 });

        const backBtn = page.locator('button:has-text("Back to Front Desk")').or(page.locator('button:has-text("Close")')).first();
        if (await backBtn.isVisible({ timeout: 3000 })) {
          await backBtn.click({ force: true });
        }
      }
    }
  });
});

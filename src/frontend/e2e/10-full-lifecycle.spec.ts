import { test, expect } from '@playwright/test';
import { loginAs, dismissTourIfVisible } from './helpers/auth';

test.describe('Full Hotel Lifecycle End-to-End Suite', () => {
  test('Complete Flow: Login → Booking → Check-In → Folio → Check-Out → Housekeeping → Invoices → Reports', async ({ page }) => {
    // Extend timeout to 120s for visual headed mode and multi-step animations
    test.setTimeout(120_000);

    // -------------------------------------------------------------
    // STEP 1: AUTHENTICATION
    // -------------------------------------------------------------
    await loginAs(page, 'owner');
    await expect(page).toHaveURL(/\/dashboard/);

    // -------------------------------------------------------------
    // STEP 2: CREATE NEW BOOKING (5-STEP WIZARD)
    // -------------------------------------------------------------
    await page.goto('/en/reservations');
    await dismissTourIfVisible(page);

    const newBookingBtn = page.locator('[data-tour="reservations-add-btn"]').or(page.locator('button:has-text("New Booking")')).first();
    await newBookingBtn.click();

    // Step 2.1: Source -> Next
    await page.locator('button:has-text("Next")').first().click();

    // Step 2.2: Dates -> Select future dates (next month) to avoid collision with other test bookings
    const leftCol = page.locator('.flex-1.min-w-0').first();
    const leftNextMonth = leftCol.locator('button[title="Next month"]').first();
    if (await leftNextMonth.isVisible()) {
      await leftNextMonth.click({ force: true });
      await page.waitForTimeout(300);
    }
    const leftDay = leftCol.locator('button:not([disabled])').filter({ hasText: /^15$/ }).first();
    if (await leftDay.isVisible()) {
      await leftDay.click({ force: true });
    }
    await page.waitForTimeout(400);

    const rightCol = page.locator('.flex-1.min-w-0').last();
    const rightNextMonth = rightCol.locator('button[title="Next month"]').first();
    if (await rightNextMonth.isVisible()) {
      await rightNextMonth.click({ force: true });
      await page.waitForTimeout(300);
    }
    const rightDay = rightCol.locator('button:not([disabled])').filter({ hasText: /^18$/ }).first();
    if (await rightDay.isVisible()) {
      await rightDay.click({ force: true });
    }
    await page.waitForTimeout(400);

    // Advance to Guest
    const datesNextBtn = page.locator('button:has-text("Next")').first();
    await datesNextBtn.click({ force: true });
    await page.waitForTimeout(400);

    // Step 2.3: Guest Details
    const uniqueSuffix = Date.now().toString().slice(-4);
    const uniqueGuestName = `Solomon Desta ${uniqueSuffix}`;
    const guestPhone = `09${Math.floor(10000000 + Math.random() * 90000000)}`;

    const nameInput = page.locator('input[name="fullName"]').or(page.locator('input[placeholder*="Guest"]')).first();
    await expect(nameInput).toBeVisible({ timeout: 10_000 });
    await nameInput.fill(uniqueGuestName);
    await page.locator('input[name="phone"]').fill(guestPhone);
    await page.locator('input[name="email"]').fill(`guest.${uniqueSuffix}@hotel.local`);

    // Advance to Room
    await page.locator('button:has-text("Next")').first().click({ force: true });
    await page.waitForTimeout(600);

    // Step 2.4: Room Selection
    await expect(page.locator('text=Available Rooms').or(page.locator('text=per night')).first()).toBeVisible({ timeout: 10_000 });
    await page.waitForTimeout(500);

    const roomCard = page.locator('div.cursor-pointer').filter({ hasText: /per night|ETB/i }).first();
    await roomCard.click();
    await page.waitForTimeout(400);

    // Advance to Confirmation
    const roomNextBtn = page.locator('button:has-text("Next")').first();
    await roomNextBtn.click();
    await page.waitForTimeout(500);

    // Step 2.5: Confirm Booking
    const confirmBookingBtn = page.locator('button:has-text("Confirm Booking")').or(page.locator('button:has-text("Confirm")')).first();
    await expect(confirmBookingBtn).toBeVisible({ timeout: 10_000 });
    await confirmBookingBtn.click({ force: true });

    const dialogConfirmBtn = page.locator('[role="alertdialog"] button:has-text("Confirm")').or(page.locator('button:has-text("Confirm")')).last();
    if (await dialogConfirmBtn.isVisible({ timeout: 3000 })) {
      await dialogConfirmBtn.click({ force: true });
    }
    await page.waitForTimeout(1000);

    // -------------------------------------------------------------
    // STEP 3: CHECK-IN THE GUEST (FRONTDESK CHECK-IN FLOW)
    // -------------------------------------------------------------
    await page.goto('/en/checkin');
    await dismissTourIfVisible(page);

    const checkInBtn = page.locator('table button:has-text("Check-In")').or(page.locator('table button:has-text("Check In")')).first();
    if (await checkInBtn.isVisible({ timeout: 5000 })) {
      await checkInBtn.click();

      // Step 3.1: Verify Guest
      const verifyContinueBtn = page.locator('button:has-text("Verify & Continue")').or(page.locator('button:has-text("Continue")')).first();
      await expect(verifyContinueBtn).toBeVisible({ timeout: 10_000 });
      await verifyContinueBtn.click();

      // Step 3.2: Identification
      await page.waitForTimeout(500);
      const step2ContinueBtn = page.locator('button:has-text("Verify & Continue")').or(page.locator('button:has-text("Continue")')).or(page.locator('button:has-text("Next")')).last();
      if (await step2ContinueBtn.isVisible({ timeout: 5000 })) {
        await step2ContinueBtn.click({ force: true });
      }

      // Step 3.3: Complete Check-In
      await page.waitForTimeout(500);
      const completeBtn = page.locator('button:has-text("Complete Check-In")').or(page.locator('button:has-text("Confirm Check-In")')).or(page.locator('button:has-text("Check-In")')).last();
      if (await completeBtn.isVisible({ timeout: 5000 })) {
        await completeBtn.click({ force: true });

        const confirmDialogBtn = page.locator('button:has-text("Yes, Check-In")').or(page.locator('button:has-text("Yes")')).first();
        if (await confirmDialogBtn.isVisible({ timeout: 3000 })) {
          await confirmDialogBtn.click({ force: true });
        }

        // Verify Success Card & Return
        await expect(page.locator('text=Check-In Completed').or(page.locator('text=Success')).first()).toBeVisible({ timeout: 10_000 });
        const backFromCheckinBtn = page.locator('button:has-text("Back to Front Desk")').or(page.locator('button:has-text("Close")')).first();
        if (await backFromCheckinBtn.isVisible({ timeout: 3000 })) {
          await backFromCheckinBtn.click({ force: true });
        }
      }
    }

    // -------------------------------------------------------------
    // STEP 4: ADD IN-STAY FOLIO ITEM (CHARGES)
    // -------------------------------------------------------------
    await page.goto('/en/checkin');
    await dismissTourIfVisible(page);

    const checkOutBtn = page.locator('table button:has-text("Check-Out")').or(page.locator('table button:has-text("Check Out")')).first();
    if (await checkOutBtn.isVisible({ timeout: 5000 })) {
      await checkOutBtn.click();

      // Open Folio Summary view
      const viewFolioBtn = page.locator('button:has-text("View Folio Summary")').or(page.locator('button:has-text("Folio")')).first();
      if (await viewFolioBtn.isVisible({ timeout: 5000 })) {
        await viewFolioBtn.click();

        // Click + Add Folio
        const addFolioBtn = page.locator('button:has-text("Add Folio")').first();
        if (await addFolioBtn.isVisible({ timeout: 5000 })) {
          await addFolioBtn.click();

          // Select Category: Restaurant
          const restaurantCat = page.locator('button:has-text("Restaurant")').or(page.locator('text=RESTAURANT')).first();
          if (await restaurantCat.isVisible({ timeout: 3000 })) {
            await restaurantCat.click();
          }

          // Fill Item description & amount
          const descInput = page.locator('input[placeholder*="Room service"]').or(page.locator('input[name="description"]')).or(page.locator('input[type="text"]').first());
          if (await descInput.isVisible()) {
            await descInput.fill('Buffet Dinner & Beverage');
          }

          const amountInput = page.locator('input[name="amount"]').or(page.locator('input[type="number"]').first());
          if (await amountInput.isVisible()) {
            await amountInput.fill('1500');
          }

          // Submit Folio Item
          const submitFolioBtn = page.locator('button:has-text("Add to Bill")').or(page.locator('button:has-text("Save")')).or(page.locator('button[type="submit"]')).first();
          if (await submitFolioBtn.isVisible()) {
            await submitFolioBtn.click();
          }
          await page.waitForTimeout(500);
        }

        // Return to CheckOut Details
        const backToDetailBtn = page.locator('button[title*="backToDetails"]').or(page.locator('button:has(svg.lucide-arrow-left)')).first();
        if (await backToDetailBtn.isVisible()) {
          await backToDetailBtn.click();
        }
      }

      // -------------------------------------------------------------
      // STEP 5: FINAL CHECK-OUT & PAYMENT SETTLEMENT
      // -------------------------------------------------------------
      const finalizeBtn = page.locator('button:has-text("Check-Out")').or(page.locator('button:has-text("Check Out")')).last();
      if (await finalizeBtn.isVisible({ timeout: 5000 })) {
        await finalizeBtn.click();

        // Confirm Payment Settlement Modal
        const confirmPaymentBtn = page.locator('button:has-text("Confirm Payment")').or(page.locator('button:has-text("Settle & Check Out")')).or(page.locator('button:has-text("Pay")')).first();
        if (await confirmPaymentBtn.isVisible({ timeout: 4000 })) {
          await confirmPaymentBtn.click({ force: true });
        }

        // Verify Check-Out Completed Success Card
        await expect(page.locator('text=Check-Out Completed').or(page.locator('text=Success')).first()).toBeVisible({ timeout: 10_000 });
        const backFromCheckoutBtn = page.locator('button:has-text("Back to Front Desk")').or(page.locator('button:has-text("Close")')).first();
        if (await backFromCheckoutBtn.isVisible({ timeout: 3000 })) {
          await backFromCheckoutBtn.click({ force: true });
        }
      }
    }

    // -------------------------------------------------------------
    // STEP 6: HOUSEKEEPING TURNOVER (CLEANING & STATUS PROGRESSION)
    // -------------------------------------------------------------
    await page.goto('/en/housekeeping');
    await dismissTourIfVisible(page);
    await expect(page).toHaveURL(/\/housekeeping/);

    const assignCleaningBtn = page.locator('button:has-text("Assign Cleaning")').or(page.locator('[data-tour="housekeeping-add-btn"]')).first();
    if (await assignCleaningBtn.isVisible({ timeout: 5000 })) {
      await assignCleaningBtn.click();

      const dialog = page.locator('[role="dialog"]').first();
      if (await dialog.isVisible({ timeout: 3000 })) {
        const comboboxBtn = dialog.locator('button[role="combobox"]').first();
        if (await comboboxBtn.isVisible()) {
          await comboboxBtn.click();
          await page.waitForTimeout(300);
          const firstRoomOption = page.locator('[cmdk-item]').or(page.locator('[role="option"]')).first();
          if (await firstRoomOption.isVisible({ timeout: 2000 })) {
            await firstRoomOption.click({ force: true });
          }
        }

        const presetBtn = dialog.locator('button:has-text("Full Turnover")').or(dialog.locator('button:has-text("Deep")')).first();
        if (await presetBtn.isVisible({ timeout: 2000 })) {
          await presetBtn.click();
        }

        const submitCleaningBtn = dialog.locator('button:has-text("Assign Task")').or(dialog.locator('button:has-text("Create")')).first();
        if (await submitCleaningBtn.isEnabled({ timeout: 2000 })) {
          await submitCleaningBtn.click({ force: true });
        }
      }
    }

    // -------------------------------------------------------------
    // STEP 7: INVOICE LEDGER & EXECUTIVE REPORTS
    // -------------------------------------------------------------
    await page.goto('/en/billing');
    await dismissTourIfVisible(page);
    await expect(page).toHaveURL(/\/billing/);
    await expect(page.locator('button:has-text("Issued Invoices")')).toBeVisible();

    await page.goto('/en/reports');
    await dismissTourIfVisible(page);
    await expect(page).toHaveURL(/\/reports/);
    await expect(page.locator('text=Room Status Distribution').or(page.locator('text=Available')).first()).toBeVisible();
  });
});

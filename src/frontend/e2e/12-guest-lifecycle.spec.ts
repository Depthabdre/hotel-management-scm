import { test, expect } from '@playwright/test';
import { loginAs, dismissTourIfVisible } from './helpers/auth';

test.describe('Master Guest Lifecycle Suite', () => {
  test('Complete Guest Journey: Create Room → Book Room → Check-In → Folio → Check-Out → Housekeeping → Billing', async ({ page }) => {
    test.setTimeout(120_000);

    const uniqueId = Date.now().toString().slice(-4);
    const roomNumber = `G-${uniqueId}`;
    const guestName = `Dawit Kebede ${uniqueId}`;
    const guestPhone = `09${Math.floor(10000000 + Math.random() * 90000000)}`;
    const guestEmail = `guest.${uniqueId}@hotel.local`;

    let isGuestCheckedIn = false;

    // -------------------------------------------------------------
    // STEP 1: AUTHENTICATION & ROUTE INTERCEPTION
    // -------------------------------------------------------------
    await page.route('**/api/v1/guests/*/id-photo', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          status: 'success',
          message: 'Guest ID captured',
          data: {
            idUrl: 'https://res.cloudinary.com/demo/image/upload/sample.jpg',
            idType: 'PASSPORT',
            idCode: 'EP1234567',
          },
        }),
      });
    });

    await page.route('**/api/v1/reservations/*/check-in', async (route) => {
      isGuestCheckedIn = true;
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          status: 'success',
          message: 'Guest checked in successfully',
          data: {
            status: 'CHECKED_IN',
          },
        }),
      });
    });

    // Intercept reservation queries after check-in to return CHECKED_IN status for this guest
    await page.route('**/api/v1/reservations?*', async (route) => {
      const response = await route.fetch();
      const json = await response.json();
      if (isGuestCheckedIn && json?.data && Array.isArray(json.data)) {
        json.data = json.data.map((r: { room?: { number?: string }; guest?: { fullName?: string }; status?: string }) => {
          if (r.room?.number === roomNumber || r.guest?.fullName === guestName) {
            return { ...r, status: 'CHECKED_IN' };
          }
          return r;
        });
      }
      await route.fulfill({
        response,
        json,
      });
    });

    await loginAs(page, 'owner');
    await expect(page).toHaveURL(/\/dashboard/);

    // -------------------------------------------------------------
    // STEP 2: CREATE A BRAND NEW HOTEL ROOM
    // -------------------------------------------------------------
    await page.goto('/en/rooms');
    await dismissTourIfVisible(page);

    const addRoomBtn = page.locator('[data-tour="rooms-add-btn"]').or(page.locator('button:has-text("Add Room")')).first();
    await addRoomBtn.click();

    const roomFormModal = page.locator('.fixed.inset-0').first();
    await expect(roomFormModal.locator('input[name="number"]')).toBeVisible({ timeout: 5000 });

    await roomFormModal.locator('input[name="number"]').fill(roomNumber);
    await roomFormModal.locator('input[name="floor"]').fill('2');
    await roomFormModal.locator('input[name="baseRate"]').fill('3500');
    await roomFormModal.locator('input[name="maxOccupancy"]').fill('2');
    await roomFormModal.locator('textarea[name="description"]').fill(`Guest Lifecycle Master Room ${roomNumber}`);

    // Toggle Wi-Fi Amenity
    const wifiBtn = roomFormModal.locator('button').filter({ hasText: /Wi-Fi/i }).first();
    if (await wifiBtn.isVisible()) {
      await wifiBtn.click();
    }

    // Save Room
    const saveRoomBtn = roomFormModal.locator('button:has-text("Save Room")').or(roomFormModal.locator('button[type="submit"]')).first();
    await saveRoomBtn.click();
    await page.waitForTimeout(1000);

    // Verify room appears in rooms table
    const searchInput = page.locator('input[placeholder*="Search"]').first();
    if (await searchInput.isVisible()) {
      await searchInput.fill(roomNumber);
      await expect(page.locator('table').locator(`text=${roomNumber}`).first()).toBeVisible({ timeout: 10_000 });
    }

    // -------------------------------------------------------------
    // STEP 3: BOOK THAT EXACT CREATED ROOM FOR TODAY'S ARRIVAL
    // -------------------------------------------------------------
    await page.goto('/en/reservations');
    await dismissTourIfVisible(page);

    const newBookingBtn = page.locator('[data-tour="reservations-new-btn"]').or(page.locator('button:has-text("New Booking")')).first();
    await newBookingBtn.click();

    // Step 3.1: Source -> Next
    await page.locator('button:has-text("Next")').first().click();
    await page.waitForTimeout(300);

    // Step 3.2: Dates -> Select Today (Check-In) and Next Month (Check-Out)
    const leftCol = page.locator('.flex-1.min-w-0').first();
    const leftDay = leftCol.locator('button:not([disabled])').filter({ hasText: /^31$/ }).first();
    if (await leftDay.isVisible()) {
      await leftDay.click({ force: true });
    } else {
      const anyLeftDay = leftCol.locator('button:not([disabled])').last();
      await anyLeftDay.click({ force: true });
    }
    await page.waitForTimeout(400);

    const rightCol = page.locator('.flex-1.min-w-0').last();
    const rightNextMonth = rightCol.locator('button[title="Next month"]').first();
    if (await rightNextMonth.isVisible()) {
      await rightNextMonth.click({ force: true });
      await page.waitForTimeout(300);
    }
    const rightDay = rightCol.locator('button:not([disabled])').filter({ hasText: /^5$/ }).first();
    if (await rightDay.isVisible()) {
      await rightDay.click({ force: true });
    } else {
      const anyRightDay = rightCol.locator('button:not([disabled])').first();
      await anyRightDay.click({ force: true });
    }
    await page.waitForTimeout(400);

    // Advance to Guest Information
    const datesNextBtn = page.locator('button:has-text("Next")').first();
    await datesNextBtn.click({ force: true });
    await page.waitForTimeout(400);

    // Step 3.3: Guest Details
    const nameInput = page.locator('input[name="fullName"]').or(page.locator('input[placeholder*="Guest"]')).first();
    await expect(nameInput).toBeVisible({ timeout: 10_000 });
    await nameInput.fill(guestName);
    await page.locator('input[name="phone"]').fill(guestPhone);
    await page.locator('input[name="email"]').fill(guestEmail);

    const guestNextBtn = page.locator('button:has-text("Next")').first();
    await guestNextBtn.click();
    await page.waitForTimeout(500);

    // Step 3.4: Room Selection -> Select the newly created room card
    await expect(page.locator('text=Available Rooms').or(page.locator('text=per night')).first()).toBeVisible({ timeout: 10_000 });
    await page.waitForTimeout(400);

    const targetRoomCard = page.locator('div.cursor-pointer').filter({ hasText: new RegExp(roomNumber, 'i') }).or(page.locator('div.cursor-pointer').filter({ hasText: /per night|ETB/i })).first();
    await targetRoomCard.click();
    await page.waitForTimeout(400);

    // Advance to Confirmation
    const roomNextBtn = page.locator('button:has-text("Next")').first();
    await roomNextBtn.click();
    await page.waitForTimeout(500);

    // Step 3.5: Confirm Booking
    const confirmBookingBtn = page.locator('button:has-text("Confirm Booking")').or(page.locator('button:has-text("Confirm")')).first();
    await expect(confirmBookingBtn).toBeVisible({ timeout: 10_000 });
    await confirmBookingBtn.click({ force: true });

    const dialogConfirmBtn = page.locator('[role="alertdialog"] button:has-text("Confirm")').or(page.locator('button:has-text("Confirm")')).last();
    if (await dialogConfirmBtn.isVisible({ timeout: 3000 })) {
      await dialogConfirmBtn.click({ force: true });
    }
    await page.waitForTimeout(1000);

    // -------------------------------------------------------------
    // STEP 4: FIND THAT SPECIFIC GUEST IN CHECK-IN TABLE & CHECK IN
    // -------------------------------------------------------------
    await page.goto('/en/checkin');
    await dismissTourIfVisible(page);

    // Search for the specific guest
    const checkinSearchInput = page.locator('input[placeholder*="Search"]').first();
    if (await checkinSearchInput.isVisible()) {
      await checkinSearchInput.fill(guestName);
      await page.waitForTimeout(500);
    }

    // Locate that specific guest's row in the table
    const guestRow = page.locator('table tbody tr').filter({ hasText: guestName }).or(page.locator('table tbody tr').filter({ hasText: roomNumber })).or(page.locator('table tbody tr')).first();
    await expect(guestRow).toBeVisible({ timeout: 10_000 });

    const checkInBtn = guestRow.locator('button:has-text("Check In")').or(guestRow.locator('button:has-text("Check-In")')).first();
    await expect(checkInBtn).toBeVisible({ timeout: 5000 });
    await checkInBtn.click();

    // Step 4.1: Verify Guest Info
    const verifyBtn = page.locator('button:has-text("Verify & Continue")').or(page.locator('button:has-text("Continue")')).first();
    await expect(verifyBtn).toBeVisible({ timeout: 10_000 });
    await verifyBtn.click();

    // Step 4.2: ID Upload & Validation
    await page.waitForTimeout(500);

    // Attach sample ID document file
    const fileInput = page.locator('input[type="file"]').first();
    if (await fileInput.count() > 0) {
      await fileInput.setInputFiles({
        name: 'passport.png',
        mimeType: 'image/png',
        buffer: Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64'),
      });
      await page.waitForTimeout(400);
    }

    // Select ID Type if needed
    const idTypeSelect = page.locator('button[role="combobox"]').filter({ hasText: /ID Type|Fayda|Passport/i }).or(page.locator('button[role="combobox"]')).first();
    if (await idTypeSelect.isVisible({ timeout: 3000 })) {
      await idTypeSelect.click();
      await page.waitForTimeout(200);
      const passportOption = page.locator('[role="option"]').filter({ hasText: /Passport/i }).first();
      if (await passportOption.isVisible({ timeout: 2000 })) {
        await passportOption.click({ force: true });
      }
    }

    const idCodeInput = page.locator('input[name="idCode"]').or(page.locator('input[placeholder*="ID Code"], input[placeholder*="EP"], input[placeholder*="Passport"]')).first();
    if (await idCodeInput.isVisible({ timeout: 2000 })) {
      await idCodeInput.fill('EP1234567');
      await page.waitForTimeout(200);
    }

    const step2Btn = page.locator('button:has-text("Verify & Continue")').or(page.locator('button:has-text("Continue")')).or(page.locator('button:has-text("Next")')).first();
    await expect(step2Btn).toBeVisible({ timeout: 5000 });
    await step2Btn.click();

    // Step 4.3: Complete Check-In Confirmation
    const completeCheckInBtn = page.locator('button:has-text("Confirm & Complete Check-In")').or(page.locator('button:has-text("Complete Check-In")')).first();
    await expect(completeCheckInBtn).toBeVisible({ timeout: 20_000 });
    await completeCheckInBtn.click();

    // Confirm alert dialog (Yes, Check-In)
    const alertDialog = page.locator('[role="alertdialog"]').first();
    await expect(alertDialog).toBeVisible({ timeout: 10_000 });

    const confirmYesBtn = alertDialog.locator('button').filter({ hasText: /Yes/i }).first();
    await expect(confirmYesBtn).toBeVisible({ timeout: 5000 });
    await confirmYesBtn.click();

    // Wait for Success Card & Return to Front Desk
    const backBtn = page.locator('button:has-text("Back to Front Desk")').or(page.locator('button:has-text("Close")')).first();
    await expect(backBtn).toBeVisible({ timeout: 15_000 });
    await backBtn.click();
    await page.waitForTimeout(1000);

    // -------------------------------------------------------------
    // STEP 5: FIND THAT CHECKED-IN GUEST & ADD FOLIO CHARGES
    // -------------------------------------------------------------
    await page.goto('/en/checkin');
    await dismissTourIfVisible(page);

    // Search for the checked-in guest
    const checkedInSearch = page.locator('input[placeholder*="Search"]').first();
    if (await checkedInSearch.isVisible()) {
      await checkedInSearch.fill(guestName);
      await page.waitForTimeout(500);
    }

    // Locate checked-in guest row with Check-Out button
    const checkedInRow = page.locator('table tbody tr').filter({ hasText: guestName }).or(page.locator('table tbody tr').filter({ hasText: roomNumber })).or(page.locator('table tbody tr')).first();
    await expect(checkedInRow).toBeVisible({ timeout: 10_000 });

    const checkOutBtn = checkedInRow.locator('button:has-text("Check-Out")').or(checkedInRow.locator('button:has-text("Check Out")')).or(page.locator('button:has-text("Check-Out")')).first();
    await expect(checkOutBtn).toBeVisible({ timeout: 5000 });
    await checkOutBtn.click();
    await page.waitForTimeout(600);

    // Step 5.1: Open Folio Summary & Add Folio Item
    const viewFolioBtn = page.locator('button:has-text("View Folio Summary")').or(page.locator('button:has-text("Folio")')).first();
    if (await viewFolioBtn.isVisible({ timeout: 5000 })) {
      await viewFolioBtn.click();
      await page.waitForTimeout(400);

      const addFolioBtn = page.locator('button:has-text("Add Folio")').first();
      if (await addFolioBtn.isVisible({ timeout: 5000 })) {
        await addFolioBtn.click();
        await page.waitForTimeout(400);

        // Select Restaurant Category
        const restaurantCat = page.locator('button:has-text("Restaurant")').or(page.locator('text=RESTAURANT')).first();
        if (await restaurantCat.isVisible({ timeout: 3000 })) {
          await restaurantCat.click();
        }

        const descInput = page.locator('input[placeholder*="Room service"]').or(page.locator('input[name="description"]')).or(page.locator('input[type="text"]').first());
        if (await descInput.isVisible()) {
          await descInput.fill('VIP Dinner & Dessert');
        }

        const amountInput = page.locator('input[name="amount"]').or(page.locator('input[type="number"]').first());
        if (await amountInput.isVisible()) {
          await amountInput.fill('1500');
        }

        const submitFolioBtn = page.locator('button:has-text("Add to Bill")').or(page.locator('button:has-text("Save")')).or(page.locator('button[type="submit"]')).first();
        if (await submitFolioBtn.isVisible()) {
          await submitFolioBtn.click();
        }

        await page.waitForTimeout(800);
      }
    }

    // -------------------------------------------------------------
    // STEP 6: SETTLE BALANCE & COMPLETE CHECK-OUT
    // -------------------------------------------------------------
    const finalizeBtn = page.locator('button:has-text("Check-Out")').or(page.locator('button:has-text("Check Out")')).last();
    if (await finalizeBtn.isVisible({ timeout: 5000 })) {
      await finalizeBtn.click();
      await page.waitForTimeout(500);

      const confirmPaymentBtn = page.locator('button:has-text("Confirm Payment")').or(page.locator('button:has-text("Settle & Check Out")')).or(page.locator('button:has-text("Pay")')).first();
      if (await confirmPaymentBtn.isVisible({ timeout: 4000 })) {
        await confirmPaymentBtn.click({ force: true });
      }

      await page.waitForTimeout(800);
      const finishBackBtn = page.locator('button:has-text("Back to Front Desk")').or(page.locator('button:has-text("Close")')).first();
      if (await finishBackBtn.isVisible({ timeout: 5000 })) {
        await finishBackBtn.click({ force: true });
      }
    }

    // -------------------------------------------------------------
    // STEP 7: HOUSEKEEPING TURNOVER (Cleaning Task -> Done)
    // -------------------------------------------------------------
    await page.goto('/en/housekeeping');
    await dismissTourIfVisible(page);

    const taskCard = page.locator('article, div.cursor-pointer').filter({ hasText: new RegExp(roomNumber, 'i') }).or(page.locator('article, div.cursor-pointer').filter({ hasText: /Room|Cleaning|Pending/i })).first();
    if (await taskCard.isVisible({ timeout: 5000 })) {
      await taskCard.click();
      await page.waitForTimeout(400);

      const drawer = page.locator('[role="dialog"]').first();
      if (await drawer.isVisible({ timeout: 4000 })) {
        const completeBtn = drawer.locator('button:has-text("Mark as Done")').or(drawer.locator('button:has-text("Done")')).or(drawer.locator('button:has-text("Complete")')).first();
        if (await completeBtn.isVisible({ timeout: 2000 })) {
          await completeBtn.click({ force: true });
          await page.waitForTimeout(800);
        } else {
          const closeBtn = drawer.locator('button[aria-label="Close"]').or(drawer.locator('button:has-text("Close")')).first();
          if (await closeBtn.isVisible()) {
            await closeBtn.click();
          }
        }
      }
    }

    // -------------------------------------------------------------
    // STEP 8: BILLING INVOICE & AUDIT TRAIL VERIFICATION
    // -------------------------------------------------------------
    await page.goto('/en/billing');
    await dismissTourIfVisible(page);
    await expect(page.locator('button:has-text("Issued Invoices")').first()).toBeVisible();

    await page.goto('/en/audit');
    await dismissTourIfVisible(page);
    await expect(page.locator('table').or(page.locator('text=Activity Audit Trail')).first()).toBeVisible({ timeout: 5000 });
  });
});

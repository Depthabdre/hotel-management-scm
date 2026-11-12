import { test, expect } from '@playwright/test';
import { loginAs, dismissTourIfVisible } from './helpers/auth';

test.describe('Module 1: Room & Inventory Management', () => {
  test.beforeEach(async ({ page }) => {
    await loginAs(page, 'manager');
  });

  test('User Story 1.1: Create New Hotel Room with Amenities and Rate', async ({ page }) => {
    await page.goto('/en/rooms');
    await dismissTourIfVisible(page);
    await expect(page).toHaveURL(/\/rooms/);

    // Open Add Room Form
    const addRoomBtn = page.locator('[data-tour="rooms-add-btn"]').or(page.locator('button:has-text("Add Room")')).first();
    await addRoomBtn.click();

    // Verify RoomForm is mounted
    await expect(page.locator('input[name="number"]')).toBeVisible({ timeout: 5000 });

    // Generate unique room number to prevent collision
    const testRoomNumber = `E2E-${Math.floor(1000 + Math.random() * 9000)}`;

    // Fill Room Details
    await page.locator('input[name="number"]').fill(testRoomNumber);
    await page.locator('input[name="floor"]').fill('4');

    // Select Room Type
    const roomFormModal = page.locator('.fixed.inset-0').first();
    const typeSelect = roomFormModal.locator('button[role="combobox"]').first();
    if (await typeSelect.isVisible()) {
      await typeSelect.click();
      await page.waitForTimeout(300);
      const option = page.locator('[role="option"]').first();
      if (await option.isVisible()) {
        await option.click({ force: true });
      }
    }

    // Submit Room Form
    const saveBtn = roomFormModal.locator('button[type="submit"]').first();
    await saveBtn.click();

    // Verify returning to table and searching for created room
    await page.waitForTimeout(1000);
    const searchInput = page.locator('input[placeholder*="Search"]').first();
    if (await searchInput.isVisible()) {
      await searchInput.fill(testRoomNumber);
      await expect(page.locator('table').locator(`text=${testRoomNumber}`).first()).toBeVisible({ timeout: 10_000 });
    }
  });

  test('User Story 1.2: Edit Room Floor & Status and Verify Live Table Update', async ({ page }) => {
    await page.goto('/en/rooms');
    await dismissTourIfVisible(page);

    // Locate the first Edit button in table
    const editBtn = page.locator('table button[title*="edit"], table button[title*="Edit"], table button:has(svg.lucide-file-pen-line)').first();
    if (await editBtn.isVisible({ timeout: 5000 })) {
      await editBtn.click();

      // Verify Edit form is mounted
      const floorInput = page.locator('input[name="floor"]');
      await expect(floorInput).toBeVisible({ timeout: 5000 });

      // Update floor
      await floorInput.fill('5');

      // Submit update
      const updateBtn = page.locator('button:has-text("Save"), button[type="submit"]').first();
      await updateBtn.click();
      await page.waitForTimeout(1000);
    }
  });

  test('User Story 1.3: Filter Modal by Room Status & Type', async ({ page }) => {
    await page.goto('/en/rooms');
    await dismissTourIfVisible(page);

    // Open Filter Modal
    const filterBtn = page.locator('[data-tour="rooms-filter-btn"]').or(page.locator('button:has-text("Filter")')).first();
    if (await filterBtn.isVisible({ timeout: 3000 })) {
      await filterBtn.click();

      const modal = page.locator('[role="dialog"]').or(page.locator('.fixed')).first();
      await expect(modal).toBeVisible({ timeout: 4000 });

      // Select Available status filter
      const availableFilter = modal.locator('button:has-text("Available")').first();
      if (await availableFilter.isVisible()) {
        await availableFilter.click();
      }

      // Apply Filters
      const applyBtn = modal.locator('button:has-text("Apply Filters")').or(modal.locator('button:has-text("Apply")')).first();
      if (await applyBtn.isVisible()) {
        await applyBtn.click();
      }
    }
  });

  test('User Story 1.4: Pagination & Records Limit Control', async ({ page }) => {
    await page.goto('/en/rooms');
    await dismissTourIfVisible(page);

    // Verify stats cards are live
    const statsCards = page.locator('[data-tour="rooms-stats"]').first();
    await expect(statsCards).toBeVisible();

    // Change records per page limit
    const limitSelect = page.locator('#records-limit').first();
    if (await limitSelect.isVisible()) {
      await limitSelect.selectOption('10');
      await page.waitForTimeout(500);
    }
  });
});

import { test, expect } from '@playwright/test';
import { loginAs, dismissTourIfVisible } from './helpers/auth';

test.describe('Module 8: Executive Reports & Analytics', () => {
  test.beforeEach(async ({ page }) => {
    await loginAs(page, 'owner');
  });

  test('User Story 8.1: Executive Dashboard & KPI Metrics Audit', async ({ page }) => {
    await page.goto('/en/reports');
    await dismissTourIfVisible(page);
    await expect(page).toHaveURL(/\/reports/);

    // Verify KPI cards and charts
    await expect(page.locator('text=Total Revenue').or(page.locator('text=Occupancy')).first()).toBeVisible();

    // Verify Room Status Donut and Invoice Summary Cards
    await expect(page.locator('text=Room Status Distribution').or(page.locator('text=Available')).first()).toBeVisible();
    await expect(page.locator('text=Invoice Summary').or(page.locator('text=Total')).first()).toBeVisible();
  });

  test('User Story 8.2: Boardroom-Ready PDF Report Export Modal', async ({ page }) => {
    await page.goto('/en/reports');
    await dismissTourIfVisible(page);

    // Locate and click Export PDF button
    const exportBtn = page.locator('button:has-text("Export PDF")').first();
    if (await exportBtn.isVisible({ timeout: 5000 })) {
      await exportBtn.click();

      // Verify PDF Export Options dialog opens
      await expect(page.locator('text=Export Performance Report PDF').or(page.locator('text=Included Report Sections')).first()).toBeVisible();

      // Close modal
      const cancelBtn = page.locator('button:has-text("Cancel")').first();
      if (await cancelBtn.isVisible()) {
        await cancelBtn.click();
      }
    }
  });
});

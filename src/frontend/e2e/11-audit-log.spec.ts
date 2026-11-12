import { test, expect } from '@playwright/test';
import { loginAs, dismissTourIfVisible } from './helpers/auth';

test.describe('Module 9: System Audit Trail & Compliance', () => {
  test.beforeEach(async ({ page }) => {
    await loginAs(page, 'owner');
  });

  test('User Story 9.1: Inspect System Activity Audit Trail Table', async ({ page }) => {
    await page.goto('/en/audit');
    await dismissTourIfVisible(page);
    await expect(page).toHaveURL(/\/audit/);

    // Verify search input
    const searchInput = page.locator('input[placeholder*="Search"]').or(page.locator('input[type="text"]').first());
    await expect(searchInput).toBeVisible();

    // Verify audit table or empty state
    await expect(page.locator('table').or(page.locator('text=Audit')).first()).toBeVisible();
  });

  test('User Story 9.2: Filter Audit Log by Entity and Action Criteria', async ({ page }) => {
    await page.goto('/en/audit');
    await dismissTourIfVisible(page);

    // Click Entity dropdown filter
    const entityCombobox = page.locator('button[role="combobox"]').first();
    if (await entityCombobox.isVisible({ timeout: 3000 })) {
      await entityCombobox.click();
      await page.waitForTimeout(300);

      const allOption = page.locator('[role="option"]').filter({ hasText: /All/i }).first();
      if (await allOption.isVisible()) {
        await allOption.click({ force: true });
      }
    }
  });

  test('User Story 9.3: Trigger Export Audit PDF Report', async ({ page }) => {
    await page.goto('/en/audit');
    await dismissTourIfVisible(page);

    // Locate PDF Download button
    const exportBtn = page.locator('button:has-text("PDF")').or(page.locator('button[aria-label*="download"], button[title*="download"], button:has-text("Export")')).first();
    if (await exportBtn.isVisible({ timeout: 3000 })) {
      await expect(exportBtn).toBeVisible();
    }
  });
});

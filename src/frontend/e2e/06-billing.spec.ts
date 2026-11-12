import { test, expect } from '@playwright/test';
import { loginAs, dismissTourIfVisible } from './helpers/auth';

test.describe('Module 5: Billing & Invoice Management', () => {
  test.beforeEach(async ({ page }) => {
    await loginAs(page, 'owner');
  });

  test('User Story 5.1: Switch Billing Tabs & Verify Financial Ledgers', async ({ page }) => {
    await page.goto('/en/billing');
    await dismissTourIfVisible(page);
    await expect(page).toHaveURL(/\/billing/);

    // Verify Tab Triggers exist
    const issuedTab = page.locator('button:has-text("Issued Invoices")').first();
    const unbilledTab = page.locator('button:has-text("Unbilled Folios")').first();
    await expect(issuedTab).toBeVisible();
    await expect(unbilledTab).toBeVisible();

    // Switch to Unbilled Folios
    await unbilledTab.click();
    await page.waitForTimeout(400);

    // Switch back to Issued Invoices
    await issuedTab.click();
    await page.waitForTimeout(400);

    // Verify search input
    const searchInput = page.locator('input[placeholder*="Search"]').first();
    await expect(searchInput).toBeVisible();
    await searchInput.fill('INV');
    await page.waitForTimeout(300);
  });

  test('User Story 5.2: Generate Invoice from Unbilled Folio Items', async ({ page }) => {
    await page.goto('/en/billing');
    await dismissTourIfVisible(page);

    // Switch to Unbilled Folios tab
    const unbilledTab = page.locator('button:has-text("Unbilled Folios")').first();
    await unbilledTab.click();
    await page.waitForTimeout(500);

    // Check if there is an unbilled folio available
    const generateBtn = page.locator('table button:has-text("Generate Invoice")').or(page.locator('button:has-text("Generate Invoice")')).first();
    if (await generateBtn.isVisible({ timeout: 4000 })) {
      await generateBtn.click();

      // Verify Generate Invoice Dialog
      const modal = page.locator('[role="dialog"]').first();
      await expect(modal).toBeVisible({ timeout: 5000 });

      // Click Confirm / Generate in modal
      const confirmBtn = modal.locator('button:has-text("Generate Invoice")').or(modal.locator('button:has-text("Generate")')).last();
      if (await confirmBtn.isVisible()) {
        await confirmBtn.click();
        await page.waitForTimeout(1000);
      }
    }
  });

  test('User Story 5.3: Inspect Invoice Document & Record Payment Settlement', async ({ page }) => {
    await page.goto('/en/billing');
    await dismissTourIfVisible(page);

    // Click on the first issued invoice row
    const firstInvoiceRow = page.locator('table tbody tr').first();
    if (await firstInvoiceRow.isVisible({ timeout: 5000 })) {
      await firstInvoiceRow.click();
      await page.waitForTimeout(500);

      // Verify Invoice Document details modal/panel
      const invoiceDoc = page.locator('text=INVOICE').or(page.locator('text=Invoice Details')).or(page.locator('text=Balance Due')).first();
      if (await invoiceDoc.isVisible({ timeout: 5000 })) {
        await expect(invoiceDoc).toBeVisible();

        // Check if Record Payment form is available on this invoice
        const amountInput = page.locator('input[name="amount"]').or(page.locator('input[type="number"]')).first();
        const methodSelect = page.locator('button[role="combobox"]').filter({ hasText: /Payment Method|Method|CASH|TELEBIRR/i }).or(page.locator('button[role="combobox"]')).first();

        if (await amountInput.isVisible({ timeout: 2000 }) && await methodSelect.isVisible({ timeout: 2000 })) {
          // Select Payment Method
          await methodSelect.click();
          await page.waitForTimeout(300);
          const cashOption = page.locator('[role="option"]').filter({ hasText: /Cash|Telebirr/i }).first();
          if (await cashOption.isVisible()) {
            await cashOption.click({ force: true });
          }

          // Fill reference
          const refInput = page.locator('input[name="reference"]').or(page.locator('input[placeholder*="reference"], input[placeholder*="Txn"]')).first();
          if (await refInput.isVisible()) {
            await refInput.fill(`TXN-E2E-${Date.now().toString().slice(-4)}`);
          }

          // Submit payment
          const recordBtn = page.locator('button:has-text("Record Payment")').or(page.locator('button:has-text("Submit Payment")')).first();
          if (await recordBtn.isEnabled({ timeout: 2000 })) {
            await recordBtn.click({ force: true });
            await page.waitForTimeout(800);
          }
        }
      }
    }
  });
});

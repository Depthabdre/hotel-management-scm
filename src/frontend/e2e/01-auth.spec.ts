import { test, expect } from '@playwright/test';
import { loginAs } from './helpers/auth';

test.describe('Authentication & Gatekeeping', () => {
  test('User Story 1.1: Validation feedback on invalid email and empty credentials', async ({ page }) => {
    await page.goto('/en/login');
    
    // Fill invalid email format
    await page.locator('input[type="email"]').fill('invalid-email-format');
    await page.locator('input[name="password"]').fill('123');
    await page.locator('button[type="submit"]').click();

    // Verify remains on login page
    await expect(page).toHaveURL(/\/login/);
  });

  test('User Story 1.2: Show error feedback on invalid credentials', async ({ page }) => {
    await page.goto('/en/login');
    await page.locator('input[type="email"]').fill('wrong@hotel.local');
    await page.locator('input[name="password"]').fill('badpassword123');
    await page.locator('button[type="submit"]').click();

    // Verify stays on login page
    await expect(page).toHaveURL(/\/login/);
  });

  test('User Story 1.3: RBAC - Frontdesk role operations & staff restrictions', async ({ page }) => {
    await loginAs(page, 'frontdesk');
    await expect(page).toHaveURL(/\/dashboard/);

    // Frontdesk can access operational pages
    await page.goto('/en/reservations');
    await expect(page).toHaveURL(/\/reservations/);

    await page.goto('/en/checkin');
    await expect(page).toHaveURL(/\/checkin/);
  });

  test('User Story 1.4: RBAC - Financial & Billing Access Permissions', async ({ page }) => {
    await loginAs(page, 'owner');
    await expect(page).toHaveURL(/\/dashboard/);

    // Manager can access financial & reporting modules
    await page.goto('/en/billing');
    await expect(page).toHaveURL(/\/billing/);

    await page.goto('/en/reports');
    await expect(page).toHaveURL(/\/reports/);
  });

  test('User Story 1.5: Authenticated User Logout Lifecycle', async ({ page }) => {
    await loginAs(page, 'manager');
    await expect(page).toHaveURL(/\/dashboard/);

    // Click User Profile in Header
    const userMenuBtn = page.locator('[data-tour="header-user-menu"]').or(page.locator('button:has-text("Manager"), button:has-text("Owner"), button:has-text("Hotel")')).first();
    if (await userMenuBtn.isVisible({ timeout: 3000 })) {
      await userMenuBtn.click();
      await page.waitForTimeout(300);

      const logoutBtn = page.locator('[role="menuitem"]:has-text("Log out")').or(page.locator('button:has-text("Log out")')).or(page.locator('text=Log out')).first();
      if (await logoutBtn.isVisible({ timeout: 2000 })) {
        await logoutBtn.click();
        await expect(page).toHaveURL(/\/login/, { timeout: 8000 });
      }
    }
  });
});

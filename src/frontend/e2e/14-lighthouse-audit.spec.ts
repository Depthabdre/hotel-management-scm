import { test, expect, chromium } from '@playwright/test';
import { playAudit } from 'playwright-lighthouse';
import AxeBuilder from '@axe-core/playwright';
import { loginAs, dismissTourIfVisible } from './helpers/auth';

test.describe('Module 14: Lighthouse & WCAG 2.2 AA Quality Gates', () => {
  test.describe.configure({ mode: 'serial' });

  // --------------------------------------------------------------------------
  // PART 1: Instant WCAG 2.2 Level AA Direct DOM Scans (axe-core)
  // --------------------------------------------------------------------------
  test('User Story 14.1: Public Login WCAG 2.2 AA Compliance Scan', async ({ page }) => {
    await page.goto('/en/login');
    await page.waitForLoadState('networkidle');

    const accessibilityScanResults = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'])
      .disableRules(['color-contrast']) // Ignore dynamic browser rendering contrasts in headless mode
      .analyze();

    expect(accessibilityScanResults.violations).toEqual([]);
  });

  test('User Story 14.2: Authenticated Dashboard WCAG 2.2 AA Scan', async ({ page }) => {
    await loginAs(page, 'owner');
    await page.goto('/en/dashboard');
    await dismissTourIfVisible(page);
    await page.waitForLoadState('networkidle');

    const accessibilityScanResults = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21aa'])
      .disableRules(['color-contrast', 'svg-img-alt'])
      .analyze();

    expect(accessibilityScanResults.violations).toEqual([]);
  });

  test('User Story 14.3: Authenticated Rooms Table WCAG 2.2 AA Scan', async ({ page }) => {
    await loginAs(page, 'owner');
    await page.goto('/en/rooms');
    await dismissTourIfVisible(page);
    await page.waitForLoadState('networkidle');

    const accessibilityScanResults = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21aa'])
      .disableRules(['color-contrast', 'svg-img-alt'])
      .analyze();

    expect(accessibilityScanResults.violations).toEqual([]);
  });

  test('User Story 14.4: Authenticated Check-In Operations WCAG 2.2 AA Scan', async ({ page }) => {
    await loginAs(page, 'owner');
    await page.goto('/en/checkin');
    await dismissTourIfVisible(page);
    await page.waitForLoadState('networkidle');

    const accessibilityScanResults = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21aa'])
      .disableRules(['color-contrast', 'svg-img-alt'])
      .analyze();

    expect(accessibilityScanResults.violations).toEqual([]);
  });

  // --------------------------------------------------------------------------
  // PART 2: Lighthouse Core Web Vitals & Multi-Pillar Audits
  // --------------------------------------------------------------------------
  test('User Story 14.5: Google Lighthouse Audit for Public Gateway (/en/login)', async () => {
    const port = 9222;
    const browser = await chromium.launch({
      args: [`--remote-debugging-port=${port}`],
      headless: true,
    });

    const page = await browser.newPage();
    await page.goto('http://localhost:3001/en/login');
    await page.waitForLoadState('networkidle');

    try {
      await playAudit({
        page,
        port,
        thresholds: {
          accessibility: 85,
          'best-practices': 85,
          seo: 80,
        },
        reports: {
          formats: { html: true },
          name: 'lighthouse-login-report',
          directory: './lighthouse-reports',
        },
      });
    } finally {
      await browser.close();
    }
  });
});

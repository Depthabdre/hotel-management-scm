import { Page } from '@playwright/test';

export interface TestUser {
  email: string;
  password: string;
  role: 'OWNER' | 'MANAGER' | 'FRONT_DESK' | 'ACCOUNTANT';
  defaultPath: string;
}

export const TEST_USERS: Record<string, TestUser> = {
  manager: {
    email: 'manager@hotel.local',
    password: 'password123',
    role: 'MANAGER',
    defaultPath: '/en/dashboard',
  },
  owner: {
    email: 'owner@hotel.local',
    password: 'password123',
    role: 'OWNER',
    defaultPath: '/en/dashboard',
  },
  frontdesk: {
    email: 'frontdesk@hotel.local',
    password: 'password123',
    role: 'FRONT_DESK',
    defaultPath: '/en/dashboard',
  },
  accountant: {
    email: 'accountant@hotel.local',
    password: 'password123',
    role: 'ACCOUNTANT',
    defaultPath: '/en/dashboard',
  },
};

/**
 * Dismiss any active guidance tour popover or modal
 */
export async function dismissTourIfVisible(page: Page) {
  try {
    const skipBtn = page.locator('button:has-text("Skip Tour"), button:has-text("Skip for Now"), button:has-text("Close guide"), button:has-text("Skip"), button:has-text("Got it"), [aria-label="Close tour"], [aria-label="Close guide"]');
    if (await skipBtn.first().isVisible({ timeout: 1500 })) {
      await skipBtn.first().click({ force: true });
    }
  } catch {
    // No tour active
  }
}

/**
 * Logs in with a specified user role and ensures successful navigation
 */
export async function loginAs(page: Page, userKey: keyof typeof TEST_USERS = 'manager') {
  const user = TEST_USERS[userKey];
  await page.goto('/en/login');

  // Fill credentials
  await page.locator('input[type="email"]').fill(user.email);
  await page.locator('input[name="password"]').fill(user.password);

  // Click submit
  await page.locator('button[type="submit"]').click();

  // Wait for navigation away from login
  await page.waitForURL((url) => !url.pathname.includes('/login'), { timeout: 15_000 });

  // Mark all guidance tours as completed so modals do not interrupt tests
  try {
    await page.evaluate(() => {
      const allPages = {
        GLOBAL_NAVIGATION: true,
        DASHBOARD: true,
        ROOMS: true,
        RESERVATIONS: true,
        CHECKIN: true,
        STAFF: true,
        SEASONAL_PRICING: true,
        HOUSEKEEPING: true,
        BILLING: true,
        REPORTS: true,
        SETTINGS: true,
      };
      localStorage.setItem('horan_hms_guidance_store_v3', JSON.stringify({
        state: {
          seenPagesByUser: {
            '1': allPages,
            '2': allPages,
            '3': allPages,
            '4': allPages,
            '5': allPages,
            'default': allPages,
            'anonymous': allPages,
          },
        },
        version: 0,
      }));
    });
  } catch {
    // Ignore if evaluation failed
  }

  // Dismiss guidance tour if it appears
  await dismissTourIfVisible(page);
}

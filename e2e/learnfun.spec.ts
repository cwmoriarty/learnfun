import { expect, test, type Page } from '@playwright/test';

/**
 * Intercepts /api/* during automated E2E runs so Playwright NEVER mutates
 * production Cloudflare D1 while still exercising full client/offline flows.
 */
async function isolateApiFromProduction(page: Page) {
  await page.route('**/api/passcode/register', async (route) => {
    const body = route.request().postDataJSON() as { family?: Record<string, unknown> } | null;
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        ok: true,
        syncCode: 'TEST-E2E0-MOCK-2345',
        revision: 1,
        family: body?.family ?? {},
      }),
    });
  });
  await page.route('**/api/sync/**', async (route) => {
    const body = route.request().postDataJSON?.() as { family?: Record<string, unknown> } | null;
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        ok: true,
        revision: 2,
        accepted: 1,
        trials: [],
        family: body?.family ?? {},
      }),
    });
  });
  await page.route('**/api/telemetry/error', async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({ ok: true }),
    });
  });
}

async function createPlayer(
  page: Page,
  name: string,
  avatarLabel: string,
  jacketLabel: string
): Promise<string> {
  const newPlayerBtn = page.getByRole('button', { name: /New player|Add player/i }).first();
  await newPlayerBtn.click();

  await page.getByLabel('Name or nickname').fill(name);
  await page.getByRole('group', { name: 'Choose avatar' }).getByRole('button', { name: avatarLabel, exact: true }).click();
  await page.getByRole('group', { name: 'Choose jacket' }).getByRole('button', { name: jacketLabel, exact: true }).click();
  await page.getByRole('button', { name: 'Choose 5 pictures' }).click();

  await page.getByRole('button', { name: 'Suggest 5 pictures' }).click();
  const codeText = (await page.locator('.passcode-number-value').textContent())?.trim() ?? '';
  expect(codeText).toMatch(/^\d{3}-\d{4}$/);

  await page.getByRole('button', { name: 'Save profile' }).click();
  await expect(page.getByRole('button', { name: new RegExp(`Signed in as ${name}`, 'i') })).toBeVisible();
  return codeText;
}

async function expectZeroVerticalScroll(page: Page) {
  const metrics = await page.evaluate(() => ({
    scrollHeight: document.documentElement.scrollHeight,
    innerHeight: window.innerHeight,
  }));
  expect(metrics.scrollHeight).toBeLessThanOrEqual(metrics.innerHeight);
}

test.describe('learnfun Production E2E Suite', () => {
  test('full child, sibling turn-taking, SEL, worlds, toy shelf, free play, and clinical parent review flow', async ({
    page,
  }) => {
    const consoleErrors: string[] = [];
    page.on('console', (msg) => {
      if (msg.type() === 'error') consoleErrors.push(msg.text());
    });
    page.on('pageerror', (err) => consoleErrors.push(err.message));

    await isolateApiFromProduction(page);
    await page.goto('/');
    await expectZeroVerticalScroll(page);

    // 1. Create first Dragon sibling (Mia, Berry Red) -> enters Playroom with 1 starter toy & zero scroll
    const miaCode = await createPlayer(page, 'Mia', 'Dragon', 'Berry Red');
    await expectZeroVerticalScroll(page);
    await expect(page.getByRole('button', { name: 'Toy shelf (1)' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Body & Storm' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Two Shoes' })).toBeVisible();
    await expect(page.getByRole('group', { name: 'Adventure worlds' })).toBeVisible();

    // Verify accidental text-selection & right-click protection on kid views
    const protections = await page.evaluate(() => {
      const ev = new MouseEvent('contextmenu', { bubbles: true, cancelable: true });
      document.body.dispatchEvent(ev);
      return {
        userSelect: getComputedStyle(document.body).userSelect,
        contextMenuPrevented: ev.defaultPrevented,
      };
    });
    expect(protections.userSelect).toBe('none');
    expect(protections.contextMenuPrevented).toBe(true);

    // 2. Sign out -> create second Dragon sibling (Leo, Raincoat) -> 1-tap turn-taking swap back to Mia!
    await page.getByRole('button', { name: 'Sign out' }).click();
    await expectZeroVerticalScroll(page);
    // Lock screen must default to 5-category ST Math passcode and never show "backwards"
    await expect(page.getByText(/1 of 5 · Pick an animal/i)).toBeVisible();
    await expect(page.getByText(/backwards/i)).toHaveCount(0);

    await createPlayer(page, 'Leo', 'Dragon', 'Raincoat');
    await expect(page.getByRole('button', { name: 'Switch turn to Mia' })).toBeVisible();

    // 1-tap turn switch to Mia
    await page.getByRole('button', { name: 'Switch turn to Mia' }).click();
    await expect(page.getByRole('button', { name: /Signed in as Mia/i })).toBeVisible();

    // 3. Toy Shelf starter toy & body-portal fly-around animation
    await page.getByRole('button', { name: 'Toy shelf (1)' }).click();
    await expectZeroVerticalScroll(page);
    await page.getByRole('button', { name: /Wood Top/i }).click();
    await expect(page.locator('.roaming-toy-actor')).toBeVisible();
    // Circular Home icon button returns to Playroom (no dry "< Back")
    await page.getByRole('button', { name: 'Playroom' }).click();

    // 4. Sun & Moon hides Hint & opens Calm Corner cleanly
    await page.getByRole('button', { name: 'Sun & Moon' }).click();
    await expectZeroVerticalScroll(page);
    await expect(page.getByRole('button', { name: 'Hint' })).toHaveCount(0);
    await page.getByRole('button', { name: 'Open Calm Corner' }).click();
    await expect(page.getByRole('dialog', { name: 'Calm Corner' })).toBeVisible();
    await page.getByRole('button', { name: 'Ready to play' }).click();
    await page.getByRole('button', { name: 'Playroom' }).click();

    // 5. Neurodivergent SEL games: Body & Storm + Two Shoes
    await page.getByRole('button', { name: 'Body & Storm' }).click();
    await expectZeroVerticalScroll(page);
    await expect(page.getByRole('button', { name: 'Read aloud' })).toBeVisible();
    await page.getByRole('button', { name: 'Playroom' }).click();

    await page.getByRole('button', { name: 'Two Shoes' }).click();
    await expectZeroVerticalScroll(page);
    await expect(page.getByRole('button', { name: 'Read aloud' })).toBeVisible();
    await page.getByRole('button', { name: 'Playroom' }).click();

    // 6. Free Play: Drawing Pad, 4x4 Picture Puzzle, Music Loom (8 instruments + SK-1 Voice)
    await page.getByRole('button', { name: 'Drawing Pad' }).click();
    await expectZeroVerticalScroll(page);
    await expect(page.locator('canvas[aria-label="Drawing pad canvas"]')).toBeVisible();

    await page.getByRole('button', { name: 'Picture Puzzle' }).click();
    await expectZeroVerticalScroll(page);
    await expect(page.getByRole('grid', { name: '4 by 4 picture puzzle board' })).toBeVisible();

    await page.getByRole('button', { name: 'Music Loom' }).click();
    await expectZeroVerticalScroll(page);
    await page.getByRole('button', { name: 'SK-1 Voice' }).click();
    await expect(page.locator('button[aria-label^="Record voice"]')).toHaveCount(6);
    await page.getByRole('button', { name: 'Playroom' }).click();

    // 7. Parent Mode via 7-digit Passcode Number -> Passcodes + Clinical Review + Privacy/COPPA
    await page.getByRole('button', { name: 'Sign out' }).click();
    await page.getByRole('button', { name: 'Number' }).click();
    await page.getByLabel('Enter the 7-digit passcode number').fill(miaCode);
    await page.getByRole('button', { name: 'Sign in as parent' }).click();

    await expect(page.getByRole('heading', { name: /Parent Mode · Mia/i })).toBeVisible();

    await page.getByRole('tab', { name: /Passcodes \(2\)/i }).click();
    await expect(page.getByText('All players on this device (2)')).toBeVisible();

    await page.getByRole('tab', { name: 'Clinical Review' }).click();
    await expect(page.getByText('Clinical & Psychometric Evaluation Framework')).toBeVisible();
    await expect(page.getByText('Feelings & Perspective')).toBeVisible();
    await expect(page.getByText(/Off-Screen Transfer Quests/i)).toBeVisible();

    await page.getByRole('button', { name: 'Privacy & COPPA' }).click();
    await expect(page.getByRole('dialog', { name: /Privacy, COPPA/i })).toBeVisible();
    await page.getByRole('button', { name: 'Close', exact: true }).click();

    expect(consoleErrors).toEqual([]);
  });
});

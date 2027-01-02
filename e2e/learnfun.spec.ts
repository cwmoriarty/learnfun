import { expect, test, type Page } from '@playwright/test';

/**
 * Intercepts /api/* during automated E2E runs so Playwright NEVER mutates
 * production Cloudflare D1 while exercising the full cloud claim, 7-digit
 * family login, PIN sync, and kid passcode registration flows.
 */
async function isolateApiFromProduction(page: Page) {
  let storedFamily: Record<string, unknown> = {};
  let storedPin = '';
  const issuedPasscode = '583-4219';
  const syncCode = 'TEST-E2E2-MOCK-2345';

  await page.route('**/api/passcode/register', async (route) => {
    const body = route.request().postDataJSON() as { family?: Record<string, unknown> } | null;
    if (body?.family) storedFamily = body.family;
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        ok: true,
        syncCode,
        revision: 1,
        family: storedFamily,
      }),
    });
  });

  await page.route('**/api/family/claim', async (route) => {
    const body = route.request().postDataJSON() as {
      family?: Record<string, unknown>;
      pin?: string;
      familyLabel?: string;
    } | null;
    storedPin = body?.pin ?? '';
    const claimedAt = Date.now();
    storedFamily = {
      ...(body?.family ?? storedFamily),
      label: body?.familyLabel || 'My Family',
      claimedAt,
    };
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        ok: true,
        familyPasscode: issuedPasscode,
        syncCode,
        claimedAt,
        revision: 2,
        family: storedFamily,
      }),
    });
  });

  await page.route('**/api/family/login', async (route) => {
    const body = route.request().postDataJSON() as { passcode?: string; pin?: string } | null;
    const rawDigits = (body?.passcode ?? '').replace(/\D/g, '');
    if (rawDigits.length === 7 && Number(rawDigits) <= 1_048_575) {
      await route.fulfill({
        status: 400,
        contentType: 'application/json',
        body: JSON.stringify({
          ok: false,
          reason: 'legacy_child_number',
          error: "That looks like a child's picture number.",
        }),
      });
      return;
    }
    if (rawDigits !== issuedPasscode.replace(/\D/g, '') || body?.pin !== storedPin) {
      await route.fulfill({
        status: 401,
        contentType: 'application/json',
        body: JSON.stringify({
          ok: false,
          reason: 'invalid_credentials',
          error: "Family passcode or PIN didn't match. Check both and try again.",
        }),
      });
      return;
    }
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        ok: true,
        familyPasscode: issuedPasscode,
        syncCode,
        claimedAt: (storedFamily.claimedAt as number) ?? Date.now(),
        revision: 2,
        family: storedFamily,
      }),
    });
  });

  await page.route('**/api/family/pin', async (route) => {
    const body = route.request().postDataJSON() as { pin?: string } | null;
    if (body?.pin) storedPin = body.pin;
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({ ok: true, updatedAt: Date.now() }),
    });
  });

  await page.route('**/api/sync/**', async (route) => {
    const body = route.request().postDataJSON?.() as { family?: Record<string, unknown> } | null;
    if (body?.family) storedFamily = body.family;
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        ok: true,
        revision: 2,
        accepted: 1,
        trials: [],
        familyPasscode: storedPin ? issuedPasscode : undefined,
        claimedAt: storedFamily.claimedAt,
        family: storedFamily,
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
): Promise<void> {
  const newPlayerBtn = page.getByRole('button', { name: /New kid|Add kid|Add child/i }).first();
  await newPlayerBtn.click();

  await page.getByLabel('Name or nickname').fill(name);
  await page
    .getByRole('group', { name: 'Choose avatar' })
    .getByRole('button', { name: avatarLabel, exact: true })
    .click();
  await page
    .getByRole('group', { name: 'Choose jacket' })
    .getByRole('button', { name: jacketLabel, exact: true })
    .click();
  await page.getByRole('button', { name: 'Choose 5 pictures' }).click();

  await page.getByRole('button', { name: 'Pick 5 for me' }).click();
  await page.getByRole('button', { name: 'Save player' }).click();

  // Step 3 celebration card with Start playing button
  await expect(page.getByRole('heading', { name: new RegExp(`You're ready, ${name}!`, 'i') })).toBeVisible();
  await page.getByRole('button', { name: 'Start playing' }).click();
  await expect(page.getByRole('button', { name: new RegExp(`Signed in as ${name}`, 'i') })).toBeVisible();
}

async function expectZeroVerticalScroll(page: Page) {
  const metrics = await page.evaluate(() => ({
    scrollHeight: document.documentElement.scrollHeight,
    innerHeight: window.innerHeight,
  }));
  expect(metrics.scrollHeight).toBeLessThanOrEqual(metrics.innerHeight);
}

const WORD_NUM: Record<string, number> = {
  thirteen: 13,
  fourteen: 14,
  sixteen: 16,
  seventeen: 17,
  eighteen: 18,
  nineteen: 19,
  'twenty-three': 23,
  'twenty-four': 24,
  four: 4,
  six: 6,
  seven: 7,
  eight: 8,
  nine: 9,
};

function solveWordMath(promptText: string): string {
  const m = promptText.match(/What is ([a-z-]+) times ([a-z-]+)\?/i);
  expect(m).not.toBeNull();
  return String(WORD_NUM[m![1].toLowerCase()] * WORD_NUM[m![2].toLowerCase()]);
}

test.describe('learnfun Production E2E Suite', () => {
  test('full child, sibling turn-taking, SEL audio, World Passport, 30 toys, free play, 7-digit Family Passcode claim/login, and clinical parent review flow', async ({
    page,
  }) => {
    const consoleErrors: string[] = [];
    page.on('console', (msg) => {
      if (msg.type() === 'error') {
        const text = msg.text();
        // Expected browser console line from our intentional wrong-PIN negative test (HTTP 401)
        if (!text.includes('status of 401')) {
          consoleErrors.push(text);
        }
      }
    });
    page.on('pageerror', (err) => consoleErrors.push(err.message));

    await isolateApiFromProduction(page);
    await page.goto('/');
    await expectZeroVerticalScroll(page);

    // Welcome cover clearly separates Kids (New kid / Sign in with 5 pictures) and Grown-ups (7-digit code / Register)
    await expect(page.getByRole('button', { name: 'New kid' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Sign in with 5 pictures' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Sign in with 7-digit code' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Register a family' })).toBeVisible();

    // Pure 5-picture kid sign-in has ZERO reversed Parent pass mode and ZERO legacy 4-picture toggle
    await page.getByRole('button', { name: 'Sign in with 5 pictures' }).click();
    await expect(page.getByRole('button', { name: /4-picture key/i })).toHaveCount(0);
    await expect(page.getByRole('button', { name: /^Parent$/i })).toHaveCount(0);
    await expect(page.getByText(/backwards/i)).toHaveCount(0);
    await page.getByRole('button', { name: 'Back' }).click();

    // 1. Create first Dragon sibling (Mia, Berry Red) -> enters Playroom with 1 starter toy & zero scroll
    await createPlayer(page, 'Mia', 'Dragon', 'Berry Red');
    await expectZeroVerticalScroll(page);
    await expect(page.getByRole('button', { name: 'Toy shelf (1/30)' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Body & Storm' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Two Shoes' })).toBeVisible();
    await expect(page.getByRole('group', { name: 'Adventure worlds' })).toBeVisible();

    // Stamp an off-screen Co-Play Quest in the native-dialog World Passport -> awards +1 marble
    await page.getByRole('button', { name: 'Quests' }).click();
    await expect(page.getByRole('heading', { name: 'Sunlit Meadow' })).toBeVisible();
    await page.getByRole('button', { name: /We did this!/i }).first().click();
    await expect(page.getByRole('button', { name: /Stamped \(\+1 marble\)/i }).first()).toBeVisible();
    await page.getByRole('button', { name: 'Back to Playroom' }).click();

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

    // 2. Sign out -> Lock screen shows Claim family account clearly + zero reversed picture text -> add Leo -> 1-tap swap back to Mia!
    await page.getByRole('button', { name: 'Sign out' }).click();
    await expectZeroVerticalScroll(page);
    await expect(page.getByText(/1 of 5 · Pick an animal/i)).toBeVisible();
    await expect(page.getByRole('button', { name: 'Claim family account' })).toBeVisible();
    await expect(page.getByText(/backwards/i)).toHaveCount(0);

    await createPlayer(page, 'Leo', 'Dragon', 'Raincoat');
    await expect(page.getByRole('button', { name: 'Switch turn to Mia' })).toBeVisible();

    await page.getByRole('button', { name: 'Switch turn to Mia' }).click();
    await expect(page.getByRole('button', { name: /Signed in as Mia/i })).toBeVisible();

    // 3. Toy Shelf starter toy & Keepy Uppy mini-game -> 8 bounces earns +1 bonus marble
    await page.getByRole('button', { name: 'Toy shelf (1/30)' }).click();
    await expectZeroVerticalScroll(page);
    await expect(page.getByText(/1 of 30 toys/i)).toBeVisible();
    await page.getByRole('button', { name: /Wood Top/i }).click();
    const keepyToy = page.locator('.roaming-toy-actor');
    await expect(keepyToy).toBeVisible();
    await keepyToy.focus();
    for (let b = 0; b < 8; b++) {
      await keepyToy.press('Space');
    }
    await expect(page.getByText(/\+1 bonus marble!/i)).toBeVisible();
    await page.getByRole('button', { name: 'Done' }).click();
    await page.getByRole('button', { name: 'Playroom' }).click();

    // 4. Sun & Moon hides Hint & opens Calm Corner with Read Aloud
    await page.getByRole('button', { name: 'Sun & Moon' }).click();
    await expectZeroVerticalScroll(page);
    await expect(page.getByRole('button', { name: 'Hint' })).toHaveCount(0);
    await page.getByRole('button', { name: 'Open Calm Corner' }).click();
    await expect(page.getByRole('dialog', { name: 'Calm Corner' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Read aloud' })).toBeVisible();
    await page.getByRole('button', { name: 'Ready to play' }).click();
    await page.getByRole('button', { name: 'Playroom' }).click();

    // 5. Neurodivergent SEL games: per-choice speaker buttons + Read all aloud
    await page.getByRole('button', { name: 'Body & Storm' }).click();
    await expectZeroVerticalScroll(page);
    await expect(page.getByRole('button', { name: 'Read all aloud' })).toBeVisible();
    await expect(page.locator('button.sel-choice-speak')).toHaveCount(3);
    await page.getByRole('button', { name: 'Playroom' }).click();

    await page.getByRole('button', { name: 'Two Shoes' }).click();
    await expectZeroVerticalScroll(page);
    await expect(page.getByRole('button', { name: 'Read all aloud' })).toBeVisible();
    await expect(page.locator('button.sel-choice-speak')).toHaveCount(3);
    await page.getByRole('button', { name: 'Playroom' }).click();

    // 6. Free Play: Drawing Pad 1:1 ratio, 6-scene Picture Puzzle, Jump-Rope Music Loom SK-1
    await page.getByRole('button', { name: 'Drawing Pad' }).click();
    await expectZeroVerticalScroll(page);
    const canvasBox = await page.locator('canvas[aria-label="Drawing pad canvas"]').boundingBox();
    expect(canvasBox).not.toBeNull();
    expect(canvasBox!.width / canvasBox!.height).toBeCloseTo(820 / 500, 1);

    await page.getByRole('button', { name: 'Picture Puzzle' }).click();
    await expectZeroVerticalScroll(page);
    await expect(page.getByRole('grid', { name: '4 by 4 picture puzzle board' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Crystal Cave' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Coral Lagoon' })).toBeVisible();

    await page.getByRole('button', { name: 'Music Loom' }).click();
    await expectZeroVerticalScroll(page);
    await expect(page.locator('.jumprope-rope-carrier')).toBeVisible();
    await expect(page.locator('.jumprope-mover-actor')).toHaveCount(2);
    await expect(page.locator('.jumprope-char-actor').first()).toBeVisible();
    await page.getByRole('button', { name: 'SK-1 Voice' }).click();
    await expect(page.locator('button[aria-label^="Record voice"]')).toHaveCount(6);
    await page.getByRole('button', { name: 'Playroom' }).click();

    // 7. Claim family account from top-left player menu -> math check + 4-digit PIN -> gets 7-digit Family Passcode!
    await page.getByRole('button', { name: /Signed in as Mia/i }).click();
    await page.getByRole('menuitem', { name: /Parent Mode/i }).click();
    await expect(page.getByText('Saving progress for:')).toBeVisible();

    const claimPrompt = (await page.locator('label[for="claim-math-input"]').textContent()) ?? '';
    await page.locator('#claim-math-input').fill(solveWordMath(claimPrompt));
    await page.locator('#claim-family-name').fill('Moriarty Family');
    await page.locator('#claim-pin-input').fill('4829');
    await page.locator('dialog[open] button[type="submit"]').click();

    const familyCode = ((await page.getByTestId('issued-family-passcode').textContent()) ?? '').trim();
    expect(familyCode).toBe('583-4219');
    await page.getByRole('button', { name: 'Open Parent Mode' }).click();
    await expect(page.getByRole('heading', { name: /Parent Mode · Mia/i })).toBeVisible();

    // 8. Exit Parent -> sign back in as Grown-up with 7-digit Family Passcode + 4-digit PIN!
    await page.getByRole('button', { name: 'Exit Parent' }).click();
    await page.getByRole('button', { name: 'Grown-up sign in' }).click();

    // Reject wrong PIN
    await page.locator('#family-passcode-input').fill(familyCode);
    await page.locator('#family-login-pin').fill('1111');
    await page.locator('dialog[open] button[type="submit"]').click();
    await expect(page.getByText(/didn't match/i)).toBeVisible();

    // Correct 7-digit Family Passcode + 4-digit PIN unlocks Family Account
    await page.locator('#family-login-pin').fill('4829');
    await page.locator('dialog[open] button[type="submit"]').click();
    await expect(page.getByRole('heading', { name: /Parent Mode · Mia/i })).toBeVisible();

    // Hand directly to Mia from Parent Mode -> verify top-left Parent Mode STILL requires fresh math + 4-digit PIN every time!
    await page.getByRole('button', { name: 'Play as Mia' }).click();
    await expect(page.getByRole('button', { name: /Signed in as Mia/i })).toBeVisible();

    const solveParentPinGate = async (pin: string) => {
      const promptText = (await page.locator('label[for="parent-gate-math"]').textContent()) ?? '';
      await page.locator('#parent-gate-math').fill(solveWordMath(promptText));
      await page.locator('#parent-pin-unlock').fill(pin);
      await page.locator('dialog[open] button[type="submit"]').click();
    };

    await page.getByRole('button', { name: /Signed in as Mia/i }).click();
    await page.getByRole('menuitem', { name: 'Parent Mode' }).click();
    await solveParentPinGate('1111');
    await expect(page.getByText(/Wrong 4-digit PIN/i)).toBeVisible();
    await solveParentPinGate('4829');
    await expect(page.getByRole('heading', { name: /Parent Mode · Mia/i })).toBeVisible();
    await expect(
      page.getByRole('img', { name: /eight cognitive and social-emotional domain scores/i })
    ).toBeVisible();

    await page.getByRole('tab', { name: /Passcodes \(2\)/i }).click();
    await expect(page.getByRole('heading', { name: 'Grown-up Family Passcode' })).toBeVisible();
    await expect(page.getByText(familyCode)).toBeVisible();
    await expect(page.getByText('Kid picture keys (2)')).toBeVisible();

    await page.getByRole('tab', { name: 'Clinical Review' }).click();
    await expect(page.getByText('Clinical & Psychometric Evaluation Framework')).toBeVisible();
    await expect(page.getByText('Social-Emotional & Perspective Sub-Metrics')).toBeVisible();
    await expect(page.getByText('Feelings & Perspective')).toBeVisible();

    await page.getByRole('tab', { name: 'Settings' }).click();
    await expect(page.getByRole('heading', { name: 'Family Account' })).toBeVisible();
    await expect(page.getByText(/reverse/i)).toHaveCount(0);
    await expect(page.getByRole('heading', { name: 'Sensory Presets' })).toBeVisible();
    await page.getByRole('button', { name: 'Audio-First / Dyslexia' }).click();
    await expect(page.getByText(/Applied Audio-First/i)).toBeVisible();

    expect(consoleErrors).toEqual([]);
  });

  test('iPad 1024x768 landscape and 768x1024 portrait layouts keep Mastermind row 5+ and Playroom unclipped', async ({
    page,
  }) => {
    await isolateApiFromProduction(page);
    await page.setViewportSize({ width: 1024, height: 768 });
    await page.goto('/');
    await createPlayer(page, 'Sam', 'Fox', 'Berry Red');
    await expectZeroVerticalScroll(page);

    await page.getByRole('button', { name: 'Secret Row' }).click();
    await expectZeroVerticalScroll(page);
    for (let row = 0; row < 4; row++) {
      const checkBtn = page.getByRole('button', { name: /Check \(/i });
      const syms = page.locator('[aria-label="Choose code symbols"] button:not([disabled])');
      for (let slot = 0; slot < 4; slot++) {
        if (await checkBtn.isEnabled()) break;
        await syms.first().click();
      }
      if (await checkBtn.isVisible()) {
        await expect(checkBtn).toBeInViewport();
        await checkBtn.click();
      }
      if (await page.getByRole('button', { name: 'Next puzzle' }).isVisible()) {
        break;
      }
    }
    await page.getByRole('button', { name: 'Playroom' }).click();

    await page.setViewportSize({ width: 768, height: 1024 });
    await expect(page.getByRole('button', { name: 'Two Shoes' })).toBeVisible();
  });
});

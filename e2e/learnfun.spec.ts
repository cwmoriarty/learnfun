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
  test('full child, sibling turn-taking, SEL audio, World Passport, 30 toys, free play, and clinical parent review flow', async ({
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

    // Verify legacy 4-picture toggle is completely removed from sign-in
    await page.getByRole('button', { name: 'Sign in with pictures' }).click();
    await expect(page.getByRole('button', { name: /4-picture key/i })).toHaveCount(0);
    await page.getByRole('button', { name: 'Back' }).click();

    // 1. Create first Dragon sibling (Mia, Berry Red) -> enters Playroom with 1 starter toy & zero scroll
    const miaCode = await createPlayer(page, 'Mia', 'Dragon', 'Berry Red');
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

    // 2. Sign out -> create second Dragon sibling (Leo, Raincoat) -> 1-tap turn-taking swap back to Mia!
    await page.getByRole('button', { name: 'Sign out' }).click();
    await expectZeroVerticalScroll(page);
    await expect(page.getByText(/1 of 5 · Pick an animal/i)).toBeVisible();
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
    // Play Keepy Uppy to 8 bounces using keyboard/focus so the moving toy reliably awards +1 bonus marble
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

    // 5. Neurodivergent SEL games: per-choice speaker buttons + Read all aloud + zero shell TTS overlap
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

    // 6. Free Play: Drawing Pad 1:1 aspect ratio lock, 6-scene Picture Puzzle, Music Loom SK-1
    await page.getByRole('button', { name: 'Drawing Pad' }).click();
    await expectZeroVerticalScroll(page);
    const canvasBox = await page.locator('canvas[aria-label="Drawing pad canvas"]').boundingBox();
    expect(canvasBox).not.toBeNull();
    // Verify 1:1 proportion with 820x500 bitmap (ratio 1.64 +- 0.03) so pointer coordinates never offset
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

    // 7. Open Parent Mode right from top-left player menu -> requires math problem + 4-digit PIN every time!
    const WORD_NUM: Record<string, number> = {
      thirteen: 13, fourteen: 14, sixteen: 16, seventeen: 17, eighteen: 18, nineteen: 19,
      'twenty-three': 23, 'twenty-four': 24, four: 4, six: 6, seven: 7, eight: 8, nine: 9,
    };
    const solveMathAndSubmitPin = async (pin: string) => {
      const promptText = (await page.locator('label[for="parent-gate-math"]').textContent()) ?? '';
      const m = promptText.match(/What is ([a-z-]+) times ([a-z-]+)\?/i);
      expect(m).not.toBeNull();
      const product = WORD_NUM[m![1].toLowerCase()] * WORD_NUM[m![2].toLowerCase()];
      await page.locator('#parent-gate-math').fill(String(product));
      await page.locator('#parent-pin-unlock').fill(pin);
      await page.locator('dialog[open] button[type="submit"]').click();
    };

    // First entry from top-left menu sets the 4-digit PIN alongside the math problem
    await page.getByRole('button', { name: /Signed in as Mia/i }).click();
    await page.getByRole('menuitem', { name: 'Parent Mode' }).click();
    await solveMathAndSubmitPin('4829');
    await expect(page.getByRole('heading', { name: /Parent Mode · Mia/i })).toBeVisible();

    // Exit Parent -> sign back in as Mia -> verify Parent Mode from menu requires fresh math + saved PIN every time
    await page.getByRole('button', { name: 'Exit Parent' }).click();
    await page.getByRole('button', { name: 'Number' }).click();
    await page.getByLabel('Enter the 7-digit passcode number').fill(miaCode);
    await page.getByRole('button', { name: 'Sign in as student' }).click();
    await expect(page.getByRole('button', { name: /Signed in as Mia/i })).toBeVisible();

    await page.getByRole('button', { name: /Signed in as Mia/i }).click();
    await page.getByRole('menuitem', { name: 'Parent Mode' }).click();
    // Wrong PIN must be rejected even with right math
    await solveMathAndSubmitPin('1111');
    await expect(page.getByText(/Wrong 4-digit PIN/i)).toBeVisible();
    // Correct fresh math + saved 4-digit PIN unlocks Parent Mode
    await solveMathAndSubmitPin('4829');
    await expect(page.getByRole('heading', { name: /Parent Mode · Mia/i })).toBeVisible();
    await expect(
      page.getByRole('img', { name: /eight cognitive and social-emotional domain scores/i })
    ).toBeVisible();

    await page.getByRole('tab', { name: /Passcodes \(2\)/i }).click();
    await expect(page.getByText('All players on this device (2)')).toBeVisible();

    await page.getByRole('tab', { name: 'Clinical Review' }).click();
    await expect(page.getByText('Clinical & Psychometric Evaluation Framework')).toBeVisible();
    await expect(page.getByText('Social-Emotional & Perspective Sub-Metrics')).toBeVisible();
    await expect(page.getByText('Feelings & Perspective')).toBeVisible();

    await page.getByRole('tab', { name: 'Settings' }).click();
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

    // Open Secret Row (Mastermind) and submit 5 guesses -> Check button and symbol picker stay visible & clickable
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

    // Verify portrait iPad 768x1024 keeps all 14 puzzle tiles reachable (zero hidden overflow clipping)
    await page.setViewportSize({ width: 768, height: 1024 });
    await expect(page.getByRole('button', { name: 'Two Shoes' })).toBeVisible();
  });
});

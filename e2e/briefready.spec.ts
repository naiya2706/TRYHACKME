import { expect, test } from '@playwright/test';
import { decodeConfirmationPayload } from '../src/lib/shareLinks';

let externalRequests: string[];
let pageErrors: string[];

test.beforeEach(async ({ page, baseURL }) => {
  externalRequests = [];
  pageErrors = [];
  const allowedOrigin = new URL(baseURL!).origin;
  await page.addInitScript(() => {
    sessionStorage.setItem('briefready:landing-seen', 'true');
  });
  page.on('request', (request) => {
    if (new URL(request.url()).origin !== allowedOrigin) {
      externalRequests.push(request.url());
    }
  });
  page.on('pageerror', (error) => pageErrors.push(error.message));
  await page.goto('/');
  await expect(page.getByRole('dialog', { name: 'Start with the client’s words' })).toBeVisible();
  await page.keyboard.press('Escape');
});

test.afterEach(() => {
  expect(externalRequests).toEqual([]);
  expect(pageErrors).toEqual([]);
});

test('generates a quote-grounded brief', async ({ page }) => {
  const request = page.getByRole('textbox', { name: 'Client project request' });
  await request.fill('Build a modern website with 5 pages and a contact form.');
  await page.getByRole('button', { name: 'Generate brief' }).click();

  await expect(page.getByRole('region', { name: 'Original request' })).toBeVisible();
  await expect(page.locator('blockquote').first()).toContainText('5 pages');
  await expect(page.getByRole('heading', { name: 'Build a modern website with 5 pages and a contact form.' })).toBeVisible();

  await page.reload();
  await expect(page.getByRole('region', { name: 'Original request' })).toBeVisible();
  await expect(page.locator('blockquote').first()).toContainText('5 pages');
});

test('keeps question metadata readable on a narrow mobile viewport', async ({ page }) => {
  await page.setViewportSize({ width: 335, height: 812 });
  await page.getByRole('textbox', { name: 'Client project request' }).fill('Build a clinic website.');
  await page.getByRole('button', { name: 'Generate brief' }).click();

  const metadata = page.locator('.question-metadata').first();
  await expect(metadata).toBeVisible();
  const measurements = await metadata.evaluate((element) => {
    const priority = element.querySelector<HTMLElement>('.question-priority-badge');
    return {
      clientWidth: element.clientWidth,
      scrollWidth: element.scrollWidth,
      priorityHeight: priority?.getBoundingClientRect().height ?? 0,
    };
  });
  expect(measurements.scrollWidth).toBeLessThanOrEqual(measurements.clientWidth + 1);
  expect(measurements.priorityHeight).toBeLessThan(32);
});

test('merges a conflicting answer and resolves it explicitly', async ({ page }) => {
  await page.getByRole('textbox', { name: 'Client project request' }).fill(
    'Build a website and launch by March 20, 2027.'
  );
  await page.getByRole('button', { name: 'Generate brief' }).click();
  await page.getByRole('textbox', { name: 'Paste the client’s reply to update this brief' }).fill(
    'Launch by April 15, 2027.'
  );
  await page.getByRole('button', { name: 'Merge reply' }).click();

  await expect(page.getByRole('heading', { name: 'Conflicting client details' })).toBeVisible();
  await expect(page.getByText('March 20, 2027', { exact: false }).first()).toBeVisible();
  await expect(page.getByText('April 15, 2027', { exact: false }).first()).toBeVisible();
  await page.getByRole('button', { name: 'Use new' }).click();
  await expect(page.getByRole('heading', { name: 'Conflicting client details' })).toHaveCount(0);
  await expect(page.locator('blockquote').first()).toContainText('April 15, 2027');
});

test('shares questions, collects client answers, and merges the reply', async ({ page, context, baseURL }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.getByRole('textbox', { name: 'Client project request' }).fill('Build a website.');
  await page.getByRole('button', { name: 'Generate brief' }).click();
  await page.getByRole('button', { name: 'More copy and export options' }).click();
  await page.getByRole('menuitem', { name: 'Share questions' }).click();

  await expect(page.getByRole('status')).toContainText('Copied client answer link');
  const shareUrl = await page.evaluate(() => navigator.clipboard.readText());
  expect(shareUrl).toContain('#/answer?d=');
  await page.goto(shareUrl);
  await expect(page.getByText('BriefReady client reply')).toBeVisible();
  await page.getByRole('textbox').first().fill('Need 5 pages.');
  await page.getByRole('button', { name: 'Copy my answers' }).click();

  await expect(page.getByRole('button', { name: /Answers copied/ })).toBeVisible();
  const reply = await page.evaluate(() => navigator.clipboard.readText());
  expect(reply).toContain('[BRIEFREADY-REPLY v1]');
  expect(reply).toContain('Q1: Need 5 pages.');
  await page.goto(baseURL!);
  await expect(page.getByRole('dialog', { name: 'Start with the client’s words' })).toBeVisible();
  await page.keyboard.press('Escape');
  await page.getByRole('textbox', { name: 'Paste the client’s reply to update this brief' }).fill(reply);
  await page.getByRole('button', { name: 'Merge reply' }).click();
  await expect(page.getByText('From client reply', { exact: true }).first()).toBeVisible();
  await expect(page.locator('blockquote').first()).toContainText('Need 5 pages');
});

test('shares confirmed items, records client choices, copies confirmation, and merges it', async ({
  page,
  context,
  baseURL,
}) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  const originalRequest =
    'Build a 5 page marketing website with a contact form. SECRET-ORIGINAL-REQUEST';
  await page.getByRole('textbox', { name: 'Client project request' }).fill(originalRequest);
  await page.getByRole('button', { name: 'Generate brief' }).click();
  await expect(page.getByRole('region', { name: 'Original request' })).toBeVisible();
  await page.locator('h2 button').click();
  await page.getByRole('textbox', { name: 'Project title' }).fill('Website scope');
  await page.getByRole('textbox', { name: 'Project title' }).press('Enter');

  await page.getByRole('button', { name: 'More copy and export options' }).click();
  await page.getByRole('menuitem', { name: 'Share for confirmation' }).click();
  await expect(page.getByRole('status')).toContainText('Copied client confirmation link');
  const confirmationUrl = await page.evaluate(() => navigator.clipboard.readText());
  expect(confirmationUrl).toContain('#/confirm?d=');
  const encoded = new URL(confirmationUrl).hash.split('=')[1];
  const shared = decodeConfirmationPayload(encoded);
  expect(shared.title).toBe('Website scope');
  expect(JSON.stringify(shared)).not.toContain('SECRET-ORIGINAL-REQUEST');
  expect(shared.items.length).toBeGreaterThanOrEqual(2);

  await page.goto(confirmationUrl);
  await expect(page.getByRole('heading', { name: 'Website scope' })).toBeVisible();
  await expect(page.getByText('SECRET-ORIGINAL-REQUEST')).toHaveCount(0);
  const confirmationItems = page.locator('fieldset');
  const itemCount = await confirmationItems.count();
  await confirmationItems.nth(0).getByRole('radio', { name: 'Agree', exact: true }).check();
  await confirmationItems.nth(1).getByRole('radio', { name: 'Disagree', exact: true }).check();
  await confirmationItems.nth(1).getByLabel('Optional note').fill('Please remove this from scope.');
  for (let index = 2; index < itemCount; index += 1) {
    await confirmationItems.nth(index).getByRole('radio', { name: 'Agree', exact: true }).check();
  }
  await page.getByRole('button', { name: 'Copy my confirmation' }).click();
  await expect(page.getByRole('button', { name: /Confirmation copied/ })).toBeVisible();
  const confirmation = await page.evaluate(() => navigator.clipboard.readText());
  expect(confirmation).toContain('[BRIEFREADY-CONFIRM v1]');

  await page.goto(baseURL!);
  await expect(page.getByRole('dialog', { name: 'Start with the client’s words' })).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('region', { name: 'Original request' })).toBeVisible();
  await page.getByRole('textbox', { name: 'Paste the client’s reply to update this brief' }).fill(
    confirmation
  );
  await page.getByRole('button', { name: 'Merge reply' }).click();
  await expect(page.getByText('Client confirmed', { exact: true }).first()).toBeVisible();
  await expect(page.getByText('Conflicting', { exact: true })).toBeVisible();
  await expect(page.getByText('Client note: Please remove this from scope.')).toBeVisible();
  await page.getByText(/Change log/).click();
  await expect(page.getByText(/Client agreed with/)).toBeVisible();
  await page.reload();
  await expect(page.getByRole('dialog', { name: 'Start with the client’s words' })).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.getByText('Client confirmed', { exact: true }).first()).toBeVisible();
  await expect(page.getByText('Conflicting', { exact: true })).toBeVisible();
  await expect(page.getByText('Client note: Please remove this from scope.')).toBeVisible();
});

test('exports a backup and imports it to restore the brief', async ({ page }, testInfo) => {
  await page.getByRole('textbox', { name: 'Client project request' }).fill('Build a bakery website.');
  await page.getByRole('button', { name: 'Generate brief' }).click();
  await page.getByRole('button', { name: 'More copy and export options' }).click();

  const pdfDownload = page.waitForEvent('download');
  await page.getByRole('menuitem', { name: 'Export PDF' }).click();
  expect((await pdfDownload).suggestedFilename()).toMatch(/\.pdf$/);

  await page.getByRole('button', { name: 'More copy and export options' }).click();
  const docxDownload = page.waitForEvent('download');
  await page.getByRole('menuitem', { name: 'Export DOCX' }).click();
  expect((await docxDownload).suggestedFilename()).toMatch(/\.docx$/);

  await page.getByRole('button', { name: 'More copy and export options' }).click();
  const markdownDownload = page.waitForEvent('download');
  await page.getByRole('menuitem', { name: 'Download .md' }).click();
  expect((await markdownDownload).suggestedFilename()).toMatch(/\.md$/);

  await page.getByRole('button', { name: 'More copy and export options' }).click();
  const backupDownload = page.waitForEvent('download');
  await page.getByRole('menuitem', { name: 'Download JSON backup' }).click();
  const backup = await backupDownload;
  expect(backup.suggestedFilename()).toMatch(/backup\.json$/);
  const backupPath = testInfo.outputPath('brief-backup.json');
  await backup.saveAs(backupPath);

  await page.getByRole('button', { name: 'Clear', exact: true }).click();
  await page.getByRole('textbox', { name: 'Client project request' }).fill('Build a portfolio website.');
  await page.getByRole('button', { name: 'Generate brief' }).click();
  await page.getByRole('button', { name: 'More copy and export options' }).click();
  await page.locator('input[type="file"]').setInputFiles(backupPath);

  await expect(page.getByText('Brief restored')).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Build a bakery website.' })).toBeVisible();
});

test('Brief Saathi uses only chat data and displays the mocked server answer', async ({ page }) => {
  let submittedPayload: Record<string, unknown> | undefined;
  await page.route('**/api/saathi', async (route) => {
    submittedPayload = route.request().postDataJSON() as Record<string, unknown>;
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({ answer: 'Confirmed items are backed by exact quotes.' }),
    });
  });

  await page.getByRole('textbox', { name: 'Client project request' }).fill(
    'Private client request: build a website for Acme.'
  );
  await page.getByRole('button', { name: 'Generate brief' }).click();
  await page.getByRole('button', { name: 'Brief Saathi' }).click();
  await expect(page.getByRole('dialog', { name: 'Brief Saathi chat helper' })).toBeVisible();
  const chatColors = await page.locator('.saathi-panel').evaluate((panel) => {
    const input = panel.querySelector('.saathi-input');
    return {
      panel: getComputedStyle(panel).backgroundColor,
      input: input ? getComputedStyle(input).backgroundColor : '',
    };
  });
  expect(chatColors.panel).toBe('rgb(11, 18, 32)');
  expect(chatColors.input).not.toBe(chatColors.panel);
  await expect(page.getByText('Your brief and request text are never sent.')).toBeVisible();
  await page.getByRole('button', { name: 'What does Confirmed mean?' }).click();

  await expect(page.getByText('Confirmed items are backed by exact quotes.')).toBeVisible();
  expect(Object.keys(submittedPayload ?? {}).sort()).toEqual(['history', 'message']);
  expect(JSON.stringify(submittedPayload)).not.toContain('Private client request');
});

test('Brief Saathi falls back to the local FAQ when its endpoint is unavailable', async ({ page }) => {
  await page.route('**/api/saathi', (route) => route.abort());
  await page.getByRole('button', { name: 'Brief Saathi' }).click();
  await page.getByRole('textbox', { name: 'Ask Brief Saathi a question' }).fill('What is BriefReady?');
  await page.getByRole('button', { name: 'Send message' }).click();

  await expect(page.getByText('Offline helper', { exact: true })).toBeVisible();
  await expect(page.getByText(/browser-based tool that turns a client request/)).toBeVisible();
});

test('Brief Saathi explains a failed Vercel function and keeps the local FAQ available', async ({
  page,
}) => {
  await page.route('**/api/saathi', (route) =>
    route.fulfill({
      status: 500,
      contentType: 'text/plain',
      body: 'FUNCTION_INVOCATION_FAILED',
    })
  );
  await page.getByRole('button', { name: 'Brief Saathi' }).click();
  await page.getByRole('textbox', { name: 'Ask Brief Saathi a question' }).fill('What is BriefReady?');
  await page.getByRole('button', { name: 'Send message' }).click();

  await expect(page.getByRole('alert')).toContainText('Vercel chat function failed (HTTP 500)');
  await expect(page.getByText('Offline helper', { exact: true })).toBeVisible();
  await expect(page.getByText(/browser-based tool that turns a client request/)).toBeVisible();
});

test('Brief Saathi identifies Gemini access errors without losing the local FAQ fallback', async ({
  page,
}) => {
  await page.route('**/api/saathi', (route) =>
    route.fulfill({
      status: 502,
      contentType: 'application/json',
      body: JSON.stringify({
        error: 'Brief Saathi could not get a reply right now.',
        upstreamStatus: 403,
      }),
    })
  );
  await page.getByRole('button', { name: 'Brief Saathi' }).click();
  await page.getByRole('textbox', { name: 'Ask Brief Saathi a question' }).fill('What is BriefReady?');
  await page.getByRole('button', { name: 'Send message' }).click();

  await expect(page.getByRole('alert')).toContainText('Gemini rejected access (provider HTTP 403)');
  await expect(page.getByText('Offline helper', { exact: true })).toBeVisible();
  await expect(page.getByText(/browser-based tool that turns a client request/)).toBeVisible();
});

test('Brief Saathi explains a Gemini network failure without dropping the local FAQ', async ({
  page,
}) => {
  await page.route('**/api/saathi', (route) =>
    route.fulfill({
      status: 502,
      contentType: 'application/json',
      body: JSON.stringify({
        error: 'Brief Saathi could not get a reply right now.',
        failureCode: 'ECONNRESET',
      }),
    })
  );
  await page.getByRole('button', { name: 'Brief Saathi' }).click();
  await page.getByRole('textbox', { name: 'Ask Brief Saathi a question' }).fill('What is BriefReady?');
  await page.getByRole('button', { name: 'Send message' }).click();

  await expect(page.getByRole('alert')).toContainText('Gemini connection failed (ECONNRESET)');
  await expect(page.getByText('Offline helper', { exact: true })).toBeVisible();
});

test('Brief Saathi error content stays inside a narrow mobile viewport', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 740 });
  await page.route('**/api/saathi', (route) =>
    route.fulfill({
      status: 502,
      contentType: 'application/json',
      body: JSON.stringify({
        error: 'Brief Saathi could not get a reply right now.',
        upstreamStatus: 404,
      }),
    })
  );
  await page.getByRole('button', { name: 'Brief Saathi' }).click();
  await page.getByRole('textbox', { name: 'Ask Brief Saathi a question' }).fill('What is BriefReady?');
  await page.getByRole('button', { name: 'Send message' }).click();
  await expect(page.getByRole('alert')).toContainText('Gemini could not find the configured model');

  const layout = await page.locator('.saathi-panel').evaluate((panel) => {
    const bounds = panel.getBoundingClientRect();
    const error = panel.querySelector<HTMLElement>('.saathi-error');
    return {
      left: bounds.left,
      right: bounds.right,
      layoutWidth: document.documentElement.clientWidth,
      horizontalOverflow: document.documentElement.scrollWidth > document.documentElement.clientWidth,
      errorOverflows: Boolean(error && error.scrollWidth > error.clientWidth),
    };
  });
  expect(layout.left).toBeGreaterThanOrEqual(0);
  expect(layout.right).toBeLessThanOrEqual(layout.layoutWidth);
  expect(layout.horizontalOverflow).toBe(false);
  expect(layout.errorOverflows).toBe(false);
});

test('recovers corrupted storage and handles edge-case input, repeated actions, and refresh', async ({
  page,
}) => {
  await page.evaluate(() => localStorage.setItem('briefready:history', '{broken'));
  await page.reload();
  await expect(page.getByRole('dialog', { name: 'Start with the client’s words' })).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('status')).toContainText('Corrupted saved data was reset safely');
  await expect.poll(() => page.evaluate(() => localStorage.getItem('briefready:history'))).toBe('[]');

  const request = page.getByRole('textbox', { name: 'Client project request' });
  const generate = page.getByRole('button', { name: 'Generate brief' });
  await expect(generate).toBeDisabled();
  await request.fill('   \n  ');
  await expect(generate).toBeDisabled();
  await request.fill('website');
  await generate.click();
  await generate.click();
  await expect(page.getByRole('region', { name: 'Original request' })).toBeVisible();

  const scriptText = '<script>window.__briefreadyPwned = true</script> Build a website 😀 वेबसाइट बनाएं';
  await request.fill(scriptText);
  await generate.click();
  expect(await page.evaluate(() => Boolean((window as Window & { __briefreadyPwned?: boolean }).__briefreadyPwned))).toBe(false);
  await expect(page.locator('blockquote').first()).toContainText('<script>');
  await expect(page.locator('blockquote').first()).toContainText('😀 वेबसाइट बनाएं');

  await request.fill('x'.repeat(50_000));
  await expect(page.getByText(/50,000 chars/)).toBeVisible();
  await generate.click();
  await expect(page.getByRole('region', { name: 'Original request' })).toBeVisible();
  await expect(page.locator('blockquote').first()).toContainText('x'.repeat(100));
  await page.reload();
  await expect(page.getByRole('dialog', { name: 'Start with the client’s words' })).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('region', { name: 'Original request' })).toBeVisible();
  await expect(page.locator('blockquote').first()).toContainText('x'.repeat(100));
});

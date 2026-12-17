import { expect, test } from '@playwright/test';

let externalRequests: string[];
let pageErrors: string[];

test.beforeEach(async ({ page, baseURL }) => {
  externalRequests = [];
  pageErrors = [];
  const allowedOrigin = new URL(baseURL!).origin;
  await page.addInitScript(() => {
    sessionStorage.setItem('briefready:landing-seen', 'true');
    localStorage.setItem('briefready:tutorial-done', 'true');
  });
  page.on('request', (request) => {
    if (new URL(request.url()).origin !== allowedOrigin) {
      externalRequests.push(request.url());
    }
  });
  page.on('pageerror', (error) => pageErrors.push(error.message));
  await page.goto('/');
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
  await page.getByRole('textbox', { name: 'Paste the client’s reply to update this brief' }).fill(reply);
  await page.getByRole('button', { name: 'Merge reply' }).click();
  await expect(page.getByText('From client reply', { exact: true }).first()).toBeVisible();
  await expect(page.locator('blockquote').first()).toContainText('Need 5 pages');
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

test('recovers corrupted storage and handles edge-case input, repeated actions, and refresh', async ({
  page,
}) => {
  await page.evaluate(() => localStorage.setItem('briefready:history', '{broken'));
  await page.reload();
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
  await page.reload();
  await expect(page.getByRole('region', { name: 'Original request' })).toBeVisible();
  await expect(page.locator('blockquote').first()).toContainText('x'.repeat(100));
});

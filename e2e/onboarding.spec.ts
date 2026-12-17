import { expect, test } from '@playwright/test';

test('a keyboard press skips the landing screen for the current session', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'Clarify before you build.' })).toBeVisible();
  await page.keyboard.press('x');

  await expect(page.getByRole('region', { name: 'Paste request' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Clarify before you build.' })).toHaveCount(0);
  expect(await page.evaluate(() => sessionStorage.getItem('briefready:landing-seen'))).toBe('true');
});

test('skipping the tutorial with Escape stores the completion flag', async ({ page }) => {
  await page.addInitScript(() => {
    sessionStorage.setItem('briefready:landing-seen', 'true');
  });
  await page.goto('/');
  await expect(page.getByRole('dialog', { name: 'Start with the client’s words' })).toBeVisible();
  await page.keyboard.press('Escape');

  await expect(page.getByRole('dialog')).toHaveCount(0);
  expect(await page.evaluate(() => localStorage.getItem('briefready:tutorial-done'))).toBe('true');
});

test('a stored tutorial done flag prevents the tutorial from opening', async ({ page }) => {
  await page.addInitScript(() => {
    sessionStorage.setItem('briefready:landing-seen', 'true');
    localStorage.setItem('briefready:tutorial-done', 'true');
  });
  await page.goto('/');

  await expect(page.getByRole('region', { name: 'Paste request' })).toBeVisible();
  await expect(page.getByRole('dialog')).toHaveCount(0);
  expect(await page.evaluate(() => localStorage.getItem('briefready:tutorial-done'))).toBe('true');

  await page.getByRole('button', { name: 'Replay tutorial' }).click();
  await expect(page.getByRole('dialog', { name: 'Start with the client’s words' })).toBeVisible();
  await page.getByRole('button', { name: 'Skip tutorial', exact: true }).click();
});

test('the guided tour advances through all eight steps and can finish', async ({ page }) => {
  await page.addInitScript(() => {
    sessionStorage.setItem('briefready:landing-seen', 'true');
  });
  await page.goto('/');

  const steps = [
    'Start with the client’s words',
    'Generate or try an example',
    'Check the source',
    'Review the draft and score',
    'Merge a client reply',
    'Send the questions',
    'Copy or export your brief',
    'Your workspace controls',
  ];
  for (const [index, title] of steps.entries()) {
    await expect(page.getByRole('dialog', { name: title })).toBeVisible();
    if (index === 5) {
      await expect(page.getByRole('menuitem', { name: 'Share questions' })).toBeVisible();
    }
    if (index < steps.length - 1) {
      await page.getByRole('button', { name: 'Next', exact: true }).click();
    }
  }

  await page.getByRole('button', { name: 'Back', exact: true }).click();
  await expect(page.getByRole('dialog', { name: 'Copy or export your brief' })).toBeVisible();
  await page.getByRole('button', { name: 'Next', exact: true }).click();
  await page.getByRole('button', { name: 'Finish', exact: true }).click();
  await expect(page.getByRole('dialog')).toHaveCount(0);
  expect(await page.evaluate(() => localStorage.getItem('briefready:tutorial-done'))).toBe('true');
});

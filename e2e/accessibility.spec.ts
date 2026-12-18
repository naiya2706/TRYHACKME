import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

test('landing, generated brief, and client answer page have no serious axe violations', async ({
  page,
  context,
}) => {
  const scans: Array<{ screen: string; violations: string[] }> = [];
  const scan = async (screen: string) => {
    const results = await new AxeBuilder({ page }).analyze();
    const violations = results.violations
      .filter((violation) => violation.impact === 'serious' || violation.impact === 'critical')
      .map((violation) =>
        `${violation.id}: ${violation.help} (${violation.nodes
          .map((node) => node.target.join(' '))
          .join(', ')})`
      );
    scans.push({ screen, violations });
    expect(violations, `${screen} accessibility violations`).toEqual([]);
  };

  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'Clarify before you build.' })).toBeVisible();
  await scan('landing');

  await page.keyboard.press('x');
  await expect(page.getByRole('dialog', { name: 'Start with the client’s words' })).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('region', { name: 'Paste request' })).toBeVisible();
  await page.getByRole('textbox', { name: 'Client project request' }).fill(
    'Build a website with 5 pages and a contact form.'
  );
  await page.getByRole('button', { name: 'Generate brief' }).click();
  await expect(page.getByRole('region', { name: 'Original request' })).toBeVisible();
  await scan('generated brief');

  await page.getByRole('button', { name: 'More copy and export options' }).click();
  await page.getByRole('menuitem', { name: 'Share questions' }).click();
  const shareUrl = await page.evaluate(() => navigator.clipboard.readText());
  expect(shareUrl).toContain('#/answer?d=');
  await page.goto(shareUrl);
  await expect(page.getByText('BriefReady client reply')).toBeVisible();
  await scan('client answer page');

  await page.goto(new URL('/', shareUrl).toString());
  await expect(page.getByRole('dialog', { name: 'Start with the client’s words' })).toBeVisible();
  await page.keyboard.press('Escape');
  await page.getByRole('button', { name: 'More copy and export options' }).click();
  await page.getByRole('menuitem', { name: 'Share for confirmation' }).click();
  const confirmationUrl = await page.evaluate(() => navigator.clipboard.readText());
  await page.goto(confirmationUrl);
  await expect(page.getByText('BriefReady client confirmation')).toBeVisible();
  await scan('client confirmation page');

  console.log(`Axe serious/critical scan results: ${JSON.stringify(scans)}`);
});

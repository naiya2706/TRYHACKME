import { expect, test, type Page } from '@playwright/test';

async function freezeLandingProgress(page: Page) {
  await page.addInitScript(() => {
    const requestAnimationFrame = window.requestAnimationFrame.bind(window);
    window.requestAnimationFrame = (callback) =>
      requestAnimationFrame(() => callback(0));
  });
}

test('a keyboard press skips the landing screen for the current session', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'Clarify before you build.' })).toBeVisible();
  await page.keyboard.press('x');

  await expect(page.getByRole('region', { name: 'Paste request' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Clarify before you build.' })).toHaveCount(0);
  await expect(page.getByRole('dialog', { name: 'Start with the client’s words' })).toBeVisible();
  expect(await page.evaluate(() => sessionStorage.getItem('briefready:landing-seen'))).toBe('true');
});

test('the landing keeps its loading progress and simplified mobile layout', async ({ page }) => {
  await freezeLandingProgress(page);
  await page.addInitScript(() => {
    Object.defineProperty(HTMLCanvasElement.prototype, 'getContext', {
      configurable: true,
      value: () => null,
    });
  });
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'Clarify before you build.' })).toBeVisible();
  await expect(page.locator('.landing-logo')).toBeVisible();
  await expect.poll(() =>
    page.locator('.landing-logo').evaluate((image: HTMLImageElement) => image.naturalWidth)
  ).toBeGreaterThan(0);
  await expect(page.getByRole('region', { name: 'Preparing your workspace' })).toBeVisible();
  await expect(page.getByRole('progressbar', { name: 'Workspace loading progress' })).toBeVisible();
  await expect(page.locator('.landing-steps')).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Skip', exact: true })).toHaveCount(0);
  await expect(page.locator('.landing-subtitle')).toHaveCount(0);
  await expect.poll(() =>
    page.locator('.landing-content').evaluate((element) =>
      element.scrollWidth <= element.clientWidth
    )
  ).toBe(true);
  await expect.poll(() =>
    page.locator('.landing-content').evaluate((element) => {
      const bounds = element.getBoundingClientRect();
      return Math.abs(bounds.left + bounds.width / 2 - window.innerWidth / 2);
    })
  ).toBeLessThan(1);
});

test('the landing automatically opens the dark-themed app and tutorial', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto('/');
  await expect(page.getByRole('region', { name: 'Paste request' })).toBeVisible({
    timeout: 15000,
  });
  await expect(page.getByRole('dialog', { name: 'Start with the client’s words' })).toBeVisible();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  await expect(page.getByRole('group', { name: 'Color theme' })).toHaveCount(0);
  expect(await page.evaluate(() => sessionStorage.getItem('briefready:landing-seen'))).toBe('true');

  await page.reload();
  await expect(page.getByRole('region', { name: 'Paste request' })).toBeVisible();
  await expect(page.getByRole('dialog')).toHaveCount(0);
});

test('mobile header keeps logo and all named controls visible without overflow', async ({ page }) => {
  await page.addInitScript(() => {
    sessionStorage.setItem('briefready:landing-seen', 'true');
  });
  await page.setViewportSize({ width: 320, height: 740 });
  await page.goto('/');
  await expect(page.getByRole('dialog', { name: 'Start with the client’s words' })).toBeVisible();
  await page.keyboard.press('Escape');

  const logo = page.getByRole('img', { name: 'BriefReady' });
  await expect(logo).toBeVisible();
  await expect(page.locator('.app-header-brand-name')).toHaveText('BriefReady');
  await expect(page.getByRole('button', { name: 'History' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Replay tutorial' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Help' })).toBeVisible();
  await page.getByRole('textbox', { name: 'Client project request' }).fill('Build a five-page website.');
  await page.getByRole('button', { name: 'Generate brief' }).click();
  await expect(page.getByRole('button', { name: /History 1/ })).toBeVisible();

  const bounds = await page.locator('.app-header-tools').evaluate((element) => {
    const rects = Array.from(element.children, (child) => child.getBoundingClientRect());
    return {
      contentFits: element.scrollWidth <= element.clientWidth,
      buttonsInViewport: rects.every((rect) => rect.left >= 0 && rect.right <= window.innerWidth),
    };
  });
  expect(bounds.contentFits).toBe(true);
  expect(bounds.buttonsInViewport).toBe(true);
});

test('the figure overlaps the app name without clipping progress on short screens', async ({ page }) => {
  await freezeLandingProgress(page);
  await page.setViewportSize({ width: 750, height: 583 });
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'Clarify before you build.' })).toBeVisible();
  const layout = await page.evaluate(() => {
    const screen = document.querySelector('.landing-screen');
    const figure = document.querySelector('.landing-particle-layer')?.getBoundingClientRect();
    const content = document.querySelector('.landing-content')?.getBoundingClientRect();
    const appName = document.querySelector('.landing-brand span')?.getBoundingClientRect();
    const progress = document.querySelector('.landing-progress')?.getBoundingClientRect();
    return {
      particleHero: screen?.classList.contains('landing-screen--particle') ?? false,
      contentCenter: content ? content.left + content.width / 2 : 0,
      viewportCenter: window.innerWidth / 2,
      figureBottom: figure?.bottom ?? 0,
      appNameBottom: appName?.bottom ?? 0,
      progressBottom: progress?.bottom ?? 0,
      progressWidth: progress?.width ?? 0,
      viewportHeight: window.innerHeight,
      background: screen ? getComputedStyle(screen).backgroundColor : '',
    };
  });
  expect(layout.progressBottom).toBeLessThanOrEqual(layout.viewportHeight);
  expect(layout.progressWidth).toBeLessThan(520);
  expect(Math.abs(layout.contentCenter - layout.viewportCenter)).toBeLessThan(1);
  if (layout.particleHero) {
    expect(layout.figureBottom).toBeGreaterThanOrEqual(layout.appNameBottom);
    expect(layout.background).toBe('rgb(0, 0, 0)');
  }
});

test('skipping the tutorial keeps it dismissed after refresh', async ({ page }) => {
  await page.addInitScript(() => {
    sessionStorage.setItem('briefready:landing-seen', 'true');
  });
  await page.goto('/');
  await expect(page.getByRole('dialog', { name: 'Start with the client’s words' })).toBeVisible();
  await expect.poll(() =>
    page.evaluate(() => JSON.parse(localStorage.getItem('briefready:history') ?? 'null'))
  ).toEqual([]);
  await expect(page.getByRole('button', { name: 'History' })).not.toContainText('1');
  await page.keyboard.press('Escape');

  await expect(page.getByRole('dialog')).toHaveCount(0);
  await expect(page.getByRole('textbox', { name: 'Client project request' })).toHaveValue('');
  await expect(page.getByRole('region', { name: 'Original request' })).toHaveCount(0);
  expect(await page.evaluate(() => localStorage.getItem('briefready:tutorial-done'))).toBeNull();

  await page.reload();
  await expect(page.getByRole('region', { name: 'Paste request' })).toBeVisible();
  await expect(page.getByRole('dialog')).toHaveCount(0);
});

test('a legacy tutorial completion flag does not prevent the tutorial from opening', async ({ page }) => {
  await page.addInitScript(() => {
    sessionStorage.setItem('briefready:landing-seen', 'true');
    localStorage.setItem('briefready:tutorial-done', 'true');
  });
  await page.goto('/');

  await expect(page.getByRole('region', { name: 'Paste request' })).toBeVisible();
  await expect(page.getByRole('dialog', { name: 'Start with the client’s words' })).toBeVisible();
  expect(await page.evaluate(() => localStorage.getItem('briefready:tutorial-done'))).toBe('true');

  await page.getByRole('button', { name: 'Skip tutorial', exact: true }).click();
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
  const targets = [
    ['[data-tour="input"]'],
    ['[data-tour="generate-actions"]'],
    ['[data-tour="original"]'],
    ['[data-tour="score"]', '[data-tour="confirmed"]', '[data-tour="unclear"]', '[data-tour="missing"]'],
    ['[data-tour="reply"]', '[data-tour="merge-reply"]'],
    ['[data-tour="questions"]', '[data-tour="share-questions"]'],
    ['[data-tour="copy-menu"]'],
    ['[data-tour="header-tools"]', '[data-tour="saathi"]'],
  ];
  for (const [index, title] of steps.entries()) {
    await expect(page.getByRole('dialog', { name: title })).toBeVisible();
    if (index === 0) {
      await expect.poll(() =>
        page.locator('.tour-tooltip').evaluate((tooltip) =>
          getComputedStyle(tooltip).backgroundColor
        )
      ).toBe('rgba(10, 17, 27, 0.97)');
    }
    await expect.poll(() => page.evaluate((selectors) => {
      const tooltip = document.querySelector<HTMLElement>('.tour-tooltip')?.getBoundingClientRect();
      if (!tooltip) return ['missing tooltip'];
      return selectors.filter((selector) => {
        const element = document.querySelector<HTMLElement>(selector);
        if (!element) return false;
        const target = element.getBoundingClientRect();
        return target.width > 0 && target.height > 0 &&
          tooltip.left < target.right && tooltip.right > target.left &&
          tooltip.top < target.bottom && tooltip.bottom > target.top;
      });
    }, targets[index])).toEqual([]);
    await expect.poll(() => page.evaluate(() => {
      const skip = document.querySelector<HTMLElement>('.tour-skip-fixed')?.getBoundingClientRect();
      const launcher = document.querySelector<HTMLElement>('.saathi-launcher')?.getBoundingClientRect();
      return Boolean(skip && launcher &&
        skip.left < launcher.right && skip.right > launcher.left &&
        skip.top < launcher.bottom && skip.bottom > launcher.top);
    })).toBe(false);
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
  expect(await page.evaluate(() => localStorage.getItem('briefready:tutorial-done'))).toBeNull();
});

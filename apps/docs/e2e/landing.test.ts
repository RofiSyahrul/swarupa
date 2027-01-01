import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { Locator, Page } from '@playwright/test';
import { expect, open, test } from './site.ts';

test('the example filters its list, and the switch stops its script', async ({ page }) => {
  await open(page, '/');
  const example = page.getByRole('region', { name: 'Example' });
  const cities = example.getByRole('listitem');
  const field = example.getByLabel('City');
  const scriptSwitch = example.getByRole('switch', { name: 'Script' });
  await expect(cities).toHaveCount(100);

  await field.fill('band');
  await expect(cities).toHaveText(['Bandung']);

  await scriptSwitch.focus();
  await page.keyboard.press('Space');
  await expect(scriptSwitch).toHaveAttribute('aria-checked', 'false');
  await expect(example.getByRole('status')).toHaveText(
    'Off. The button sends the form to the server.',
  );
  await expect(cities).toHaveCount(100);
  await field.fill('osak');
  await expect(cities).toHaveCount(100);
  await example.getByRole('button', { name: 'Search' }).click();
  await expect(page).toHaveURL('/cities?city=osak');
  await expect(page.getByRole('main').getByRole('listitem')).toHaveText(['Osaka']);
});

test('the switch starts the script again with the text of the field', async ({ page }) => {
  await open(page, '/');
  const cities = page.getByRole('region', { name: 'Example' }).getByRole('listitem');
  await page.getByRole('switch').click();
  await page.getByLabel('City').fill('lisb');
  await expect(cities).toHaveCount(100);
  await page.getByRole('switch').click();
  await expect(cities).toHaveText(['Lisbon']);
});

test('the browser code has no names of cities', async ({ page }) => {
  const scripts: Promise<string>[] = [];
  page.on('response', (response) => {
    if (response.request().resourceType() === 'script') scripts.push(response.text());
  });
  await open(page, '/');
  const code = (await Promise.all(scripts)).join('\n');
  expect(code).toContain('city-filter');
  for (const city of ['Accra', 'Bandung', 'Yogyakarta', 'Zurich']) expect(code).not.toContain(city);
});

test('the page shows the files that it runs', async ({ page }) => {
  await open(page, '/');
  for (const [name, file] of [
    ['Astro', 'city-filter.astro'],
    ['TypeScript', 'city-filter.client.ts'],
  ] as const) {
    const path = join(import.meta.dirname, '../../../examples/city-filter', file);
    const code = page.getByRole('region', { name }).locator('pre');
    expect((await code.innerText()).trim()).toBe(readFileSync(path, 'utf8').trim());
  }
});

test('each function in the list opens its own page', async ({ page }) => {
  await open(page, '/');
  const links = page.locator('landing-page dl a');
  const targets = await links.evaluateAll((all) =>
    all.map((link) => ({ name: link.textContent, path: link.getAttribute('href') ?? '' })),
  );
  const names = targets.map(({ name }) => name);
  for (const name of ['onVisible()', 'readVisible()', 'readOnEvent()', 'readAttr()']) {
    expect(names).toContain(name);
  }
  for (const { name, path } of targets.filter(({ path }) => path.startsWith('/api/'))) {
    const html = await (await page.request.get(path)).text();
    expect(html, path).toContain(`<code>${name}</code></h1>`);
  }
});

test('the page links to the comparison, the benchmarks and the limits', async ({ page }) => {
  await open(page, '/');
  for (const [name, path] of [
    ['Compare libraries', '/more/comparison'],
    ['benchmarks', '/more/benchmarks'],
    ['limits', '/more/limits'],
    ['Known limits', '/more/limits'],
  ] as const) {
    // `pages.test.ts` opens each address. A second navigation can stop a script that still loads.
    await expect(page.getByRole('link', { name, exact: true })).toHaveAttribute('href', path);
  }
});

test('the title and the first line below the heading have the tagline', async ({ page }) => {
  await open(page, '/');
  await expect(page).toHaveTitle(
    'Swarupa: tiny custom elements with signals, for HTML from any server',
  );
  const main = page.getByRole('main');
  await expect(main.getByRole('heading', { level: 1 })).toHaveText('The HTML keeps its form.');
  await expect(main.getByRole('paragraph').first()).toHaveText(
    'Tiny custom elements with signals, for HTML from any server.',
  );
});

test('"Why Swarupa" is before the functions, and each point links to its proof', async ({
  page,
}) => {
  await open(page, '/');
  const headings = page.getByRole('main').getByRole('heading', { level: 2 });
  // The example above these sections has headings too.
  expect((await headings.allTextContents()).slice(-3)).toEqual([
    'Why Swarupa',
    'A small set of functions',
    'When to use something else',
  ]);
  const points = page.getByRole('region', { name: 'Why Swarupa' }).getByRole('listitem');
  const proofs = [
    ['Any server', '/start/getting-started#with-a-cdn'],
    [
      'Under 5 KB, without dependencies',
      'https://github.com/RofiSyahrul/swarupa/tree/main/scripts/size-check',
    ],
    ['Ready for tools and coding agents', '/start/ai-agents'],
    ['Honest numbers', '/more/benchmarks'],
  ] as const;
  await expect(points).toHaveCount(proofs.length);
  for (const [index, [name, address]] of proofs.entries()) {
    const point = points.nth(index);
    await expect(point.getByRole('strong')).toHaveText(`${name}.`);
    // `pages.test.ts` opens each address of the site, and finds the heading.
    await expect(point.getByRole('link')).toHaveAttribute('href', address);
  }
});

/** Stops each animation of the page at its start, so that a slow computer cannot miss it. */
const stopAtStart = (page: Page) =>
  page.addInitScript(() => {
    const { animate } = Element.prototype;
    Element.prototype.animate = function (...options) {
      const animation = animate.apply(this, options);
      animation.pause();
      return animation;
    };
    // An animation of the CSS starts without a call.
    addEventListener('animationstart', () => {
      for (const animation of document.getAnimations()) animation.pause();
    });
  });

/** Presses the mouse button on an edge of a link at 50 ms of each animation, and releases it at 300 ms. */
async function pressEdge(page: Page, link: Locator, edge: 'top' | 'bottom') {
  const setTime = (time: number) =>
    page.evaluate((now) => {
      for (const animation of document.getAnimations()) {
        animation.currentTime = Number(animation.effect?.getTiming().delay) + now;
      }
    }, time);
  await setTime(50);
  const { x, y } = await link.evaluate((element, side) => {
    const { left, width, top, bottom } = element.getBoundingClientRect();
    return { x: left + width / 2, y: side === 'top' ? Math.ceil(top) : Math.floor(bottom) - 3 };
  }, edge);
  await page.mouse.move(x, y);
  await page.mouse.down();
  await setTime(300);
  await page.mouse.up();
}

for (const edge of ['top', 'bottom'] as const) {
  test(`a press on the ${edge} edge of a button opens its page while the page loads`, async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await stopAtStart(page);
    await open(page, '/');
    await pressEdge(page, page.getByRole('link', { name: 'Compare libraries' }), edge);
    await expect(page).toHaveURL('/more/comparison');
  });
}

test.describe('a part below the first screen', () => {
  const lastPart = (page: Page) => page.locator('[data-reveal]').last();
  const opacityOf = (page: Page) =>
    lastPart(page).evaluate((element) => Number(getComputedStyle(element).opacity));

  test('it appears one time, when the reader scrolls to it', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await open(page, '/');
    await expect.poll(() => opacityOf(page)).toBe(0);
    await lastPart(page).scrollIntoViewIfNeeded();
    await expect.poll(() => opacityOf(page)).toBe(1);
    await page.evaluate(() => scrollTo(0, 0));
    await page.waitForTimeout(200);
    expect(await opacityOf(page)).toBe(1);
  });

  test('it is visible at once for less motion, and on paper', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await open(page, '/');
    await page.waitForTimeout(200);
    expect(await opacityOf(page)).toBe(1);
    expect(await page.evaluate(() => document.getAnimations().length)).toBe(0);

    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await page.reload();
    await expect.poll(() => opacityOf(page)).toBe(0);
    await page.evaluate(() => dispatchEvent(new Event('beforeprint')));
    expect(await opacityOf(page)).toBe(1);
  });

  test('a link opens its page while its part appears', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await stopAtStart(page);
    await open(page, '/');
    await expect.poll(() => opacityOf(page)).toBe(0);
    const link = page.getByRole('link', { name: 'limits', exact: true });
    await link.evaluate((element) => element.scrollIntoView({ block: 'center' }));
    const appears = () =>
      link.evaluate((element) =>
        element
          .closest('[data-reveal]')
          ?.getAnimations()
          .some(({ effect }) => Number(effect?.getTiming().duration) > 0),
      );
    await expect.poll(appears).toBe(true);
    await pressEdge(page, link, 'bottom');
    await expect(page).toHaveURL('/more/limits');
  });

  test('it is visible when the reader comes back to it', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await open(page, '/');
    await expect.poll(() => opacityOf(page)).toBe(0);
    await lastPart(page).scrollIntoViewIfNeeded();
    await expect.poll(() => opacityOf(page)).toBe(1);
    await page.getByRole('link', { name: 'Guide', exact: true }).click();
    await expect(page).toHaveURL('/guide');
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Guide');
    await page.goBack();
    await expect(lastPart(page)).toBeInViewport();
    await expect.poll(() => opacityOf(page)).toBe(1);
  });

  test('an address of a heading in it goes to the correct position', async ({ page }) => {
    // On a larger screen, the page ends before the heading is at the top.
    await page.setViewportSize({ width: 1280, height: 400 });
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await open(page, '/');
    await expect.poll(() => opacityOf(page)).toBe(0);
    await page.evaluate(() => {
      location.hash = 'limits';
    });
    const heading = page.getByRole('heading', { name: 'When to use something else' });
    await heading.evaluate(async (element) => {
      const part = element.closest('[data-reveal]');
      while (part && getComputedStyle(part).opacity !== '1') {
        await new Promise(requestAnimationFrame);
      }
    });
    const top = await heading.evaluate((element) => element.getBoundingClientRect().top);
    // The header covers 76 pixels, and there are 16 pixels below it.
    expect(Math.abs(top - 92)).toBeLessThan(2);
  });
});

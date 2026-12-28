/**
 * The Africa Re:Membered block (asset/js/remembered*.js) in Chromium, on the
 * page its own PHP renders (tests/AfricaRememberedTest.php).
 *
 * Without 3D the block shows a relief and a still picture and reports itself
 * ready, so "every block boots" (lifecycle.spec.mjs) passes with or without it.
 * Here the 3D views are seen to draw, each way of losing them to leave the flat
 * ones, and the block's parts to answer the reader and one another.
 */
import { test, expect } from '@playwright/test';
import { blockingViolations } from './axe.mjs';

const THREE = '/asset/vendor/three.module.min.js';
const STILL = '/asset/bow-still.png';

/** Open the block and wait for its outcome: its parts by `data-ar` name, and every path requested. */
async function open(page, { theme = 'light', state = 'ready' } = {}) {
  const requests = [];
  page.on('request', (request) => requests.push(new URL(request.url()).pathname));
  // What a canvas holds: the share of its pixels that are painted, and a fingerprint of which.
  await page.addInitScript(() => {
    window.readCanvas = (name) => {
      const drawn = document.querySelector(`[data-ar="${name}"]`);
      const copy = Object.assign(document.createElement('canvas'), { width: drawn.width, height: drawn.height });
      const brush = copy.getContext('2d');
      brush.drawImage(drawn, 0, 0);
      const { data } = brush.getImageData(0, 0, copy.width, copy.height);
      let painted = 0;
      let shape = 0;
      for (let i = 3; i < data.length; i += 4) {
        if (!data[i]) continue;
        painted++;
        shape = (Math.imul(shape, 31) + i) | 0;
      }
      return { painted: painted / (copy.width * copy.height), shape };
    };
  });
  await page.goto(`/fixture/africa-remembered?theme=${theme}`);
  await expect(page.locator('.rv-remembered-loader')).toHaveAttribute('data-state', state);
  return { part: (name) => page.locator(`[data-ar="${name}"]`), requests };
}

/** Press a control and read the canvas it redraws, in the frame that draws it. */
const press = (page, control, canvas) => page.evaluate(([button, name]) => new Promise((resolve) => {
  document.querySelector(`[data-ar="${button}"]`).click();
  requestAnimationFrame(() => { resolve(window.readCanvas(name)); });
}), [control, canvas]);

test('the flight and the bow are drawn in 3D from one Three.js file, and turn', async ({ page }) => {
  const { part, requests } = await open(page);
  await expect(page.locator('[data-view="flight"]')).toHaveAttribute('aria-pressed', 'true');
  for (const [canvas, control] of [['flight', 'turn-left'], ['model', 'near']]) {
    await expect(part(canvas)).toBeVisible();
    const before = await press(page, control, canvas);
    const after = await press(page, control, canvas);
    expect(before.painted, `${canvas} is drawn`).toBeGreaterThan(0.02);
    expect(after.shape, `${canvas} follows its controls`).not.toBe(before.shape);
  }
  expect(requests.filter((path) => path.startsWith('/asset/vendor/'))).toEqual([THREE]);
  // The picture that stands in for the bow is fetched by those who see it.
  expect(requests).not.toContain(STILL);
});

test('the block takes the place kept for it, and the page stays put', async ({ page }) => {
  // Held back, one after the other: Three.js, then the word counts, which come last.
  const held = [];
  for (const url of [`**${THREE}`, '**/asset/data/fulltext/*-words.json']) {
    let release;
    const released = new Promise((resolve) => { release = resolve; });
    await page.route(url, async (route) => { await released; await route.continue(); });
    held.push(release);
  }
  await page.goto('/fixture/africa-remembered');
  const loader = page.locator('.rv-remembered-loader');
  await expect(loader).toHaveAttribute('data-state', 'loading');
  const kept = await loader.boundingBox();
  // Whatever follows the block starts below the first screen, so its arrival moves nothing in sight.
  expect(kept.y + kept.height).toBeGreaterThan(page.viewportSize().height);

  const block = page.locator('.rv-ar');
  held[0]();
  await expect(block).toBeVisible();
  const shown = await block.boundingBox();
  await expect(loader).toHaveAttribute('data-state', 'loading');
  held[1]();
  await expect(loader).toHaveAttribute('data-state', 'ready');
  expect((await block.boundingBox()).y).toBe(shown.y);
});

/** The ways to have no 3D, before the page opens or while it is read. */
const WITHOUT_3D = {
  'in a browser without WebGL': {
    before: (page) => page.addInitScript(() => {
      const { getContext } = HTMLCanvasElement.prototype;
      HTMLCanvasElement.prototype.getContext = function (type, ...options) {
        return type.startsWith('webgl') ? null : getContext.call(this, type, ...options);
      };
    }),
  },
  'when Three.js does not arrive': {
    before: (page) => page.route(`**${THREE}`, (route) => route.abort()),
  },
  'when the browser takes the graphics context back': {
    after: (page) => page.evaluate(() => {
      for (const canvas of document.querySelectorAll('[data-ar="flight"], [data-ar="model"]')) {
        canvas.getContext('webgl2').getExtension('WEBGL_lose_context').loseContext();
      }
    }),
  },
};
for (const [when, { before, after }] of Object.entries(WITHOUT_3D)) {
  test(`${when}, the atlas is a relief and the bow a picture`, async ({ page }) => {
    const errors = [];
    page.on('pageerror', (error) => errors.push(error.message));
    await before?.(page);
    const { part } = await open(page);
    await after?.(page);

    await expect(page.locator('[data-view="flight"]')).toBeHidden();
    await expect(page.locator('[data-view="relief"]')).toHaveAttribute('aria-pressed', 'true');
    await expect(part('flight')).toBeHidden();
    expect((await press(page, 'turn-left', 'sky')).painted).toBeGreaterThan(0.02);

    await expect(part('model')).toBeHidden();
    await expect(part('still')).toBeVisible();
    await expect.poll(() => part('still').evaluate((picture) => picture.naturalWidth)).toBeGreaterThan(0);
    await expect(part('orientation')).toContainText('Still view');
    await expect(part('string-pin')).toBeHidden(); // it would point at nothing

    // Both parts still answer.
    const [neighbour] = await part('neighbours').getByRole('button').allTextContents();
    await part('neighbours').getByRole('button').first().click();
    await expect(part('record-title')).toHaveText(neighbour);
    await page.getByRole('button', { name: 'Stopped', exact: true }).click();
    await expect(part('physics')).toHaveText('Stopped · 220.0 Hz');
    expect(errors).toEqual([]);
  });
}

test('a record is found by its title and chosen from the keyboard', async ({ page }) => {
  const { part } = await open(page);
  const search = page.getByLabel('Find a record');
  await search.fill('reponse 140');
  await expect(part('matches')).toContainText('1 matching record');
  await search.press('ArrowDown');
  await expect(part('matches').getByRole('button').first()).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(part('matches')).toBeHidden();
  await expect(search).toBeFocused();

  await search.fill('reponse 140');
  await search.press('Enter');
  const title = 'Chansons à réponse du Haut-Ogooué, no. 140';
  await expect(part('record-title')).toHaveText(title);
  await expect(part('record-title')).toBeFocused();
  const id = await page.evaluate((wanted) => JSON.parse(document.querySelector('.rv-remembered-data').textContent)
    .atlas.articles.find((article) => article.title === wanted).id, title);
  await expect(part('record-url')).toHaveAttribute('href', `/s/test/item/${id}`);

  // Markup in a title is read, never run.
  await search.fill('markup 11');
  await expect(part('matches').getByRole('button').first()).toHaveText(/ · A catalogue entry with <\/script> & <b>markup<\/b>, no\. 11$/);
  await expect(part('matches').locator('b')).toHaveCount(0);
});

test('a route to a search result is flown stop by stop', async ({ page }) => {
  // Each press flies to the next stop; without reduced motion they follow by themselves.
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const { part } = await open(page);
  await page.getByLabel('Find a record').fill('drums 641');
  const target = 'An interview with a maker of drums, no. 641';
  await page.getByRole('button', { name: `Route to ${target}` }).click();
  const fly = part('fly-route');
  await expect(fly).toBeFocused();
  await expect(part('route-step')).toHaveText(/^Stop 1 of \d+ · Starting record$/);
  const stops = Number((await part('route-step').textContent()).match(/of (\d+)/)[1]);
  expect(stops).toBeGreaterThan(1);
  for (let stop = 2; stop <= stops; stop++) {
    await expect(fly).toHaveText('Next stop');
    await page.keyboard.press('Enter');
    await expect(part('route-step')).toContainText(`Stop ${stop} of ${stops}`);
  }
  await expect(part('record-title')).toHaveText(target);
  await expect(fly).toHaveText('Replay');
  await page.getByRole('button', { name: 'End flight' }).click();
  await expect(part('route-control')).toBeHidden();
  await expect(fly).toBeFocused();
});

test('the flight fills the window, and Escape puts it back', async ({ page }) => {
  const { part } = await open(page);
  const expand = part('expand-flight');
  await expand.click();
  await expect(part('flight-room')).toHaveJSProperty('open', true);
  await expect(expand).toHaveText('Exit view');
  await expect.poll(() => part('flight-room').locator('.viewport').evaluate((panel) => [panel.clientWidth, panel.clientHeight]))
    .toEqual(await page.evaluate(() => [window.innerWidth, window.innerHeight]));
  expect((await press(page, 'turn-left', 'flight')).painted).toBeGreaterThan(0.02);
  await page.keyboard.press('Escape');
  await expect(part('flight-room')).toHaveJSProperty('open', false);
  await expect(page.locator('.instrument > .viewport')).toBeVisible();
  await expect(expand).toHaveText('Expand ↗');
  await expect(expand).toBeFocused();
});

/** Turn the page to paper and back, as the browser does around a print. */
async function paper(page, on) {
  if (!on) await page.emulateMedia({ media: null });
  await page.evaluate((name) => { window.dispatchEvent(new Event(name)); }, on ? 'beforeprint' : 'afterprint');
  if (on) await page.emulateMedia({ media: 'print' });
}

test('on paper the flight keeps its cloud, and its numbers their names', async ({ page }) => {
  const { part } = await open(page);
  // DRE-theme's print sheet hides every button but those whose label is content.
  await page.addStyleTag({ content: '@media print { button:not([data-print]) { display: none !important; } }' });
  await part('more-neighbours').click();
  // Firefox prints a copy of the page, long after the frame that drew the cloud.
  await page.waitForTimeout(200);
  expect((await page.evaluate(() => window.readCanvas('flight'))).painted).toBeGreaterThan(0.02);

  await paper(page, true);
  await expect(part('neighbours').getByRole('button')).toHaveCount(8);
  await expect(part('trail').getByRole('button')).toHaveCount(1);
  await expect(part('neighbours')).toHaveCSS('overflow', 'visible');
  await expect(part('neighbours')).toHaveCSS('max-height', 'none');
});

test('an expanded flight prints in its place, then fills the window again', async ({ page }) => {
  const { part } = await open(page);
  const inPlace = page.locator('.instrument > .viewport');
  await part('expand-flight').click();
  await expect(inPlace).toHaveCount(0);

  await paper(page, true);
  await expect(inPlace).toBeVisible();
  await expect(part('flight-room')).toBeHidden();

  await paper(page, false);
  await expect(part('flight-room').locator('.viewport')).toBeVisible();
  await expect(part('flight-overlay')).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(inPlace).toBeVisible();
});

test('the dark panels print their ground, each on one sheet', async ({ page }) => {
  await open(page);
  // Browsers leave backgrounds out by default, and would cut a panel in two at the foot of a sheet.
  await paper(page, true);
  const panels = page.locator('.viewport, .studio, .mount');
  await expect(panels).toHaveCount(3);
  for (const panel of await panels.all()) {
    await expect(panel).toHaveCSS('print-color-adjust', 'exact');
    await expect(panel).toHaveCSS('break-inside', 'avoid');
  }
  // The key to the score's two lines is a background as well.
  for (const swatch of await page.locator('.swatch').all()) await expect(swatch).toHaveCSS('print-color-adjust', 'exact');
});

test('the labels under the bow are read on its dark ground, whatever ink the theme gives them', async ({ page }) => {
  await open(page);
  await page.addStyleTag({ content: 'label, legend { color: rgb(38, 29, 21); }' });
  expect(await blockingViolations(page)).toEqual([]);
});

test('a question about the bow lists its articles and marks them on the atlas', async ({ page }) => {
  const { part } = await open(page);
  await page.getByRole('button', { name: 'Pitch', exact: true }).click();
  await expect(part('research-question')).toHaveText('Who decides the pitch?');
  await expect(part('findings').locator('li')).toHaveCount(3);
  await page.getByRole('button', { name: /^Title matches/ }).click();
  const found = await part('findings').locator('li').count();
  expect(found).toBeGreaterThan(3);
  await expect(page.getByRole('button', { name: `Title matches (${found})` })).toHaveAttribute('aria-pressed', 'true');
  // Some of the records have no year.
  expect((await part('findings').locator('time').allTextContents()).filter((year) => !/^(\d{4}|Undated)$/.test(year))).toEqual([]);

  await page.getByRole('link', { name: `Map selection (${found})` }).click();
  await expect(part('matched-count')).toHaveText(`Record 1 of ${found}`);
  await part('next-result').click();
  await expect(part('matched-count')).toHaveText(`Record 2 of ${found}`);
  await part('end-route').click();
  await expect(part('route-atlas')).toBeHidden();
  await expect(part('flight-overlay')).toBeFocused();
});

test('the listening desk reads two words decade by decade', async ({ page }) => {
  const { part } = await open(page);
  await page.getByRole('button', { name: '1970s', exact: true }).click();
  await expect(part('score-reading')).toHaveText(/^1970s · mbira \d+\.\d · guitar \d+\.\d per 10,000 words$/);
  await page.getByLabel('First voice').selectOption('drum');
  await expect(part('score-reading')).toHaveText(/^1970s · drum \d+\.\d · guitar /);
});

test('word counts that do not arrive cost the listening desk alone', async ({ page }) => {
  await page.route('**/asset/data/fulltext/*-words.json', (route) => route.abort());
  const { part } = await open(page, { state: 'partial' });
  await expect(part('listening')).toHaveText('The visualisation could not be loaded.');
  await expect(part('flight')).toBeVisible();
  await expect(part('model')).toBeVisible();
  await expect(part('heading')).toHaveText('Follow the bow.');
});

test('the two paths show their records, and lead back to the atlas', async ({ page }) => {
  const { part } = await open(page);
  await page.getByRole('link', { name: 'A letter' }).click();
  await expect(part('heading')).toHaveText('A letter to the students');
  await expect(part('heading')).toBeFocused();
  await expect(part('scan')).toHaveAttribute('src', '/files/large/letter.jpg');
  await expect(part('plate-source')).toHaveAttribute('href', '/s/test/item/10190');
  // The fixture's gallery has no public picture of the next one.
  await part('next').click();
  await expect(part('heading')).toHaveText('A list from 1987');
  await expect(part('scan-unavailable')).toBeVisible();
  await expect(part('scan')).toBeHidden();

  await page.getByRole('link', { name: 'Two sisters' }).click();
  await expect(part('waves')).toBeVisible();
  await page.getByRole('button', { name: '3rd harmonic' }).click();
  await expect(page.getByRole('button', { name: '3rd harmonic' })).toHaveAttribute('aria-pressed', 'true');
  await page.getByRole('link', { name: 'Explore this article in the atlas' }).click();
  await expect(part('story-link')).toHaveAttribute('href', '#instrument-2');
  await expect(part('atlas')).toBeInViewport();
});

/** What a reader opens on top of the page as it loads, one after the other. */
const STATES = {
  'search results': async (page) => page.getByLabel('Find a record').fill('drums'),
  'a route': async (page) => page.getByRole('button', { name: 'Fly a route' }).click(),
  'marked articles': async (page) => {
    await page.getByRole('button', { name: /^Title matches/ }).click();
    await page.getByRole('link', { name: /^Map selection/ }).click();
  },
  'the relief': async (page) => page.getByRole('button', { name: 'Relief' }).click(),
  'a stop with a diagram': async (page) => page.getByRole('link', { name: "A player's hands" }).click(),
  'a stop with a document': async (page) => page.getByRole('link', { name: 'A letter' }).click(),
  'the expanded flight': async (page) => {
    await page.getByRole('button', { name: 'Flight', exact: true }).click();
    await page.getByRole('button', { name: 'Expand ↗' }).click();
  },
};
for (const theme of ['light', 'dark']) {
  test(`no state of the block has a serious or critical axe violation (${theme})`, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await open(page, { theme });
    for (const [state, reach] of Object.entries(STATES)) {
      await reach(page);
      expect(await blockingViolations(page), state).toEqual([]);
    }
  });
}

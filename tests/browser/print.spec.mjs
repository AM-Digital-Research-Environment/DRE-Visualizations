/**
 * Printing (asset/js/core/print.js) in Chromium: a map reaches the sheet with
 * its pins in place, Ctrl+P loads what the reader had not scrolled to, and a
 * print from the browser's menu says what is missing.
 *
 * The events are dispatched by hand: the page is read as it stands when
 * `beforeprint` returns, which is what the browser prints.
 */
import { test, expect } from '@playwright/test';

const DASHBOARD = {
  totalItems: 3,
  types: [{ name: 'Book', value: 2 }, { name: 'Article', value: 1 }],
  languages: [{ name: 'English', value: 2 }, { name: 'French', value: 1 }],
  locations: [{ name: 'Bayreuth', lat: 49.94, lon: 11.58, value: 2, itemId: 7 }],
};

/** The dashboard fixture, its block `top` pixels down the page; window.print() is recorded. */
async function open(page, top, theme = 'light') {
  await page.addInitScript(() => {
    window.prints = [];
    window.print = () => {
      window.dispatchEvent(new Event('beforeprint'));
      const charts = [...document.querySelectorAll('[data-chart]')];
      window.prints.push({
        charts: charts.length,
        blank: charts.filter((el) => !el.querySelector('canvas')).map((el) => el.dataset.chart),
        maps: document.querySelectorAll('.rv-print-map canvas').length,
        notes: document.querySelectorAll('.rv-print-note').length,
        photo: document.querySelector('#photo').naturalWidth,
      });
      window.dispatchEvent(new Event('afterprint'));
    };
  });
  await page.route('**/s/test/dre-data/**', (route) => {
    const path = new URL(route.request().url()).pathname;
    if (path.endsWith('current.json')) return route.fulfill({ json: { generationId: '20261005T000000Z-aaaaaaaaaaaa' } });
    return path.endsWith('/test.json') ? route.fulfill({ json: DASHBOARD }) : route.fulfill({ status: 404, json: {} });
  });
  await page.route('**/fixture/dashboard*', async (route) => {
    const response = await route.fetch();
    await route.fulfill({ response, body: (await response.text()).replace('<main>', `<main style="margin-top: ${top}px">`)
      .replace('</main>', '</main><img id="photo" loading="lazy" alt="" src="/photo.svg">') });
  });
  await page.route('**/photo.svg', (route) => route.fulfill({
    contentType: 'image/svg+xml', body: '<svg xmlns="http://www.w3.org/2000/svg" width="40" height="30"/>',
  }));
  await page.goto(`/fixture/dashboard?theme=${theme}`);
}

const beforePrint = (page) => page.evaluate(() => { window.dispatchEvent(new Event('beforeprint')); });

test('a map prints as a picture, its pin on the same place at any width', async ({ page }) => {
  await open(page, 0);
  await page.evaluate(async () => {
    const ns = window.RV;
    await ns.ensureLibs({ maplibre: true });
    const host = document.createElement('div');
    host.id = 'host';
    host.style.cssText = 'width: 600px; height: 300px';
    document.body.prepend(host);
    const map = ns.createMap({
      container: host, center: [0, 0], zoom: 1, attributionControl: { customAttribution: 'Map data: Example' },
      style: { version: 8, sources: {}, layers: [{ id: 'sea', type: 'background', paint: { 'background-color': '#ff0000' } }] },
    });
    new window.maplibregl.Marker().setLngLat([40, 0]).addTo(map);
    await new Promise((resolve) => { map.once('idle', resolve); });
  });
  // The place itself, which the pin has to stay on.
  const onScreen = await page.evaluate(() => {
    const { x, y } = window.RV._liveMaps.find((entry) => entry.map.getContainer().id === 'host').map.project([40, 0]);
    return { x: x / 600, y: y / 300 };
  });
  await beforePrint(page);
  await page.emulateMedia({ media: 'print' });
  const onPaper = await page.evaluate(() => {
    document.querySelector('#host').style.width = '300px';
    const picture = document.querySelector('#host .rv-print-map canvas');
    const box = picture.getBoundingClientRect();
    const pin = document.querySelector('#host .rv-print-map .maplibregl-marker').getBoundingClientRect();
    return {
      width: box.width,
      colour: [...picture.getContext('2d').getImageData(20, 20, 1, 1).data],
      x: (pin.left + pin.width / 2 - box.left) / box.width,
      // MapLibre centres its pin 14px above the place it marks.
      y: (pin.top + pin.height / 2 + 14 - box.top) / box.height,
    };
  });
  expect(onPaper.width).toBe(300);
  expect(onPaper.colour).toEqual([255, 0, 0, 255]);
  expect(onPaper.x).toBeCloseTo(onScreen.x, 2);
  expect(onPaper.y).toBeCloseTo(onScreen.y, 2);
  await expect(page.locator('#host .rv-print-credit')).toHaveText(/Map data: Example/);
  await expect(page.locator('#host .maplibregl-canvas')).toBeHidden();

  // Back on screen nothing of it is left.
  await page.emulateMedia({ media: null });
  await page.evaluate(() => { window.dispatchEvent(new Event('afterprint')); });
  await expect(page.locator('.rv-print-map, .rv-print-credit, .rv-map-printed')).toHaveCount(0);
  await expect(page.locator('#host .maplibregl-canvas')).toBeVisible();
});

test('a dark page prints its charts in light colours, as the reader left them, and turns dark again', async ({ page }) => {
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await open(page, 0, 'dark');
  await expect(page.locator('[data-chart] canvas').first()).toBeVisible();
  await page.evaluate(() => window.RV.prepareForPrint());
  // A chart with a zoomed axis and a series switched off, built as the dashboard builds them.
  await page.evaluate(() => {
    const ns = window.RV;
    const host = document.createElement('div');
    host.id = 'zoomed';
    host.style.cssText = 'width: 600px; height: 300px';
    document.querySelector('main').prepend(host);
    ns.buildChart(() => {
      const chart = ns.initChart(host);
      chart.setOption({
        legend: {}, dataZoom: [{ type: 'slider' }], xAxis: { data: ['Alpha', 'Beta', 'Gamma', 'Delta'] }, yAxis: {},
        series: ['One', 'Two'].map((name) => ({ name, type: 'bar', data: [1, 2, 3, 4], itemStyle: { color: ns.COLORS[0] } })),
      });
      return chart;
    });
    const chart = window.echarts.getInstanceByDom(host);
    chart.dispatchAction({ type: 'dataZoom', start: 50, end: 100 });
    chart.dispatchAction({ type: 'legendUnSelect', name: 'Two' });
  });
  /** What stands on the canvas at once: pixels in the axis-label ink of either mode, and the reader's view. */
  const look = (event) => page.evaluate((name) => {
    if (name) window.dispatchEvent(new Event(name));
    const host = document.querySelector('#zoomed');
    const count = ([r, g, b]) => [...host.querySelectorAll('canvas')].reduce((total, canvas) => {
      const { data } = canvas.getContext('2d').getImageData(0, 0, canvas.width, canvas.height);
      for (let i = 0; i < data.length; i += 4) {
        if (data[i + 3] > 250 && Math.abs(data[i] - r) + Math.abs(data[i + 1] - g) + Math.abs(data[i + 2] - b) < 12) total++;
      }
      return total;
    }, 0);
    const chart = window.echarts.getInstanceByDom(host);
    const option = chart.getOption();
    return {
      lightInk: count([0x5f, 0x56, 0x50]) > 20, darkInk: count([0xb0, 0xae, 0xa7]) > 20,
      bar: option.series[0].itemStyle.color, start: Math.round(option.dataZoom[0].start), two: option.legend[0].selected.Two,
      mode: [document.documentElement, document.body].map((el) => el.dataset.theme), maps: window.RV._allMaps.length,
    };
  }, event);
  const settled = () => expect.poll(async () => (await look()).darkInk).toBe(true);
  await settled();
  const screen = await look();
  const view = { start: 50, two: false, mode: screen.mode, maps: screen.maps };
  expect(screen).toMatchObject({ lightInk: false, darkInk: true, bar: '#1fb083', start: 50, two: false });
  expect(await look('beforeprint')).toEqual({ lightInk: true, darkInk: false, bar: '#009260', ...view });
  // Nothing turned it dark behind the sheet's back once the page's observers had run.
  await page.waitForTimeout(200);
  expect((await look()).lightInk).toBe(true);
  await look('afterprint');
  await settled();
  expect(await look()).toEqual(screen);
  expect(errors).toEqual([]);
});

test('Ctrl+P loads the charts, maps and photos nobody scrolled to, then prints', async ({ page }) => {
  await open(page, 6000);
  await expect(page.locator('.dashboard-async-container')).toHaveCount(1);
  await expect(page.locator('[data-chart]')).toHaveCount(0);
  await page.keyboard.press('Control+p');
  await expect(page.locator('.rv-print-notice')).toBeVisible();
  await page.waitForFunction(() => window.prints.length > 0);
  const [sheet] = await page.evaluate(() => window.prints);
  expect(sheet.charts).toBeGreaterThan(2);
  expect(sheet.blank).toEqual([]);
  expect(sheet.maps).toBe(1);
  expect(sheet.notes).toBe(0);
  expect(sheet.photo).toBe(40);
  await expect(page.locator('.rv-print-notice')).toHaveCount(0);

  // Everything is there now: the next Ctrl+P is the browser's own.
  await page.evaluate(() => {
    document.addEventListener('keydown', (event) => { window.held = event.defaultPrevented; });
  });
  await page.keyboard.press('Control+p');
  expect(await page.evaluate(() => window.held)).toBe(false);
});

test('a print from the menu says what had not loaded', async ({ page }) => {
  await open(page, 6000);
  await expect(page.locator('.dashboard-async-container')).toHaveCount(1);
  await page.emulateMedia({ media: 'print' });
  const sheet = await page.evaluate(() => {
    window.dispatchEvent(new Event('beforeprint'));
    const seen = (selector) => [...document.querySelectorAll(selector)].filter((el) => el.checkVisibility()).length;
    return { notes: seen('.rv-print-note'), spinners: seen('.rv-async-loading') };
  });
  expect(sheet).toEqual({ notes: 1, spinners: 0 });
  // It has been asked for by now, so a second print has it.
  await page.evaluate(() => { window.dispatchEvent(new Event('afterprint')); });
  await expect(page.locator('[data-chart]').first()).toBeAttached();
  await expect(page.locator('.rv-print-note')).toHaveCount(0);
});

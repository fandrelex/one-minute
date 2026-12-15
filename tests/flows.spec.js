import { readFile } from 'node:fs/promises';
import { expect, test } from '@playwright/test';
import { beginStage, control, endStage, entry, testDate } from './browser-helpers.js';

const key = 'one-minute:state';
const readSave = page => page.evaluate(storageKey => JSON.parse(localStorage.getItem(storageKey)), key);

test('Daily recovery, second attempt becomes Training, UTC rollover and persisted preferences', async ({ page }) => {
  await page.clock.install({ time: testDate });
  await page.clock.pauseAt(new Date(testDate.getTime() + 1000));
  await page.goto(entry);
  await control(page, 'daily').click();
  await beginStage(page);
  await page.clock.runFor(230);
  await page.locator('.reaction-field .go').click();
  const initial = await readSave(page);
  const savedScore = initial.pending['2026-12-14'].active.points;
  expect(savedScore).toBeGreaterThan(0);

  await page.reload();
  await expect(control(page, 'daily')).toContainText('Daily fortsetzen');
  await control(page, 'daily').click();
  await expect(page.locator('.intro-body h1')).toHaveText('Math');
  await expect(page.locator('.recover-message')).toBeVisible();
  for (const discipline of ['Math', 'Find It', 'Memory', 'Logic']) {
    await expect(page.locator('.intro-body h1')).toHaveText(discipline);
    await beginStage(page);
    await endStage(page);
  }
  await expect(page.locator('.result-hero')).toBeVisible();
  const final = await readSave(page);
  expect(final.daily['2026-12-14']).toBe(savedScore);
  expect(final.history[0].splits[0].interrupted).toBe(true);
  await control(page, 'again').click();
  await expect(page.locator('.game-mode')).toHaveText('Daily · Training');
  await control(page, 'exit').click();

  await control(page, 'settings').click();
  await page.locator('#language').selectOption('en');
  await page.locator('[data-action="toggle"][data-id="sound"]').click();
  await expect(page.locator('[data-action="toggle"][data-id="sound"]')).toHaveAttribute('aria-checked', 'false');
  await page.reload();
  await control(page, 'settings').click();
  await expect(page.locator('#language')).toHaveValue('en');
  await expect(page.locator('[data-action="toggle"][data-id="sound"]')).toHaveAttribute('aria-checked', 'false');
  await control(page, 'home').first().click();
  await page.clock.setSystemTime(new Date('2026-12-15T00:00:00Z'));
  await page.clock.runFor(500);
  await expect(control(page, 'daily')).toContainText('Daily Challenge');
  await expect(page.locator('#daily-clock')).toHaveText('24:00:00');
});

test('one discipline uses the browser clock, text fallback and valid downloadable PNG', async ({ page }, testInfo) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'share', { value: undefined });
    Object.defineProperty(navigator, 'clipboard', {
      value: { writeText: async text => { window.copiedResult = text; } },
    });
  });
  await page.goto(entry);
  await control(page, 'training').click();
  await page.locator('[data-action="train-one"][data-id="math"]').click();
  await expect(page.locator('.intro-body h1')).toHaveText('Math');
  await page.evaluate(() => {
    let started;
    const observer = new MutationObserver(() => {
      if (started === undefined && document.querySelector('#board')) started = performance.now();
      if (started !== undefined && document.querySelector('.result-hero')) {
        window.measuredStage = performance.now() - started;
        observer.disconnect();
      }
    });
    observer.observe(document.querySelector('#app'), { childList: true });
  });
  await control(page, 'stage').click();
  await expect(page.locator('#board')).toBeVisible();
  await expect(page.locator('.answer')).toHaveCount(4);
  await expect(page.locator('.result-hero')).toBeVisible({ timeout: 15_000 });
  const duration = await page.evaluate(() => window.measuredStage);
  expect(duration).toBeGreaterThanOrEqual(11_980);
  expect(duration).toBeLessThan(12_500);
  await control(page, 'share').click();
  const text = await page.evaluate(() => window.copiedResult);
  expect(text).toContain('Math');
  expect(text).toContain('0 / 200');
  expect(text).toContain('/one-minute/');
  const [download] = await Promise.all([
    page.waitForEvent('download'), control(page, 'download').click(),
  ]);
  const path = testInfo.outputPath('share.png');
  await download.saveAs(path);
  const image = await readFile(path);
  expect(image.subarray(0, 8).toString('hex')).toBe('89504e470d0a1a0a');
  expect(image.readUInt32BE(16)).toBe(1200);
  expect(image.readUInt32BE(20)).toBe(630);
});

test('offline reload plays and persists a result under the Pages subdirectory', async ({ page, context }) => {
  await page.clock.install({ time: testDate });
  await page.clock.pauseAt(new Date(testDate.getTime() + 1000));
  await page.goto(entry);
  await expect.poll(() => page.evaluate(() => Boolean(navigator.serviceWorker.controller))).toBe(true);
  const assets = await page.evaluate(async () => {
    const cache = (await caches.keys()).find(name => name.startsWith('one-minute:'));
    return (await (await caches.open(cache)).keys()).map(request => new URL(request.url).pathname);
  });
  expect(assets).toContain('/one-minute/src/disciplines/logic.js');
  expect(assets).toContain('/one-minute/assets/icon-192.png');

  await context.setOffline(true);
  await page.reload();
  await expect(control(page, 'daily')).toBeVisible();
  await control(page, 'training').click();
  await page.locator('[data-action="train-one"][data-id="logic"]').click();
  await beginStage(page);
  await expect(page.locator('.answer')).toHaveCount(4);
  await endStage(page);
  await expect(page.locator('.result-hero')).toBeVisible();
  expect((await readSave(page)).totals.count).toBe(1);
  await context.setOffline(false);
});

test('background time expires the current discipline without starting the next one', async ({ page }) => {
  await page.clock.install({ time: testDate });
  await page.clock.pauseAt(new Date(testDate.getTime() + 1000));
  await page.goto(entry);
  await control(page, 'daily').click();
  await control(page, 'stage').click();
  await page.evaluate(() => {
    Object.defineProperty(document, 'hidden', { configurable: true, value: true });
    document.dispatchEvent(new Event('visibilitychange'));
  });
  await expect(page.locator('.intro-body h1')).toHaveText('Reaction');
  await page.evaluate(() => { delete document.hidden; });
  await beginStage(page);
  await page.evaluate(() => {
    Object.defineProperty(document, 'hidden', { configurable: true, value: true });
    document.dispatchEvent(new Event('visibilitychange'));
  });
  await page.clock.fastForward(18_000);
  await page.evaluate(() => {
    delete document.hidden;
    document.dispatchEvent(new Event('visibilitychange'));
  });
  await expect(page.locator('.intro-body h1')).toHaveText('Math');
  await expect(page.locator('#board')).toHaveCount(0);
  const state = await readSave(page);
  expect(state.pending['2026-12-14'].splits[0].missed).toBe(8);
  expect(state.pending['2026-12-14'].active).toBeNull();
});

test('a second tab takes over the checkpoint and the stale tab leaves the attempt', async ({ page, context }) => {
  await page.clock.install({ time: testDate });
  await page.clock.pauseAt(new Date(testDate.getTime() + 1000));
  await page.goto(entry);
  await control(page, 'daily').click();
  await beginStage(page);
  await page.clock.runFor(270);
  await page.locator('.reaction-field .go').click();
  const first = (await readSave(page)).pending['2026-12-14'];
  const second = await context.newPage();
  await second.clock.install({ time: testDate });
  await second.goto(entry);
  await control(second, 'daily').click();
  await expect(second.locator('.intro-body h1')).toHaveText('Math');
  await expect(control(page, 'daily')).toBeVisible();
  const resumed = (await readSave(second)).pending['2026-12-14'];
  expect(resumed.splits[0].interrupted).toBe(true);
  expect(resumed.splits[0].points).toBe(first.active.points);
  expect(resumed.owner).not.toBe(first.owner);
});

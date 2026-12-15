import { expect, test } from '@playwright/test';
import { beginStage, capture, checkedView, control, endStage, entry, testDate } from './browser-helpers.js';

test('responsive dashboard, touch or mouse input and dense boards', async ({ page, isMobile }, testInfo) => {
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.clock.install({ time: testDate });
  await page.clock.pauseAt(new Date(testDate.getTime() + 1000));
  await page.goto(entry);
  await expect(control(page, 'daily')).toBeVisible();
  const viewport = page.viewportSize();
  expect(await page.evaluate(() => [innerWidth, innerHeight])).toEqual([viewport.width, viewport.height]);
  await checkedView(page);
  await capture(page, testInfo, 'home');
  await control(page, 'daily').click();
  await expect(page.locator('.intro-body h1')).toHaveText('Reaction');
  await capture(page, testInfo, 'intro');
  await beginStage(page);
  await page.clock.runFor(175);
  const target = page.locator('.reaction-field .target.go');
  await expect(target).toBeVisible();
  await checkedView(page);
  await capture(page, testInfo, 'reaction');
  if (isMobile) await target.tap();
  else await target.click();
  await expect(page.locator('#live-score')).not.toHaveText('0');
  await endStage(page);

  await beginStage(page);
  await checkedView(page);
  await expect(page.locator('.answer')).toHaveCount(4);
  await capture(page, testInfo, 'math');
  await endStage(page);

  await beginStage(page);
  for (let index = 0; index < 6; index++) {
    await page.clock.runFor(260);
    const odd = await page.locator('.find-grid .cell').evaluateAll(cells => {
      const drawings = cells.map(cell => cell.innerHTML);
      return drawings.findIndex(drawing => drawings.filter(value => value === drawing).length === 1);
    });
    expect(odd).toBeGreaterThanOrEqual(0);
    const cell = page.locator('.find-grid .cell').nth(odd);
    if (isMobile) await cell.tap();
    else await cell.click();
  }
  await expect(page.locator('.find-grid .cell')).toHaveCount(36);
  await checkedView(page);
  await capture(page, testInfo, 'find-6x6');
  await endStage(page);

  await beginStage(page);
  const reveal = page.locator('.memory-grid .marked');
  await expect(reveal).toHaveCount(2);
  await checkedView(page);
  await capture(page, testInfo, 'memory');
  const targets = await reveal.evaluateAll(cells => cells.map(cell => cell.dataset.selection));
  await page.clock.runFor(900);
  await expect(reveal).toHaveCount(0);
  for (const index of targets) await page.locator(`.memory-grid [data-selection="${index}"]`).click();
  await expect(page.locator('#live-score')).not.toHaveText('0');
  await endStage(page);

  await beginStage(page);
  await checkedView(page);
  await capture(page, testInfo, 'logic');
  await endStage(page);
  await expect(page.locator('.result-hero')).toBeVisible();
  await expect(page.locator('.radar')).toBeVisible();
  await expect(page.locator('.result-achievements')).toBeVisible();
  await page.clock.runFor(800);
  await checkedView(page);
  await capture(page, testInfo, 'result');

  await control(page, 'stats').click();
  await expect(page.locator('.history-chart circle')).toHaveCount(1);
  await page.locator('[data-action="range"][data-id="30"]').click();
  await expect(page.locator('[data-action="range"][data-id="30"]')).toHaveAttribute('aria-pressed', 'true');
  await checkedView(page);
  await capture(page, testInfo, 'stats');
  expect(errors).toEqual([]);
});

import { expect } from '@playwright/test';

export const testDate = new Date('2026-12-14T12:00:00Z');
export const entry = '/one-minute/';

export const control = (page, action) => page.locator(`[data-action="${action}"]`);

export async function beginStage(page) {
  await control(page, 'stage').click();
  await expect(page.locator('#ready-value')).toBeVisible();
  await page.clock.runFor(3050);
  await expect(page.locator('#board')).toBeVisible();
}

export async function endStage(page) {
  await page.clock.fastForward(12_100);
  await expect(page.locator('#board')).toHaveCount(0);
}

export async function checkedView(page) {
  const size = await page.evaluate(() => ({
    width: innerWidth, height: innerHeight,
    scrollWidth: document.documentElement.scrollWidth,
    scrollHeight: document.documentElement.scrollHeight,
  }));
  expect(size.scrollWidth).toBe(size.width);
  if (await page.locator('#board').count()) {
    expect(size.scrollHeight).toBe(size.height);
    const targets = await page.locator('#board button').evaluateAll(nodes =>
      nodes.map(node => {
        const { top, right, bottom, left, height, width } = node.getBoundingClientRect();
        return { top, right, bottom, left, height, width };
      }));
    for (const rect of targets) {
      expect(rect.left).toBeGreaterThanOrEqual(-1);
      expect(rect.top).toBeGreaterThanOrEqual(-1);
      expect(rect.right).toBeLessThanOrEqual(size.width + 1);
      expect(rect.bottom).toBeLessThanOrEqual(size.height + 1);
      expect(rect.width).toBeGreaterThanOrEqual(44 - 1);
      expect(rect.height).toBeGreaterThanOrEqual(44 - 1);
    }
  }
}

export function capture(page, testInfo, name) {
  return page.screenshot({ path: testInfo.outputPath(name + '.png'), fullPage: true, animations: 'disabled', scale: 'css' });
}

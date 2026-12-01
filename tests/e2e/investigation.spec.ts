import { test, expect } from '@playwright/test';
async function open(page: import('@playwright/test').Page, route = '') {
  await page.goto(`#/${route}`);
  await expect(page.locator('.site-header')).toBeVisible();
  const skip = page.getByRole('button', { name: '跳过序章' });
  if (await skip.isVisible()) await skip.click();
}
test('complete real experiments, archive snapshots, ask R-52 and generate report', async ({
  page,
}) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await open(page, 'case001');
  await page.getByRole('button', { name: '洗牌一次', exact: true }).click();
  await expect(page.locator('.metrics-row strong').first()).toHaveText('1 次');
  await page.getByRole('button', { name: '展开 R-52 调查助理' }).click();
  await page.getByRole('textbox', { name: '向 R-52 提问' }).fill('我当前的结果是什么？');
  await page.getByRole('button', { name: '发送问题' }).click();
  await expect(page.locator('.message.assistant')).toContainText('1 次 GSR');
  await page.getByRole('button', { name: '收起助理' }).click();
  await page.getByLabel('批量实验次数').selectOption('1000');
  await page.getByRole('button', { name: '运行实验', exact: true }).click();
  await expect(page.getByRole('button', { name: '收录证据', exact: true })).toBeEnabled({
    timeout: 30000,
  });
  await page.getByRole('button', { name: '收录证据', exact: true }).click();
  await page.getByRole('link', { name: '下一站' }).click();
  await page.getByRole('button', { name: '自动演示', exact: true }).click();
  await expect(page.getByText('调查发现：牌序已经回到起点。', { exact: true })).toBeVisible({
    timeout: 20000,
  });
  await page.getByRole('button', { name: '收录证据', exact: true }).click();
  await page.getByRole('link', { name: '下一站' }).click();
  await page.getByRole('button', { name: '226 bit', exact: true }).click();
  await expect(page.getByText('理论容量足够，均匀性仍待调查。')).toBeVisible();
  await page.getByLabel('32 bit 种子').fill('0');
  await page.getByRole('button', { name: '生成牌序', exact: true }).click();
  await page.getByRole('button', { name: '相同种子重放', exact: true }).click();
  await expect(page.getByRole('status')).toContainText('验证通过');
  await page.getByRole('button', { name: '收录证据', exact: true }).click();
  await page.getByRole('link', { name: '下一站' }).click();
  await page.getByRole('button', { name: '生成调查报告', exact: true }).click();
  await expect(page.locator('.report-document')).toContainText('独立轨迹数：1000');
  await expect(page.locator('.report-document')).toContainText('已验证重复运行一致的种子：0');
  await expect(page.locator('.report-document')).toContainText('8 次：1, 2, 3');
  await page.reload();
  await expect(page.locator('.evidence-checklist .collected')).toHaveCount(3);
  expect(errors).toEqual([]);
});
test('cancel statistics, keep report locked and recover corrupt storage', async ({ page }) => {
  await open(page, 'case001');
  await page.getByLabel('批量实验次数').selectOption('50000');
  await page.getByRole('button', { name: '运行实验', exact: true }).click();
  await page.getByRole('button', { name: '取消实验', exact: true }).click();
  await expect(page.getByRole('button', { name: '收录证据', exact: true })).toBeDisabled();
  await expect(page.getByRole('status')).toContainText('本轮已取消');
  await page.goto('#/report');
  await expect(page.getByRole('button', { name: '生成调查报告', exact: true })).toBeDisabled();
  await page.evaluate(() => localStorage.setItem('rib-case052-v1', '{corrupt'));
  await page.reload();
  await expect(page.getByRole('button', { name: '跳过序章' })).toBeVisible();
});
test('mobile navigation, full decks, seed validation and all bit choices', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await open(page, 'archive');
  await expect(page.getByRole('heading', { name: /看似随机/ })).toBeVisible();
  await page.getByRole('button', { name: '切换导航' }).click();
  await page.getByRole('link', { name: '案件大厅', exact: true }).click();
  await page.locator('.case-tile').nth(2).click();
  await expect(page.locator('.playing-card')).toHaveCount(52);
  await page.getByLabel('32 bit 种子').fill('4294967296');
  await expect(page.getByRole('button', { name: '生成牌序', exact: true })).toBeDisabled();
  for (const bits of [8, 16, 32, 64, 128, 226, 256])
    await page.getByRole('button', { name: `${bits} bit`, exact: true }).click();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.reload();
  await expect(page.getByRole('button', { name: '256 bit', exact: true })).toHaveAttribute(
    'aria-pressed',
    'true',
  );
});

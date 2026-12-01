import { expect, test, type Page } from '@playwright/test';

function choose(page: Page, name: string) {
  return page.getByRole('button', { name, exact: true });
}

async function openFirstExperiment(page: Page) {
  await page.goto('./');
  await choose(page, '洗一副牌').click();
  await expect(page.getByRole('dialog')).toHaveAttribute('open', '');
  await expect(page.getByRole('dialog')).toContainText('新任务');
  await choose(page, '回到牌桌').click();
}

test('research the same deck through all five experiments and earn a pass only after five correct conclusions', async ({
  page,
}) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await openFirstExperiment(page);
  const opening = await page.evaluate(
    () => JSON.parse(localStorage.getItem('deck-study-v1')!).deck,
  );
  await expect(page.getByRole('navigation', { name: '研究章节' }).getByText('概率')).toBeVisible();
  await expect(page.getByRole('button', { name: '02 概率' })).toBeDisabled();
  await expect(choose(page, '记录排列发现')).toBeDisabled();
  for (const card of ['♠A', '♥A', '♣A']) await choose(page, '放入 ' + card).click();
  await expect(choose(page, '放入 ♠A')).toBeDisabled();
  await expect(page.locator('.lab-result')).toContainText('3 × 2 × 1 = 6');
  await choose(page, '记录排列发现').click();
  await expect(choose(page, '已记录')).toBeDisabled();
  await choose(page, '继续研究 · 概率').click();
  await choose(page, '回到牌桌').click();

  await choose(page, '拉到 138 亿年').click();
  await expect(page.locator('.lab-result')).toContainText('4.32 × 10^-41');
  await choose(page, '记录概率发现').click();
  await choose(page, '继续研究 · 混合').click();
  await choose(page, '回到牌桌').click();
  await choose(page, '交错洗一次').click();
  await choose(page, '运行 10,000 组').click();
  await expect(choose(page, '记录混合发现')).toBeEnabled({ timeout: 25_000 });
  await expect(page.locator('.results-table')).toContainText('均匀基准');
  await choose(page, '记录混合发现').click();
  await choose(page, '继续研究 · 周期').click();
  await choose(page, '回到牌桌').click();

  await expect(choose(page, '完美外洗一次')).toBeDisabled();
  await page.getByRole('button', { name: /^第 2 位，/ }).click();
  await page.getByRole('button', { name: /^第 3 位，/ }).click();
  await choose(page, '连续外洗到第八轮').click();
  await expect(page.locator('.lab-result')).toContainText('52 / 52');
  await choose(page, '记录周期发现').click();
  await choose(page, '继续研究 · 状态').click();
  await choose(page, '回到牌桌').click();

  await choose(page, '翻转权重 8 的位').click();
  await choose(page, '按种子洗牌').click();
  await choose(page, '按当前种子再洗').click();
  await expect(page.getByRole('status')).toContainText('52 个位置全部相同');
  await choose(page, '225 bit').click();
  await expect(page.locator('.lab-result')).toContainText('数量不足');
  await choose(page, '226 bit').click();
  await expect(page.locator('.lab-result')).toContainText('首次达到');
  await choose(page, '记录状态发现').click();
  await choose(page, '开始结论验证').click();
  await choose(page, '回到牌桌').click();

  await page
    .locator('.review-options')
    .getByRole('button', { name: /1 \/ 2⁵²/ })
    .click();
  await choose(page, '从第一题重试').click();
  await expect(page.locator('.quiz-progress')).toHaveAttribute('aria-label', '第 1 题，共 5 题');
  const answers = [/1 \/ 52!$/, /上限取 1/, /逐步|趋向均匀/, /回到各自的起点/, /仍要看映射/];
  for (const [i, answer] of answers.entries()) {
    await page.locator('.review-options').getByRole('button', { name: answer }).click();
    await choose(page, i === 4 ? '完成研究' : '下一题').click();
  }
  await expect(page.getByRole('heading', { name: '回到你的第一副牌' })).toBeVisible();
  const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('deck-study-v1')!));
  expect(saved.deck).toEqual(opening);
  expect(saved.evidence).toHaveLength(5);
  await page.reload();
  await expect(page.getByRole('heading', { name: '回到你的第一副牌' })).toBeVisible();
  expect(errors).toEqual([]);
});

test('mobile lab, tools, and 52-card view fit in the viewport', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await openFirstExperiment(page);
  await choose(page, '当前任务').click();
  await expect(page.getByRole('dialog')).toContainText('逐张放进空位');
  await choose(page, '继续研究').click();
  await choose(page, '我的开场牌序').click();
  await expect(page.locator('.study-dialog .paper-card')).toHaveCount(52);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await choose(page, '关闭窗口').click();
  await choose(page, '9 张牌').click();
  await expect(page.getByRole('button', { name: /^放入 / })).toHaveCount(9);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});

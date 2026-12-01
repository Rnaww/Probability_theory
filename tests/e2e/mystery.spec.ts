import { expect, test } from '@playwright/test';
test('investigate, preserve evidence, verify and reopen the case', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('./');
  await page.getByRole('button', { name: /开封核对/ }).click();
  await page.getByRole('button', { name: '调查林先生' }).click();
  await expect(page.locator('.transcript')).toContainText('签到簿');
  await page.getByRole('button', { name: '笔记', exact: true }).click();
  await page.getByLabel('我的猜想').fill('他保留了旧单');
  await page.getByText('记下猜想', { exact: true }).click();
  await page.getByText('查看第 1 条笔录').click();
  await expect(page.locator('.interview')).toBeVisible();
  await page.getByRole('button', { name: '现场', exact: true }).click();
  await page.getByRole('button', { name: '连续运行一轮', exact: true }).click();
  await page.getByRole('button', { name: '完整重启后发牌', exact: true }).click();
  await expect(page.getByText('最新副机结果 · 52 / 52')).toBeVisible();
  await page.reload();
  await page.getByRole('button', { name: '笔记', exact: true }).click();
  await expect(page.locator('.notebook')).toContainText('他保留了旧单');
  await page.getByRole('button', { name: '提交我的解释' }).click();
  await page.getByRole('button', { name: '用三项判断组织解释' }).click();
  for (const [i, v] of ['1', '2', '3'].entries())
    await page.getByRole('combobox').nth(i).selectOption(v);
  await page.getByRole('button', { name: '提交解释并预测' }).click();
  await page.reload();
  await page.getByRole('dialog').getByRole('button', { name: '仅对调进牌的前两张' }).click();
  await expect(page.getByRole('status')).toContainText('50 / 52');
  await page.getByRole('dialog').getByRole('button', { name: '完整重启后发牌' }).click();
  await expect(page.getByRole('heading', { name: '那封信写的是过去。' })).toBeVisible();
  await page.getByRole('button', { name: '重新调查' }).click();
  await page.getByRole('button', { name: '确认重开' }).click();
  await expect(page.getByRole('button', { name: /开封核对/ })).toBeVisible();
});
test('a player can solve immediately with a causal explanation', async ({ page }) => {
  await page.goto('./');
  await page.getByRole('button', { name: /开封核对/ }).click();
  await page.getByText('提交我的解释', { exact: true }).click();
  await page.getByLabel('我的解释').fill('伪随机');
  await page.getByText('提交解释并预测').click();
  await expect(page.getByRole('status')).toContainText('预测最初来自哪里');
  await page
    .getByLabel('我的解释')
    .fill('他拿到了以前的记录，重启后牌回到固定顺序，程序从相同初值重复。');
  await page.getByText('提交解释并预测').click();
  await page.getByRole('dialog').getByText('完整重启后发牌').click();
  await expect(page.locator('.recap')).toContainText('52 / 52');
});

import { expect, test } from '@playwright/test';
test('play the witness and machine branches, resume mid-dialogue, solve by choosing lines', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('./');
  const choose = (name: string) => page.getByRole('button', { name, exact: true }).click();
  await expect(page.locator('.nametag')).toHaveText('林先生');
  await choose('接过信，等他发牌。');
  await expect(page.locator('.nametag')).toHaveText('R-52');
  await choose('望向林先生。');
  await choose('“今天，是你第一次来这里吗？”');
  await page.reload();
  await expect(page.locator('.spoken')).toContainText('上周我也坐在这里');
  await choose('“能让我看看那张纸吗？”');
  await expect(page.locator('.spoken')).toContainText('日期是上周');
  await choose('“试试机器，看旧记录何时应验。”');
  await choose('转动旋钮，完整重启。');
  await expect(page.locator('.spoken')).toContainText('52 / 52');
  await choose('翻开预测，逐张对照。');
  await expect(page.locator('.vn-cards>div')).toHaveCount(52);
  await choose('回到故事');
  await choose('回到调查现场。');
  await choose('“我想解释这封信。”');
  await choose('“我从那封信说起。”');
  await choose('他抄下了旧演示的发牌清单。');
  await choose('启动时，牌都归回同样的顺序。');
  await choose('同一套程序，从相同的初值运行。');
  await choose('只调换两张进牌。');
  await expect(page.locator('.spoken')).toContainText('50 / 52');
  await choose('完整重启，再发第一轮。');
  await choose('翻阅结案笔录。');
  await expect(page.getByRole('dialog')).toContainText('52 / 52');
  await choose('回到故事');
  await choose('重新开始故事。');
  await choose('确认重开');
  await expect(page.locator('.spoken')).toContainText('信是我写的');
});
test('local sprite art, credits and optional free questions', async ({ page }) => {
  await page.goto('./');
  const actor = page.locator('.vn-character');
  await expect
    .poll(() => actor.evaluate((n) => (n as HTMLImageElement).naturalWidth))
    .toBeGreaterThan(0);
  await page.getByRole('button', { name: '游戏菜单' }).click();
  await page.getByText('制作名单', { exact: true }).click();
  await expect(page.getByRole('dialog')).toContainText('FALLiNG_AiR');
  await page.keyboard.press('Escape');
  await page.getByText('接过信，等他发牌。').click();
  await page.getByText('先问 R-52 当时的情况。').click();
  await page.getByText('“我还有一个问题……”').click();
  await page.getByLabel('自由提问').fill('他以前看过牌吗？');
  await page.getByLabel('说完了').click();
  await expect(page.locator('.spoken')).toContainText('还是以前见过相同顺序');
  await page.getByRole('button', { name: '他拿过旧演示的记录吗？' }).click();
  await expect(page.locator('.spoken')).toContainText('完整出牌清单');
});

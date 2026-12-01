import { expect, test } from '@playwright/test';
test('play the witness and machine branches, resume mid-dialogue, solve by choosing lines', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('./');
  const choose = (name: string) => page.getByRole('button', { name, exact: true }).click();
  await expect(page.locator('.speech')).toHaveCount(0);
  await choose('翻开案卷');
  await expect(page.getByRole('heading', { name: '最后一排的观众' })).toBeVisible();
  await choose('走近牌桌');
  await expect(page.locator('.nametag')).toHaveText('林先生');
  await choose('接过密封的信。');
  await choose('拆信，从第一行开始核对。');
  await expect(page.locator('.nametag')).toHaveText('小禾');
  await choose('望向林先生。');
  await choose('“今天，是你第一次来这里吗？”');
  await choose('调查手记，2 条线索');
  await expect(page.getByRole('dialog')).toContainText('签到簿上有林先生');
  await page.keyboard.press('Escape');
  await page.reload();
  await choose('重读序章');
  await choose('回到调查进度');
  await expect(page.locator('.spoken')).toContainText('上周我也坐在这里');
  await choose('“能让我看看那张纸吗？”');
  await expect(page.locator('.spoken')).toContainText('日期是上周');
  await choose('去发牌机旁做个对照。');
  await choose('按发牌键，让它再发一轮。');
  await expect(page.locator('.spoken')).toContainText('没有一张出现在信里写的位置');
  await choose('回到发牌机旁。');
  await expect(page.getByRole('button', { name: /按发牌键.*已实验/ })).toBeDisabled();
  await choose('转动旋钮，完整重启。');
  await expect(page.locator('.spoken')).toContainText('从第一张到最后一张，都和信里写的一样');
  await choose('翻开预测，逐张对照。');
  await expect(page.locator('.vn-cards>div')).toHaveCount(52);
  await choose('回到故事');
  await choose('回到调查现场。');
  await choose('去黄线边找林先生。');
  await expect(page.getByRole('button', { name: /第一次来这里.*已核实/ })).toBeDisabled();
  await expect(page.getByRole('button', { name: /上周的清单.*已核实/ })).toBeDisabled();
  await choose('说出我的推理。');
  await choose('“我从那封信说起。”');
  await choose('他等到发完牌才写信。');
  await expect(page.getByRole('button', { name: /发完牌才写信.*已排除/ })).toBeDisabled();
  await choose('他抄下了旧演示的发牌清单。');
  await choose('启动时，牌都归回同样的顺序。');
  await choose('同一套程序，从相同的初值运行。');
  await choose('只调换两张进牌。');
  await expect(page.locator('.spoken')).toContainText(
    '50 张牌的位置和信里写的一样，另外 2 张的位置变了',
  );
  await expect(page.getByRole('button', { name: /只调换两张进牌.*已验证/ })).toBeDisabled();
  await choose('完整重启，再发第一轮。');
  await choose('翻阅结案笔录。');
  await expect(page.getByRole('dialog')).toContainText('从第一张到最后一张，都和信里写的一样');
  await choose('回到故事');
  await choose('重新开始故事。');
  await choose('确认重开');
  await expect(page.getByRole('button', { name: '翻开案卷' })).toBeVisible();
});
test('local sprite art, credits and optional free questions', async ({ page }) => {
  await page.goto('./');
  await page.getByText('翻开案卷').click();
  await page.getByText('走近牌桌').click();
  const book = page.getByRole('complementary').getByRole('region', { name: '调查手记' });
  await expect(book).toBeVisible();
  await expect(book.getByRole('listitem')).toHaveCount(0);
  const actor = page.locator('.vn-character');
  await expect
    .poll(() => actor.evaluate((n) => (n as HTMLImageElement).naturalWidth))
    .toBeGreaterThan(0);
  await page.getByRole('button', { name: '游戏菜单' }).click();
  await page.getByText('制作名单', { exact: true }).click();
  await expect(page.getByRole('dialog')).toContainText('Pablo Stanley');
  await page.keyboard.press('Escape');
  await page.getByText('接过密封的信。').click();
  await page.getByText('拆信，从第一行开始核对。').click();
  await expect(book.getByRole('listitem')).toHaveCount(1);
  await page.getByText('先问小禾当时的情况。').click();
  await page.getByText('“我还有一个问题……”').click();
  await page.getByLabel('自由提问').fill('他以前看过牌吗？');
  await page.getByLabel('说完了').click();
  await expect(page.locator('.spoken')).toContainText('还是以前见过相同顺序');
  await page.getByRole('button', { name: '他拿过旧演示的记录吗？' }).click();
  await expect(page.locator('.spoken')).toContainText('完整出牌清单');
  await expect(book.getByRole('listitem')).toHaveCount(2);
  await page.getByRole('button', { name: '“我还有个问题。”' }).click();
  await page.getByLabel('自由提问').fill('他拿过旧演示的记录吗？');
  await page.getByLabel('说完了').click();
  await expect(book.getByRole('listitem')).toHaveCount(2);
  await expect(page.locator('.spoken')).toContainText('这件事已经查过了');
  await page.reload();
  await page.getByRole('button', { name: '继续调查' }).click();
  await expect(book.getByRole('listitem')).toHaveCount(2);
});
test('old notebook numbers become readable findings and keep their completed actions', async ({
  page,
}) => {
  await page.goto('./');
  await page.getByText('翻开案卷').waitFor();
  await page.evaluate(() => {
    const key = 'rib-sealed-prediction-v1';
    const save = JSON.parse(localStorage.getItem(key)!);
    const fact = '连续运行一轮：与预测同位置的牌有 2 / 52 张。';
    save.opened = true;
    save.scene = 'machine';
    save.entries = [{ label: '实验记录', text: fact, fact, question: '连续运行一轮' }];
    delete save.deductionStep;
    localStorage.setItem(key, JSON.stringify(save));
  });
  await page.reload();
  await page.getByRole('button', { name: '继续调查' }).click();
  await expect(page.getByRole('button', { name: /按发牌键.*已实验/ })).toBeDisabled();
  await expect(page.getByRole('complementary')).toContainText(
    '2 张牌的位置和信里写的一样，另外 50 张的位置变了',
  );
});

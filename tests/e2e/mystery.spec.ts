import { expect, test, type Page } from '@playwright/test';

const picker = (page: Page) => (name: string) =>
  page.getByRole('button', { name, exact: true }).click();

async function begin(page: Page) {
  await page.goto('./#/sealed-case');
  const pick = picker(page);
  await pick('翻开案卷');
  await expect(page.getByRole('heading', { name: '他没碰过这副牌' })).toBeVisible();
  await pick('走近牌桌');
  await pick('接过密封的信。');
  await pick('拆开信封。');
}

async function compareLetter(page: Page) {
  const pick = picker(page);
  await pick('核对信和今天的出牌记录。');
  await expect(page.getByRole('button', { name: '提交核对结果' })).toBeDisabled();
  for (const position of [1, 26, 52]) {
    await page.getByRole('button', { name: new RegExp(`^第 ${position} 张，`) }).click();
  }
  await pick('提交核对结果');
}

async function openArchive(page: Page) {
  const pick = picker(page);
  await pick('拿着信去问林先生。');
  await pick('接过上周的资料袋。');
  await expect(page.getByRole('dialog')).toContainText('找出预测的来源');
  await pick('开始调查');
  await pick('翻查上周的资料袋。');
}

test('complete the evidence tasks, resume progress and test the deduction', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  const pick = picker(page);
  await begin(page);
  await expect(page.getByRole('dialog')).toContainText('新任务');
  expect(await page.getByRole('dialog').evaluate((dialog) => dialog.clientWidth)).toBe(390);
  await pick('开始调查');
  await pick('当前任务');
  await expect(page.getByRole('dialog')).toContainText('核对密封信');
  await pick('返回现场');
  await expect(page.getByRole('button', { name: '拿着信去问林先生。' })).toHaveCount(0);
  await compareLetter(page);
  await expect(page.getByRole('button', { name: /今天的出牌记录.*已核对/ })).toBeDisabled();
  await openArchive(page);
  const ticket = page.getByRole('button', { name: /上周 · 观众入场券/ });
  await ticket.click();
  await expect(ticket).toBeDisabled();
  await page.keyboard.press('Escape');
  await page.reload();
  await pick('继续调查');
  await pick('翻查上周的资料袋。');
  await expect(ticket).toBeDisabled();
  await page.getByRole('button', { name: /发牌机打印件/ }).click();
  await expect(page.getByRole('list', { name: '52 个出牌位置' }).getByRole('listitem')).toHaveCount(
    52,
  );
  await expect(page.getByRole('dialog')).toContainText('52 / 52 个位置相同');
  await pick('收录清单');
  await expect(page.getByRole('button', { name: /资料袋.*已收录/ })).toBeDisabled();
  await pick('去台上验证发牌机。');
  await expect(page.getByRole('dialog')).toContainText('查明机器何时重复');
  await pick('开始调查');
  await expect(page.getByRole('button', { name: '把证据拼起来。' })).toHaveCount(0);
  await pick('保持通电，接着发第二轮。');
  await expect(page.getByRole('dialog')).toContainText('0 / 52 个位置相同');
  await pick('回到故事');
  await expect(page.getByRole('button', { name: /接着发第二轮.*已实验/ })).toBeDisabled();
  await pick('关机重开，再发第一轮。');
  await expect(page.getByRole('dialog')).toContainText('52 / 52 个位置相同');
  await pick('接着发第二轮');
  await expect(page.getByRole('dialog')).toContainText('0 / 52 个位置相同');
  await pick('回到故事');
  await expect(page.locator('.spoken mark')).toContainText('整副牌又对上了');
  await expect(page.getByRole('button', { name: '把证据拼起来。' })).toHaveCount(0);
  await pick('查两场演示的启动记录。');
  await expect(page.getByRole('table')).toContainText('520052');
  await pick('收录启动记录');
  await expect(page.getByRole('button', { name: /启动记录.*已收录/ })).toBeDisabled();
  await pick('把证据拼起来。');
  await expect(page.getByRole('dialog')).toContainText('用证据重建经过');
  await pick('开始调查');
  await pick('“我从那封信说起。”');
  await pick('今天的出牌记录');
  await expect(page.getByRole('button', { name: /今天的出牌记录.*已排除/ })).toBeDisabled();
  await pick('上周的出牌清单');
  await pick('启动时，牌都归回同样的顺序。');
  await pick('同一套程序，从同一个数字开始。');
  await pick('只调换两张进牌。');
  await expect(page.locator('.spoken')).toContainText('另外 2 张的位置变了');
  await expect(page.getByRole('button', { name: /只调换两张进牌.*已验证/ })).toBeDisabled();
  await pick('完整重启，再发第一轮。');
  await pick('翻阅结案笔录。');
  await expect(page.getByRole('dialog')).toContainText('每一步交换的都是同样两个位置');
  await pick('回到故事');
  await pick('重新开始故事。');
  await pick('确认重开');
  await expect(page.getByRole('button', { name: '翻开案卷' })).toBeVisible();
});

test('desktop evidence is wide, notebook is brief, and characters are local', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await begin(page);
  const pick = picker(page);
  await pick('开始调查');
  const book = page.getByRole('complementary').getByRole('region', { name: '调查手记' });
  await expect(book.getByRole('listitem')).toHaveCount(1);
  await expect(book).toContainText('没碰过今天的牌');
  const actor = page.locator('.vn-character');
  await expect
    .poll(() => actor.evaluate((n) => (n as HTMLImageElement).naturalWidth))
    .toBeGreaterThan(0);
  await pick('核对信和今天的出牌记录。');
  expect(await page.getByRole('dialog').evaluate((d) => d.clientWidth)).toBeGreaterThan(1000);
  const card = page.getByRole('button', { name: /^第 1 张，/ });
  await card.click();
  await expect(card).toBeDisabled();
  await page.reload();
  await pick('继续调查');
  await pick('核对信和今天的出牌记录。');
  await expect(card).toBeDisabled();
  await expect(page.getByRole('button', { name: '提交核对结果' })).toBeDisabled();
});

test('legacy experiments and notebook records survive the evidence update', async ({ page }) => {
  await page.goto('./#/sealed-case');
  await page.getByText('翻开案卷').waitFor();
  await page.evaluate(() => {
    const key = 'rib-sealed-prediction-v1';
    const save = JSON.parse(localStorage.getItem(key)!);
    const fact = '连续运行一轮：与预测同位置的牌有 2 / 52 张。';
    save.opened = true;
    save.scene = 'machine';
    save.entries = [{ label: '实验记录', text: fact, fact, question: '连续运行一轮' }];
    delete save.checkedCards;
    localStorage.setItem(key, JSON.stringify(save));
  });
  const pick = picker(page);
  await page.reload();
  await pick('继续调查');
  await expect(page.getByRole('button', { name: '核对信和今天的出牌记录。' })).toBeEnabled();
  await pick('笔录');
  await page.getByText('连续运行一轮', { exact: true }).click();
  await expect(page.getByRole('dialog')).toContainText('另外 50 张的位置变了');
});

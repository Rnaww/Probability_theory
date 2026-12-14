import { cardLabel } from '../../src/components/cardData';
import { expect, test, type Page } from '@playwright/test';

function choose(page: Page, name: string) {
  return page.getByRole('button', { name, exact: true });
}

async function openShow(page: Page) {
  await page.goto('./');
  await expect(page).toHaveTitle(/玩转扑克牌/);
  await choose(page, '坐到牌桌旁').click();
  const cards = page.locator('.show-hand button');
  const before = await cards.allTextContents();
  await page.getByRole('button', { name: /^交换第 2 位/ }).click();
  await page.getByRole('button', { name: /^交换第 4 位/ }).click();
  [before[0], before[2]] = [before[2], before[0]];
  expect(await cards.allTextContents()).toEqual(before);
}

async function nextLab(page: Page, next: string) {
  await choose(page, '继续追问 · ' + next).click();
  await choose(page, '回到牌桌').click();
  await choose(page, '打开实验台').click();
}

test('perform the personalized trick, explain it through four experiments and pass the review', async ({
  page,
}) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await openShow(page);
  const readSave = () => page.evaluate(() => JSON.parse(localStorage.getItem('deck-study-v2')!));
  const opening = (await readSave()).deck;
  await expect(page.getByRole('img', { name: '突然出现的小禾' })).toHaveCount(0);
  await expect(page.getByRole('button', { name: '开始推理' })).toHaveCount(0);

  await choose(page, '看他洗前七次').click();
  await choose(page, '看看第七次的牌').click();
  await expect(page.locator('.show-round')).toContainText('已洗 7 次');
  await choose(page, '看他洗第八次').click();
  await expect(page.locator('.show-round')).toContainText('52 / 52 个位置相同');
  await choose(page, '拿起照片，逐张核对').click();
  const pairs = page.getByRole('list', { name: '全部 52 个出牌位置' });
  await expect(pairs.locator('.photo-match')).toHaveCount(52);
  expect(await page.getByRole('dialog').evaluate((el) => el.clientWidth)).toBeGreaterThan(1100);
  await choose(page, '第 7 次').click();
  expect(await pairs.locator('.photo-match').count()).toBeLessThan(52);
  await choose(page, '关闭窗口').click();

  await choose(page, '等等……他怎么知道会复原？').click();
  await choose(page, '他只是碰巧洗回去了？').click();
  await expect(page.getByRole('img', { name: '突然出现的小禾' })).toBeVisible();
  await expect(page.locator('.story-speech')).toContainText('之后我们再算碰巧命中的机会');
  await choose(page, '和小禾一起回放魔术').click();
  await expect(page.getByRole('dialog')).toContainText('新任务');
  await choose(page, '回到牌桌').click();
  await choose(page, '打开慢动作回放').click();
  await expect(page.getByLabel('两叠牌交错的慢动作')).toContainText('上、下、上、下');
  await expect(page.getByRole('heading', { name: '什么是完美外洗？' })).toBeVisible();
  await expect(choose(page, '记录周期发现')).toBeDisabled();
  await choose(page, '连续外洗到第八轮').click();
  await expect(page.locator('.lab-result')).toContainText('52 / 52');
  const proof = page.getByRole('region', { name: '为什么恰好是八次' });
  await expect(proof).toHaveCount(0);
  expect(
    await page
      .locator('.lab-result')
      .evaluate((el) =>
        Boolean(
          document.querySelector('.study-deck')!.compareDocumentPosition(el) &
          Node.DOCUMENT_POSITION_FOLLOWING,
        ),
      ),
  ).toBe(true);
  await choose(page, '记录周期发现').click();
  await expect(choose(page, '已记录这条发现')).toBeDisabled();
  await expect(choose(page, '继续追问 · 混合')).toHaveCount(0);
  await expect(page.locator('.story-speech')).toContainText('我心里想');
  await choose(page, '为什么恰好是第八次？第四次和第十次呢？').click();
  await expect(page.locator('.story-speech')).toContainText('第一次回原位是在第八次');
  await expect(choose(page, '已讨论第 4、8、10 次')).toBeDisabled();
  await choose(page, '查看第 4、8、10 次的对照').click();
  await expect(proof.getByRole('row', { name: /^第 4 次/ })).toContainText('第 17 位');
  await expect(proof.getByRole('row', { name: /^第 8 次/ })).toContainText('52 / 52');
  await expect(proof.getByRole('row', { name: /^第 10 次/ })).toContainText('第 5 位');
  await choose(page, '关闭窗口').click();

  await nextLab(page, '混合');
  const example = page.getByRole('region', { name: '先给八张牌编个号' });
  await expect(example).toContainText('先给八张牌编个号');
  await choose(page, '看两叠牌交错').click();
  await expect(example).toContainText('这就是两条顺序链');
  await expect(example.locator('.example-interleave li')).toHaveText([
    '1',
    '5',
    '2',
    '6',
    '7',
    '3',
    '4',
    '8',
  ]);
  await expect(page.getByRole('dialog')).toContainText('Gilbert–Shannon–Reeds');
  await expect(page.getByRole('dialog')).toContainText('18 / (18 + 12) = 60%');
  await choose(page, '交错洗一次').click();
  await choose(page, '运行 10,000 组').click();
  await expect(choose(page, '记录混合发现')).toBeEnabled({ timeout: 25_000 });
  await expect(page.locator('.results-table')).toContainText('均匀基准');
  await choose(page, '记录混合发现').click();
  await nextLab(page, '概率');
  await expect(page.locator('.odds-photo')).toHaveAttribute(
    'aria-label',
    opening.slice(0, 3).map(cardLabel).join('、'),
  );
  await choose(page, '洗一次试试').click();
  await choose(page, '再多洗几次呢？').click();
  await choose(page, '洗到第 4 次').click();
  const log = await page.locator('.odds-log').innerText();
  await choose(page, '如果只要任意两次相同呢？').click();
  expect(await page.locator('.odds-log').innerText()).toBe(log);
  await expect(page.locator('.odds-two')).toContainText('51.77%');
  await expect(page.locator('.odds-two')).toContainText('72.22%');
  await choose(page, '模拟 1,000 组').click();
  await expect(page.locator('.odds-two small')).toHaveCount(2);
  await choose(page, '换回 52 张牌').click();
  await expect(page.locator('.odds-two')).toContainText('4.32 × 10^-41');
  await expect(page.locator('.odds-two')).toContainText('7.52 × 10^-14');
  await choose(page, '五成把握找到一对').click();
  await expect(page.locator('.odds-two b').last()).toHaveText('50.00%');
  await choose(page, '五成把握命中照片').click();
  await expect(page.locator('.odds-two b').first()).toHaveText('50.00%');
  await choose(page, '拉到 138 亿年').click();
  await page.getByText('展开完整数字', { exact: true }).click();
  await expect(page.locator('.full-numbers')).toContainText(
    '3,483,959,040,000,000,000,000,000,000',
  );
  await choose(page, '记录概率发现').click();
  await expect(page.locator('.story-speech')).toContainText('我心里想');
  await choose(page, '那电脑洗牌就是完全随机的吗？').click();
  await expect(page.locator('.story-speech')).toContainText('不一定');
  await choose(page, '打开实验台').click();
  await expect(page.getByRole('dialog')).toHaveAccessibleName('电脑的空间够吗？');
  await expect(page.getByRole('status')).toContainText('两种排法分不到');
  await choose(page, '3 bit 编号').click();
  await expect(page.getByRole('status')).toContainText('还空出两个');
  await choose(page, '225 bit').click();
  await expect(page.locator('.lab-result')).toContainText('数量不足');
  await choose(page, '226 bit').click();
  await expect(page.locator('.lab-result')).toContainText('第一次达到');
  await choose(page, '记录容量发现').click();

  await choose(page, '回到魔术，开始推理').click();
  await choose(page, '回到牌桌').click();
  await choose(page, '开始推理').click();
  const answers = [/完美外洗八次为 1，/, /3 \/ 8/, /6 对，每两个人/, /公平抽取/];
  for (const [i, answer] of answers.entries()) {
    if (i === 1) {
      await page
        .locator('.review-options')
        .getByRole('button', { name: /因为有两叠牌/ })
        .click();
      await expect(page.locator('.quiz-feedback')).toContainText('9 / 24 = 3 / 8');
      await choose(page, '重答这一题').click();
      await expect(page.locator('.quiz-progress')).toHaveAttribute(
        'aria-label',
        '第 2 题，共 4 题',
      );
      await expect(page.locator('.quiz-progress .answered')).toHaveCount(1);
    }
    await page.locator('.review-options').getByRole('button', { name: answer }).click();
    await expect(page.locator('.quiz-feedback')).toContainText('答对了');
    await expect(page.locator('.quiz-feedback p')).not.toBeEmpty();
    await choose(page, i === answers.length - 1 ? '完成研究' : '下一题').click();
  }
  await expect(page.getByRole('heading', { name: '恭喜通关！' })).toBeVisible();
  await choose(page, '翻看研究结论').click();
  await choose(page, '重做生日悖论实验').click();
  await expect(choose(page, '洗一次试试')).toBeVisible();
  await choose(page, '关闭窗口').click();
  const saved = await readSave();
  expect(saved.deck).toEqual(opening);
  expect(saved.evidence).toHaveLength(4);
  await page.reload();
  await expect(page.getByRole('heading', { name: '恭喜通关！' })).toBeVisible();
  await choose(page, '自由实验台').click();
  const cards = page.locator('.free-grid button');
  const shuffle = choose(page, '完美外洗 1 次');
  await expect(page.locator('.free-table .chip')).toHaveCount(0);
  await expect(cards).toHaveCount(52);
  await choose(page, '随机打乱 1 次').click();
  await choose(page, '随机打乱 1,000 次').click();
  const tracked = cards.nth(17);
  await tracked.click();
  const shuffled = await cards.allTextContents();
  const bars = await page
    .locator('.free-bars button')
    .evaluateAll((nodes) => nodes.map((node) => Number(node.ariaLabel!.match(/，(\d+)/)![1])));
  expect(bars.reduce((a, b) => a + b)).toBe(1001);
  for (let i = 1; i <= 8; i++) {
    await shuffle.click();
    if (i === 2) await expect(page.locator('.free-unlock')).toContainText('各走各路');
  }
  expect(await cards.allTextContents()).toEqual(shuffled);
  await expect(page.locator('.free-unlock')).toContainText('八次归位');
  await page.reload();
  await choose(page, '自由实验台').click();
  await expect(page.locator('.free-award.won')).toHaveCount(3);
  await page.setViewportSize({ width: 390, height: 844 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await choose(page, '返回通关页').click();
  await choose(page, '再来一次').click();
  await expect(choose(page, '坐到牌桌旁')).toBeVisible();
  await page.reload();
  await expect(choose(page, '坐到牌桌旁')).toBeVisible();
  expect(errors).toEqual([]);
});

test('mobile show keeps the initial photo and resumes before the seventh shuffle', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await openShow(page);
  await page.getByRole('button', { name: '查看起点照片', exact: true }).click();
  await expect(page.locator('.study-dialog .paper-card')).toHaveCount(52);
  await expect(choose(page, '第 8 次')).toHaveCount(0);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.reload();
  await expect(choose(page, '看他洗前七次')).toBeVisible();
  await page.getByRole('button', { name: /^手记/ }).click();
  await expect(page.getByRole('dialog')).toContainText('调查手记');
});

test('resume a notebook written before the count chapter was folded into probability', async ({
  page,
}) => {
  await openShow(page);
  await page.evaluate(() => {
    const key = 'deck-study-v2';
    const save = JSON.parse(localStorage.getItem(key)!);
    delete save.version;
    delete save.discussedPeriod;
    localStorage.setItem(
      key,
      JSON.stringify({
        ...save,
        scene: 'research',
        index: 3,
        evidence: ['验证了八次复位', '比较过两种交错规则', '摆放过三张牌'],
      }),
    );
  });
  await page.reload();
  await expect(page.getByRole('heading', { name: '整副牌碰巧重现有多难？' })).toBeVisible();
  await expect(page.getByRole('complementary')).toContainText('比较过两种交错规则');
  await expect(page.getByRole('complementary')).not.toContainText('摆放过三张牌');
  await choose(page, '打开实验台').click();
  await choose(page, '5 张').click();
  await expect(page.locator('.odds')).toContainText('1 / 120');
  await choose(page, '洗一次试试').click();
  await choose(page, '再多洗几次呢？').click();
  await choose(page, '再洗一次').click();
  await choose(page, '洗到第 14 次').click();
  await expect(page.locator('.odds-log>div')).toHaveCount(14);
  await expect(page.getByText(/对应原片|出自原视频|《洗乱》/)).toHaveCount(0);
});

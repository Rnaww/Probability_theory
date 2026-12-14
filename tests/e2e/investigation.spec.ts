import { test, expect } from '@playwright/test';

test('retired experiment bookmarks return to the card game', async ({ page }) => {
  for (const route of [
    'sealed-case',
    'archive',
    'hall',
    'case001',
    'case002',
    'case003',
    'report',
  ]) {
    await page.goto('./#/' + route);
    await expect(page.getByRole('button', { name: '坐到牌桌旁' })).toBeVisible();
    await expect(page.getByText('延伸实验')).toHaveCount(0);
    await expect(page).toHaveURL(/#\/$/);
  }
});

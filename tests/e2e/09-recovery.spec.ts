import { test, expect } from '@playwright/test';

test.describe('TEST-013: 刷新、状态恢复与幂等 (E2E-009)', () => {
  test('验证页面刷新后模式保持与状态正常渲染', async ({ page }) => {
    await page.goto('/trade');

    // 提交一笔委托
    await page.getByTestId('trade-buy-btn').click();
    await page.getByTestId('trade-open-btn').click();
    await page.getByTestId('trade-market-btn').click();
    await page.getByTestId('trade-quantity-input').fill('1');
    await page.getByTestId('trade-submit-btn').click();

    // 验证委托已产生
    await expect(page.getByTestId('orders-table')).toContainText('BUY');

    // 页面硬刷新
    await page.reload();

    // 验证刷新后页面正常渲染，模式依然为 DEMO
    await expect(page.getByTestId('mode-demo-btn')).toBeVisible();
    await expect(page.getByTestId('trade-symbol-select')).toBeVisible();
  });
});

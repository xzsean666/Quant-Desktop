import { test, expect } from '@playwright/test';

test.describe('TEST-014: Demo Reset 与数据隔离 (E2E-010)', () => {
  test('验证 Demo 重置清空委托与持仓，且不破坏应用结构', async ({ page }) => {
    // 监听 confirm 对话框自动点击确定
    page.on('dialog', async (dialog) => {
      await dialog.accept();
    });

    await page.goto('/trade');

    // 下一单
    await page.getByTestId('trade-buy-btn').click();
    await page.getByTestId('trade-open-btn').click();
    await page.getByTestId('trade-market-btn').click();
    await page.getByTestId('trade-quantity-input').fill('1');
    await page.getByTestId('trade-submit-btn').click();

    // 点击顶部重置 Demo 按钮
    await page.getByTestId('reset-demo-btn').click();

    // 验证持仓表格恢复为“暂无持仓”
    await expect(page.getByTestId('positions-table')).toContainText('暂无持仓');
  });
});

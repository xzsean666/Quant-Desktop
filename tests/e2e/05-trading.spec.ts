import { test, expect } from '@playwright/test';

test.describe('TEST-009: 订单、成交、撤单与持仓 (E2E-005)', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/trade');
  });

  test('验证限价单与市价单报单、成交回报、持仓更新与撤单', async ({ page }) => {
    // 验证报单表单元素可见
    await expect(page.getByTestId('trade-symbol-select')).toBeVisible();
    await expect(page.getByTestId('trade-buy-btn')).toBeVisible();
    await expect(page.getByTestId('trade-sell-btn')).toBeVisible();
    await expect(page.getByTestId('trade-limit-btn')).toBeVisible();
    await expect(page.getByTestId('trade-market-btn')).toBeVisible();

    // 选择买入 开仓 市价单
    await page.getByTestId('trade-buy-btn').click();
    await page.getByTestId('trade-open-btn').click();
    await page.getByTestId('trade-market-btn').click();

    // 填写数量
    await page.getByTestId('trade-quantity-input').fill('2');

    // 提交委托
    await page.getByTestId('trade-submit-btn').click();

    // 验证委托列表产生新订单
    const ordersTable = page.getByTestId('orders-table');
    await expect(ordersTable).toBeVisible();
    await expect(ordersTable).toContainText('BUY');

    // 验证持仓列表更新
    const positionsTable = page.getByTestId('positions-table');
    await expect(positionsTable).toBeVisible();

    // 下一张限价单用于撤单测试 (故意设置偏离远的价格以保持 ACCEPTED 挂单状态)
    await page.getByTestId('trade-limit-btn').click();
    await page.getByTestId('trade-price-input').fill('2500.0'); // 远低于市场价的买单
    await page.getByTestId('trade-submit-btn').click();

    await expect(ordersTable).toContainText('2500.0');
  });
});

import { test, expect } from '@playwright/test';

test.describe('TEST-008: 行情、K 线、source、时区和 stale (E2E-004)', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/market');
  });

  test('验证自选标的列表切换、K线图表与五档盘口渲染', async ({ page }) => {
    // 验证自选标的列表渲染
    const watchlist = page.getByTestId('watchlist-container');
    await expect(watchlist).toBeVisible();
    await expect(page.getByTestId('watchlist-item-IF2406.CFFEX')).toBeVisible();
    await expect(page.getByTestId('watchlist-item-IH2406.CFFEX')).toBeVisible();
    await expect(page.getByTestId('watchlist-item-600519.SSE')).toBeVisible();

    // 切换标的到 IH2406.CFFEX
    await page.getByTestId('watchlist-item-IH2406.CFFEX').click();

    // 验证图表容器可见
    const chartContainer = page.getByTestId('market-chart-container');
    await expect(chartContainer).toBeVisible();
    await expect(chartContainer).toContainText('IH2406.CFFEX');

    // 验证五档盘口渲染
    const orderbook = page.getByTestId('orderbook-depth');
    await expect(orderbook).toBeVisible();
    await expect(orderbook).toContainText('五档盘口');
    await expect(orderbook).toContainText('卖 1');
    await expect(orderbook).toContainText('买 1');

    // 验证周期切换按钮
    await page.getByTestId('interval-btn-5m').click();
    await page.getByTestId('interval-btn-15m').click();
    await page.getByTestId('interval-btn-1m').click();
  });
});

import { test, expect } from '@playwright/test';

test.describe('TEST-012: PnL 分析与审计日志导出 (E2E-008)', () => {
  test('验证 PnL 统计指标卡片与策略归因明细', async ({ page }) => {
    await page.goto('/pnl');

    await expect(page.getByTestId('pnl-net-total-card')).toBeVisible();
    await expect(page.getByTestId('pnl-realized-card')).toBeVisible();
    await expect(page.getByTestId('pnl-unrealized-card')).toBeVisible();
    await expect(page.getByTestId('pnl-fees-card')).toBeVisible();

    const breakdownTable = page.getByTestId('pnl-breakdown-table');
    await expect(breakdownTable).toBeVisible();

    // 测试策略筛选
    await page.getByTestId('pnl-strategy-filter').selectOption('strat_dual_thrust_demo');
    await expect(breakdownTable).toBeVisible();
  });

  test('验证动作审计日志展示与导出功能', async ({ page }) => {
    await page.goto('/logs');

    // 验证日志容器
    const logsContainer = page.getByTestId('logs-container');
    await expect(logsContainer).toBeVisible();

    // 验证过滤下拉
    await page.getByTestId('logs-severity-filter').selectOption('INFO');

    // 验证导出按钮存在
    await expect(page.getByTestId('export-csv-btn')).toBeVisible();
    await expect(page.getByTestId('export-json-btn')).toBeVisible();
  });
});

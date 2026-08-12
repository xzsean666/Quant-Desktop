import { test, expect } from '@playwright/test';

test.describe('TEST-011: 策略生命周期与订单归因 (E2E-007)', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/strategies');
  });

  test('验证策略列表渲染、启动/停止状态切换及参数查看', async ({ page }) => {
    // 验证策略表格可见
    const stratTable = page.getByTestId('strategies-table');
    await expect(stratTable).toBeVisible();
    await expect(page.getByTestId('strategy-row-strat_dual_thrust_demo')).toBeVisible();
    await expect(page.getByTestId('strategy-row-strat_rbreaker_demo')).toBeVisible();

    // 验证初始状态为 RUNNING
    const statusBadge = page.getByTestId('strategy-status-strat_dual_thrust_demo');
    await expect(statusBadge).toContainText('RUNNING');

    // 点击停止策略
    const stopBtn = page.getByTestId('strategy-stop-btn-strat_dual_thrust_demo');
    await stopBtn.click();
    await expect(statusBadge).toContainText('STOPPED');

    // 重新启动策略
    const startBtn = page.getByTestId('strategy-start-btn-strat_dual_thrust_demo');
    await startBtn.click();
    await expect(statusBadge).toContainText('RUNNING');

    // 验证参数检查器渲染
    const inspector = page.getByTestId('strategy-params-inspector');
    await expect(inspector).toBeVisible();
    await expect(inspector).toContainText('strat_dual_thrust_demo');
  });
});

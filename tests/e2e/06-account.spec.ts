import { test, expect } from '@playwright/test';

test.describe('TEST-010: 账户、持仓、风险和资金快照 (E2E-006)', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/account');
  });

  test('验证账户资金指标卡片与持仓明细展示', async ({ page }) => {
    // 验证账户标识脱敏卡片
    await expect(page.getByTestId('account-id-card')).toBeVisible();
    await expect(page.getByTestId('account-id-display')).toContainText('****');

    // 验证资金卡片
    await expect(page.getByTestId('account-balance-card')).toBeVisible();
    await expect(page.getByTestId('account-equity-card')).toBeVisible();
    await expect(page.getByTestId('account-available-card')).toBeVisible();
    await expect(page.getByTestId('account-margin-card')).toBeVisible();

    // 验证持仓表格渲染
    await expect(page.getByTestId('account-positions-table')).toBeVisible();
  });
});

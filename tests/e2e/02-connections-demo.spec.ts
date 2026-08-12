import { test, expect } from '@playwright/test';

test.describe('TEST-006: Demo 连接 onboarding 与四通道探测 (E2E-002)', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/connections');
  });

  test('验证新建连接、动态字段渲染、四通道探测及保存为活动连接', async ({ page }) => {
    // 验证连接列表渲染
    await expect(page.getByTestId('connections-grid')).toBeVisible();

    // 点击新建连接
    await page.getByTestId('create-connection-btn').click();
    const modal = page.getByTestId('add-connection-modal');
    await expect(modal).toBeVisible();

    // 选择 CTP Gateway
    await page.getByTestId('gateway-select').selectOption('ctp');

    // 验证连接名称输入
    await page.getByTestId('conn-name-input').fill('E2E CTP 测试连接');

    // 验证 Manifest 动态字段渲染
    await expect(page.getByTestId('field-input-td_address')).toBeVisible();
    await expect(page.getByTestId('field-input-md_address')).toBeVisible();
    await expect(page.getByTestId('field-input-user_id')).toBeVisible();

    // 填写参数
    await page.getByTestId('field-input-user_id').fill('TEST_USER_99');

    // 执行四通道测试探测
    await page.getByTestId('test-probe-btn').click();

    // 验证探测结果卡片展示
    const probeResult = page.getByTestId('probe-result-card');
    await expect(probeResult).toBeVisible();
    await expect(probeResult).toContainText('探测成功');
    await expect(probeResult).toContainText('网络');
    await expect(probeResult).toContainText('行情');
    await expect(probeResult).toContainText('交易');
    await expect(probeResult).toContainText('账户');

    // 保存并立即启用
    await page.getByTestId('save-activate-btn').click();
    await expect(modal).not.toBeVisible();

    // 验证活动连接 Pill 更新
    const activePill = page.getByTestId('active-connection-pill');
    await expect(activePill).toContainText('E2E CTP 测试连接');
  });
});

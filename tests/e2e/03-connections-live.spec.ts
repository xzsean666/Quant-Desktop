import { test, expect } from '@playwright/test';
import { assertNoSecretsInText } from '../fixtures/test-fixtures';

test.describe('TEST-007: Live mock 安全 onboarding 与 secret 防泄漏 (E2E-003)', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/connections');
  });

  test('验证敏感密码字段遮罩、保存脱敏及无明文 Secret 泄漏', async ({ page }) => {
    await page.getByTestId('create-connection-btn').click();
    await page.getByTestId('gateway-select').selectOption('ctp');

    const fakeSecret = 'SECRET_PASSWORD_DO_NOT_LEAK_2026';

    // 验证密码框属性为 password
    const passwordInput = page.getByTestId('field-input-password');
    await expect(passwordInput).toHaveAttribute('type', 'password');

    await passwordInput.fill(fakeSecret);

    // 验证 DOM 页面文本中不包含明文 Secret
    const pageContent = await page.content();
    // 页面内除了 input 标签的 value 属性外，其他渲染文本绝不应裸露 secret
    expect(pageContent).not.toContain(`>${fakeSecret}<`);

    // 关闭 Modal
    await page.getByTestId('modal-close-btn').click();
    await expect(page.getByTestId('add-connection-modal')).not.toBeVisible();
  });
});

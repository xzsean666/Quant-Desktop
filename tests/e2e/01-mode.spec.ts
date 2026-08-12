import { test, expect } from '@playwright/test';

test.describe('TEST-005: 启动、导航与 Demo/Live 模式状态 (E2E-001)', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
  });

  test('验证默认免注册免授权启动并进入 DEMO 模式', async ({ page }) => {
    // 验证标题与 Brand
    await expect(page.locator('text=Quant Desktop')).toBeVisible();
    await expect(page.locator('text=免注册 / 免授权码体验版')).toBeVisible();

    // 验证默认处于 DEMO 模式
    const demoBtn = page.getByTestId('mode-demo-btn');
    await expect(demoBtn).toBeVisible();

    // 验证时钟显示
    await expect(page.getByTestId('clock-display')).toBeVisible();
  });

  test('验证全局左侧导航栏全部 8 个页面可正常跳转', async ({ page }) => {
    const pages = [
      { id: 'nav-overview', path: '/', title: '交易终端总览' },
      { id: 'nav-market', path: '/market', title: '实时行情与 K 线分析' },
      { id: 'nav-trade', path: '/trade', title: '快速报单' },
      { id: 'nav-strategies', path: '/strategies', title: '量化策略管理中心' },
      { id: 'nav-account', path: '/account', title: '交易账户与资金管理' },
      { id: 'nav-connections', path: '/connections', title: '交易柜台与连接管理' },
      { id: 'nav-pnl', path: '/pnl', title: '收益与绩效分析' },
      { id: 'nav-logs', path: '/logs', title: '动作审计与系统日志' },
    ];

    for (const p of pages) {
      await page.getByTestId(p.id).click();
      await expect(page).toHaveURL(p.path);
      await expect(page.locator(`text=${p.title}`)).toBeVisible();
    }
  });

  test('验证切换到 LIVE 模式必须经过二次确认输入', async ({ page }) => {
    // 点击 LIVE 按钮
    await page.getByTestId('mode-live-btn').click();

    // 弹窗出现
    const modal = page.getByTestId('live-confirm-modal');
    await expect(modal).toBeVisible();
    await expect(modal).toContainText('风险提示：切换到 LIVE 实盘交易模式');

    // 取消弹窗
    await page.getByTestId('live-confirm-cancel-btn').click();
    await expect(modal).not.toBeVisible();

    // 再次打开并输入 CONFIRM_LIVE 确认
    await page.getByTestId('mode-live-btn').click();
    await page.getByTestId('live-confirm-input').fill('CONFIRM_LIVE');
    await page.getByTestId('live-confirm-submit-btn').click();

    await expect(modal).not.toBeVisible();

    // 切换回 DRY_RUN
    await page.getByTestId('mode-dryrun-btn').click();
    // 切换回 DEMO
    await page.getByTestId('mode-demo-btn').click();
  });
});

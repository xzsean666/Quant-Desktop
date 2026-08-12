import { test, expect } from '@playwright/test';
import * as fs from 'fs';
import * as path from 'path';

const SNAPSHOT_DIR = path.join(process.cwd(), 'test-results/visual-snapshots');
const ARTIFACT_DIR = '/home/sean/.gemini/antigravity-cli/brain/c009ce08-531d-48ac-8110-9dc3fe091905';

function saveVisualSnapshot(filename: string) {
  const localPath = path.join(SNAPSHOT_DIR, filename);
  const artifactPath = path.join(ARTIFACT_DIR, filename);
  return { localPath, artifactPath };
}

test.describe('TEST-022: Mock 仿真交易全流程视觉快照验证 (Connections/Trade/Account/Market/Logs)', () => {
  test.beforeAll(() => {
    if (!fs.existsSync(SNAPSHOT_DIR)) {
      fs.mkdirSync(SNAPSHOT_DIR, { recursive: true });
    }
    if (!fs.existsSync(ARTIFACT_DIR)) {
      fs.mkdirSync(ARTIFACT_DIR, { recursive: true });
    }
  });

  test('Mock 视觉 1: 连接中心与默认已配置的 VeighNa 官方 TTS 仿真柜台', async ({ page }) => {
    await page.goto('/connections');
    await expect(page.locator('text=交易柜台与连接管理')).toBeVisible();
    await expect(page.locator('text=VeighNa 官方 TTS 仿真柜台')).toBeVisible();

    const { localPath, artifactPath } = saveVisualSnapshot('mock-trade-01-connections-tts.png');
    await page.screenshot({ path: localPath, fullPage: true });
    fs.copyFileSync(localPath, artifactPath);
    expect(fs.existsSync(localPath)).toBe(true);
  });

  test('Mock 视觉 2: 快速报单界面与上期所螺纹钢 (RB2410.SHFE) 平今/平昨自适应', async ({ page }) => {
    await page.goto('/trade');
    await expect(page.locator('text=快速报单')).toBeVisible();

    // 切换至上期所螺纹钢
    await page.getByTestId('trade-symbol-select').selectOption({ value: 'RB2410.SHFE' });
    await expect(page.getByText('上海期货交易所', { exact: true })).toBeVisible();
    await expect(page.locator('text=平今 (Today)')).toBeVisible();
    await expect(page.locator('text=平昨 (Yest)')).toBeVisible();

    const { localPath, artifactPath } = saveVisualSnapshot('mock-trade-02-shfe-order-entry.png');
    await page.screenshot({ path: localPath, fullPage: true });
    fs.copyFileSync(localPath, artifactPath);
    expect(fs.existsSync(localPath)).toBe(true);
  });

  test('Mock 视觉 3: 提交模拟市价买单、即时撮合成交与持仓更新', async ({ page }) => {
    await page.goto('/trade');
    await expect(page.getByTestId('trade-symbol-select')).toBeVisible();

    // 选择买入、市价单并输入数量 2
    await page.getByTestId('trade-buy-btn').click();
    await page.getByTestId('trade-market-btn').click();
    await page.getByTestId('trade-quantity-input').fill('2');
    await page.getByTestId('trade-submit-btn').click();

    // 验证委托列表与持仓列表出现成交记录
    const ordersTable = page.getByTestId('orders-table');
    await expect(ordersTable).toContainText('BUY');
    const positionsTable = page.getByTestId('positions-table');
    await expect(positionsTable).toContainText('LONG');

    const { localPath, artifactPath } = saveVisualSnapshot('mock-trade-03-order-filled.png');
    await page.screenshot({ path: localPath, fullPage: true });
    fs.copyFileSync(localPath, artifactPath);
    expect(fs.existsSync(localPath)).toBe(true);
  });

  test('Mock 视觉 4: 账户资金管理面板、保证金占用与持仓盈亏', async ({ page }) => {
    await page.goto('/account');
    await expect(page.locator('text=交易账户与资金管理')).toBeVisible();
    await expect(page.getByTestId('account-id-display')).toBeVisible();

    const { localPath, artifactPath } = saveVisualSnapshot('mock-trade-04-account-positions.png');
    await page.screenshot({ path: localPath, fullPage: true });
    fs.copyFileSync(localPath, artifactPath);
    expect(fs.existsSync(localPath)).toBe(true);
  });

  test('Mock 视觉 5: 实时多周期 K 线图表与五档盘口深度', async ({ page }) => {
    await page.goto('/market');
    await expect(page.locator('text=实时行情与 K 线分析')).toBeVisible();
    await expect(page.getByTestId('orderbook-depth')).toBeVisible();
    await expect(page.getByTestId('market-chart-container')).toBeVisible();

    const { localPath, artifactPath } = saveVisualSnapshot('mock-trade-05-market-depth.png');
    await page.screenshot({ path: localPath, fullPage: true });
    fs.copyFileSync(localPath, artifactPath);
    expect(fs.existsSync(localPath)).toBe(true);
  });

  test('Mock 视觉 6: 动作审计日志与报单成交脱敏事件流', async ({ page }) => {
    await page.goto('/logs');
    await expect(page.locator('text=动作审计与系统日志')).toBeVisible();
    await expect(page.getByTestId('logs-container')).toBeVisible();

    const { localPath, artifactPath } = saveVisualSnapshot('mock-trade-06-pnl-audit-logs.png');
    await page.screenshot({ path: localPath, fullPage: true });
    fs.copyFileSync(localPath, artifactPath);
    expect(fs.existsSync(localPath)).toBe(true);
  });
});

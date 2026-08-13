import { test, expect } from '@playwright/test';
import * as fs from 'fs';
import * as path from 'path';

const SNAPSHOT_DIR = path.join(process.cwd(), 'test-results/visual-snapshots');
const ARTIFACT_DIR = '/home/sean/.gemini/antigravity-cli/brain/c2f5ad8e-aaf2-46e1-ae78-aaa93a563303';

function saveVisualSnapshot(filename: string) {
  const localPath = path.join(SNAPSHOT_DIR, filename);
  const artifactPath = path.join(ARTIFACT_DIR, filename);
  return { localPath, artifactPath };
}

test.describe('TEST-STRATEGY: 量化策略工作台与生成器端到端全流程视觉快照验证', () => {
  test.beforeAll(() => {
    if (!fs.existsSync(SNAPSHOT_DIR)) {
      fs.mkdirSync(SNAPSHOT_DIR, { recursive: true });
    }
    if (!fs.existsSync(ARTIFACT_DIR)) {
      fs.mkdirSync(ARTIFACT_DIR, { recursive: true });
    }
  });

  test('策略视觉 1: 策略监控中心与生命周期管理面板', async ({ page }) => {
    await page.goto('/strategies');
    await expect(page.locator('text=量化策略控制台与生成工场')).toBeVisible();
    await expect(page.getByTestId('strategies-table')).toBeVisible();
    await expect(page.getByTestId('strategy-params-inspector')).toBeVisible();
    await expect(page.getByTestId('kpi-running-strategies')).toBeVisible();

    const { localPath, artifactPath } = saveVisualSnapshot('strategy-01-lifecycle-monitoring.png');
    await page.screenshot({ path: localPath, fullPage: true });
    fs.copyFileSync(localPath, artifactPath);
    expect(fs.existsSync(localPath)).toBe(true);
  });

  test('策略视觉 2: 可视化策略参数矩阵与 5 大成熟模板生成器', async ({ page }) => {
    await page.goto('/strategies');
    await page.getByTestId('tab-generator').click();

    await expect(page.getByTestId('generator-template-select')).toBeVisible();
    await expect(page.getByTestId('param-group-tab-signal')).toBeVisible();
    await expect(page.getByTestId('param-group-tab-risk')).toBeVisible();
    await expect(page.getByTestId('generator-code-preview')).toBeVisible();

    // 切换到网格模板检查实盘限制提示
    await page.getByTestId('generator-template-select').selectOption({ value: 'grid_inventory' });
    await expect(page.getByTestId('badge-live-blocked')).toBeVisible();

    // 切换回 Dual Thrust 趋势突破模板
    await page.getByTestId('generator-template-select').selectOption({ value: 'dual_thrust_ema_atr' });
    await page.getByTestId('param-group-tab-signal').click();

    const { localPath, artifactPath } = saveVisualSnapshot('strategy-02-visual-generator-matrix.png');
    await page.screenshot({ path: localPath, fullPage: true });
    fs.copyFileSync(localPath, artifactPath);
    expect(fs.existsSync(localPath)).toBe(true);
  });

  test('策略视觉 3: Python 策略源码只读预览与 SHA-256 完整性校验', async ({ page }) => {
    await page.goto('/strategies');
    await page.getByTestId('tab-code-preview').click();

    await expect(page.locator('text=策略 Python 源代码只读预览与安全校验码')).toBeVisible();
    await expect(page.getByTestId('code-preview-viewer')).toBeVisible();
    await expect(page.getByTestId('btn-copy-code')).toBeVisible();
    await expect(page.getByTestId('btn-download-py')).toBeVisible();

    const { localPath, artifactPath } = saveVisualSnapshot('strategy-03-code-preview-integrity.png');
    await page.screenshot({ path: localPath, fullPage: true });
    fs.copyFileSync(localPath, artifactPath);
    expect(fs.existsSync(localPath)).toBe(true);
  });

  test('策略视觉 4: 导入外部 Python 策略向导与 AST 安全审计报告', async ({ page }) => {
    await page.goto('/strategies');
    await page.getByTestId('tab-import-wizard').click();

    await expect(page.locator('text=导入 Python 单文件策略 (.py)')).toBeVisible();
    await expect(page.getByTestId('import-filename-input')).toBeVisible();
    await expect(page.getByTestId('import-source-textarea')).toBeVisible();

    // 点击开始扫描
    await page.getByTestId('btn-run-import-analysis').click();
    await expect(page.getByTestId('import-decision-badge')).toBeVisible();
    await expect(page.getByTestId('import-validation-report-panel')).toContainText('AST 解析摘要');

    const { localPath, artifactPath } = saveVisualSnapshot('strategy-04-import-wizard-security-scan.png');
    await page.screenshot({ path: localPath, fullPage: true });
    fs.copyFileSync(localPath, artifactPath);
    expect(fs.existsSync(localPath)).toBe(true);
  });

  test('策略视觉 5: 回测绩效指标分析、权益曲线与成交清单', async ({ page }) => {
    await page.goto('/strategies');
    await page.getByTestId('tab-backtest-audit').click();

    await expect(page.locator('text=回测指标分析报告')).toBeVisible();
    await expect(page.getByTestId('metric-total-return')).toBeVisible();
    await expect(page.getByTestId('metric-max-drawdown')).toBeVisible();
    await expect(page.getByTestId('metric-sharpe-ratio')).toBeVisible();
    await expect(page.getByTestId('metric-win-rate')).toBeVisible();
    await expect(page.getByTestId('backtest-trades-table')).toBeVisible();
    await expect(page.getByTestId('production-live-gate-card')).toBeVisible();

    const { localPath, artifactPath } = saveVisualSnapshot('strategy-05-backtest-analytics-trades.png');
    await page.screenshot({ path: localPath, fullPage: true });
    fs.copyFileSync(localPath, artifactPath);
    expect(fs.existsSync(localPath)).toBe(true);
  });

  test('策略视觉 6: Demo 仿真试运行、即时撮合与策略订单归因', async ({ page }) => {
    await page.goto('/strategies');
    await page.getByTestId('tab-lifecycle').click();

    // 点击 Demo 试运行按钮
    const demoSmokeBtn = page.getByTestId('strategy-demo-smoke-btn-strat_dual_thrust_demo');
    if (await demoSmokeBtn.isVisible()) {
      await demoSmokeBtn.click();
    } else {
      await page.locator('button:has-text("Demo 试运行")').first().click();
    }

    // 等待反馈 Banner 出现
    await expect(page.getByTestId('strategy-feedback-banner')).toBeVisible();

    const { localPath, artifactPath } = saveVisualSnapshot('strategy-06-demo-smoke-attribution.png');
    await page.screenshot({ path: localPath, fullPage: true });
    fs.copyFileSync(localPath, artifactPath);
    expect(fs.existsSync(localPath)).toBe(true);
  });

  test('策略视觉 7: 生产实盘准入门禁 (Live Gate) 与二次风险确认弹窗', async ({ page }) => {
    await page.goto('/strategies');
    await page.getByTestId('tab-backtest-audit').click();

    // 点击申请实盘交易授权
    await page.getByTestId('btn-open-live-confirm-modal').click();
    await expect(page.getByTestId('live-confirm-modal')).toBeVisible();
    await expect(page.locator('text=【重要】实盘交易风险提示与最终授权确认')).toBeVisible();
    await expect(page.getByTestId('chk-live-acknowledged')).toBeVisible();

    const { localPath, artifactPath } = saveVisualSnapshot('strategy-07-live-gate-confirmation.png');
    await page.screenshot({ path: localPath, fullPage: true });
    fs.copyFileSync(localPath, artifactPath);
    expect(fs.existsSync(localPath)).toBe(true);
  });
});

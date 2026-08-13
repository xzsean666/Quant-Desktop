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

test.describe('TEST-DIALOGS: Electron 桌面端全部弹窗、抽屉与交互覆盖层视觉快照', () => {
  test.beforeAll(() => {
    if (!fs.existsSync(SNAPSHOT_DIR)) {
      fs.mkdirSync(SNAPSHOT_DIR, { recursive: true });
    }
    if (!fs.existsSync(ARTIFACT_DIR)) {
      fs.mkdirSync(ARTIFACT_DIR, { recursive: true });
    }
  });

  test('弹窗视觉 1: 新建交易连接弹窗与动态 CTP 柜台凭据表单', async ({ page }) => {
    await page.goto('/connections');
    await page.getByTestId('create-connection-btn').click();

    const modal = page.getByTestId('add-connection-modal');
    await expect(modal).toBeVisible();

    const { localPath, artifactPath } = saveVisualSnapshot('dialog-01-new-connection-ctp.png');
    await page.screenshot({ path: localPath, fullPage: true });
    fs.copyFileSync(localPath, artifactPath);
    expect(fs.existsSync(localPath)).toBe(true);

    // 关闭弹窗
    await page.getByTestId('modal-close-btn').click();
  });

  test('弹窗视觉 2: CTP 柜台四通道 (网络/行情/交易/账户) 诊断探测结果卡片', async ({ page }) => {
    await page.goto('/connections');
    await page.getByTestId('create-connection-btn').click();
    await expect(page.getByTestId('add-connection-modal')).toBeVisible();

    // 选择 CTP 柜台并点击诊断探测
    await page.getByTestId('gateway-select').selectOption('ctp');
    await page.getByTestId('test-probe-btn').click();

    const probeResult = page.getByTestId('probe-result-card');
    await expect(probeResult).toBeVisible({ timeout: 5000 });

    const { localPath, artifactPath } = saveVisualSnapshot('dialog-02-probe-results-card.png');
    await page.screenshot({ path: localPath, fullPage: true });
    fs.copyFileSync(localPath, artifactPath);
    expect(fs.existsSync(localPath)).toBe(true);

    // 关闭弹窗
    await page.getByTestId('modal-close-btn').click();
  });

  test('弹窗视觉 3: LIVE 实盘模式二次风险确认与警示弹窗', async ({ page }) => {
    await page.goto('/');
    await page.getByTestId('mode-live-btn').click();

    const liveModal = page.getByTestId('live-confirm-modal');
    await expect(liveModal).toBeVisible();
    await expect(page.locator('text=风险提示：切换到 LIVE 实盘交易模式')).toBeVisible();

    const { localPath, artifactPath } = saveVisualSnapshot('dialog-03-live-risk-confirmation.png');
    await page.screenshot({ path: localPath, fullPage: true });
    fs.copyFileSync(localPath, artifactPath);
    expect(fs.existsSync(localPath)).toBe(true);

    // 取消弹窗
    await page.getByTestId('live-confirm-cancel-btn').click();
  });

  test('弹窗视觉 4: 策略生成器可视化参数配置矩阵与代码差异预览', async ({ page }) => {
    await page.goto('/strategies');
    await page.getByTestId('tab-generator').click();

    await expect(page.getByTestId('generator-template-select')).toBeVisible();
    await expect(page.getByTestId('generator-code-preview')).toBeVisible();

    const { localPath, artifactPath } = saveVisualSnapshot('dialog-04-strategy-generator-matrix.png');
    await page.screenshot({ path: localPath, fullPage: true });
    fs.copyFileSync(localPath, artifactPath);
    expect(fs.existsSync(localPath)).toBe(true);
  });

  test('弹窗视觉 5: 外部 Python 策略导入向导与 AST 安全合规静态审计', async ({ page }) => {
    await page.goto('/strategies');
    await page.getByTestId('tab-import-wizard').click();

    await expect(page.getByTestId('import-source-textarea')).toBeVisible();
    await expect(page.getByTestId('import-validation-report-panel')).toBeVisible();

    const { localPath, artifactPath } = saveVisualSnapshot('dialog-05-strategy-import-ast-scan.png');
    await page.screenshot({ path: localPath, fullPage: true });
    fs.copyFileSync(localPath, artifactPath);
    expect(fs.existsSync(localPath)).toBe(true);
  });

  test('弹窗视觉 6: 策略回测绩效评估指标与实盘准入门禁审核面板', async ({ page }) => {
    await page.goto('/strategies');
    await page.getByTestId('tab-backtest-audit').click();

    await expect(page.getByTestId('btn-re-run-backtest')).toBeVisible();
    await expect(page.getByTestId('metric-total-return')).toBeVisible();

    const { localPath, artifactPath } = saveVisualSnapshot('dialog-06-backtest-metrics-audit.png');
    await page.screenshot({ path: localPath, fullPage: true });
    fs.copyFileSync(localPath, artifactPath);
    expect(fs.existsSync(localPath)).toBe(true);
  });
});

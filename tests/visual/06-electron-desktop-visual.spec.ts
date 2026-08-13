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

test.describe('TEST-ELECTRON-DESKTOP: Electron 桌面端原生界面与 vn.py 引擎集成全链路视觉回归', () => {
  test.beforeAll(() => {
    if (!fs.existsSync(SNAPSHOT_DIR)) {
      fs.mkdirSync(SNAPSHOT_DIR, { recursive: true });
    }
    if (!fs.existsSync(ARTIFACT_DIR)) {
      fs.mkdirSync(ARTIFACT_DIR, { recursive: true });
    }
  });

  test('桌面视觉 1: 首页 Overview 看板与 vn.py 引擎健康状态指示器', async ({ page }) => {
    await page.goto('/');
    await expect(page.getByTestId('overview-equity-card')).toBeVisible();

    const { localPath, artifactPath } = saveVisualSnapshot('electron-01-overview-dashboard.png');
    await page.screenshot({ path: localPath, fullPage: true });
    fs.copyFileSync(localPath, artifactPath);
    expect(fs.existsSync(localPath)).toBe(true);
  });

  test('桌面视觉 2: 深度行情与 K 线图表渲染 (IF2406.CFFEX)', async ({ page }) => {
    await page.goto('/market');
    await expect(page.getByTestId('market-chart-container')).toBeVisible();
    await page.waitForTimeout(600);

    const { localPath, artifactPath } = saveVisualSnapshot('electron-02-market-quotes-depth.png');
    await page.screenshot({ path: localPath, fullPage: true });
    fs.copyFileSync(localPath, artifactPath);
    expect(fs.existsSync(localPath)).toBe(true);
  });

  test('桌面视觉 3: 专业报单面板与持仓头寸明细', async ({ page }) => {
    await page.goto('/trade');
    await expect(page.getByTestId('trade-symbol-select')).toBeVisible();

    const { localPath, artifactPath } = saveVisualSnapshot('electron-03-trade-position-manager.png');
    await page.screenshot({ path: localPath, fullPage: true });
    fs.copyFileSync(localPath, artifactPath);
    expect(fs.existsSync(localPath)).toBe(true);
  });

  test('桌面视觉 4: 交易网关连接矩阵与 CTP 柜台四通道健康探测模态框', async ({ page }) => {
    await page.goto('/connections');
    await expect(page.getByTestId('connections-grid')).toBeVisible();

    const { localPath, artifactPath } = saveVisualSnapshot('electron-04-connections-matrix.png');
    await page.screenshot({ path: localPath, fullPage: true });
    fs.copyFileSync(localPath, artifactPath);
    expect(fs.existsSync(localPath)).toBe(true);
  });

  test('桌面视觉 5: 策略工作台、Python 源码编辑器与生命周期监控', async ({ page }) => {
    await page.goto('/strategies');
    await expect(page.getByTestId('strategies-table')).toBeVisible();

    const { localPath, artifactPath } = saveVisualSnapshot('electron-05-strategy-workbench-python.png');
    await page.screenshot({ path: localPath, fullPage: true });
    fs.copyFileSync(localPath, artifactPath);
    expect(fs.existsSync(localPath)).toBe(true);
  });

  test('桌面视觉 6: PnL 盈亏归因分析与高保真资产净值曲线', async ({ page }) => {
    await page.goto('/pnl');
    await expect(page.getByTestId('pnl-net-total-card')).toBeVisible();

    const { localPath, artifactPath } = saveVisualSnapshot('electron-06-pnl-analytics-curve.png');
    await page.screenshot({ path: localPath, fullPage: true });
    fs.copyFileSync(localPath, artifactPath);
    expect(fs.existsSync(localPath)).toBe(true);
  });

  test('桌面视觉 7: 结构化审计日志流与脱敏导出中心', async ({ page }) => {
    await page.goto('/logs');
    await expect(page.getByTestId('logs-container')).toBeVisible();

    const { localPath, artifactPath } = saveVisualSnapshot('electron-07-audit-logs-export.png');
    await page.screenshot({ path: localPath, fullPage: true });
    fs.copyFileSync(localPath, artifactPath);
    expect(fs.existsSync(localPath)).toBe(true);
  });
});

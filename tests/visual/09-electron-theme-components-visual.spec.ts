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

test.describe('TEST-COMPONENTS: 交易核心高频组件与视觉质感微交互快照', () => {
  test.beforeAll(() => {
    if (!fs.existsSync(SNAPSHOT_DIR)) {
      fs.mkdirSync(SNAPSHOT_DIR, { recursive: true });
    }
    if (!fs.existsSync(ARTIFACT_DIR)) {
      fs.mkdirSync(ARTIFACT_DIR, { recursive: true });
    }
  });

  test('组件视觉 1: 五档实时盘口深度阶梯与买卖报价挂单量展示', async ({ page }) => {
    await page.goto('/market');
    await expect(page.getByTestId('market-chart-container')).toBeVisible();

    const { localPath, artifactPath } = saveVisualSnapshot('component-01-depth-ladder.png');
    await page.screenshot({ path: localPath, fullPage: true });
    fs.copyFileSync(localPath, artifactPath);
    expect(fs.existsSync(localPath)).toBe(true);
  });

  test('组件视觉 2: 资产净值变化曲线与日内收益瀑布图', async ({ page }) => {
    await page.goto('/pnl');
    await expect(page.getByTestId('pnl-breakdown-table')).toBeVisible();

    const { localPath, artifactPath } = saveVisualSnapshot('component-02-equity-waterfall.png');
    await page.screenshot({ path: localPath, fullPage: true });
    fs.copyFileSync(localPath, artifactPath);
    expect(fs.existsSync(localPath)).toBe(true);
  });

  test('组件视觉 3: 动作审计日志流严重级别分类筛选 (INFO / WARN / ERROR)', async ({ page }) => {
    await page.goto('/logs');
    await expect(page.getByTestId('logs-container')).toBeVisible();

    // 切换日志级别过滤
    await page.getByTestId('logs-severity-filter').selectOption('INFO');

    const { localPath, artifactPath } = saveVisualSnapshot('component-03-audit-log-filters.png');
    await page.screenshot({ path: localPath, fullPage: true });
    fs.copyFileSync(localPath, artifactPath);
    expect(fs.existsSync(localPath)).toBe(true);
  });
});

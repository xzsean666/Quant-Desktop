import { test, expect } from '@playwright/test';
import * as fs from 'fs';
import * as path from 'path';

const SNAPSHOT_DIR = path.join(process.cwd(), 'test-results/visual-snapshots');

test.describe('TEST-017: 关键状态与弹窗视觉快照 (Loading/Empty/Probe/Modal/Danger)', () => {
  test.beforeAll(() => {
    if (!fs.existsSync(SNAPSHOT_DIR)) {
      fs.mkdirSync(SNAPSHOT_DIR, { recursive: true });
    }
  });

  test('状态视觉 1: LIVE 模式切换风险确认弹窗', async ({ page }) => {
    await page.goto('/');
    await page.getByTestId('mode-live-btn').click();

    const modal = page.getByTestId('live-confirm-modal');
    await expect(modal).toBeVisible();

    const screenshotPath = path.join(SNAPSHOT_DIR, 'state-modal-live-confirm.png');
    await page.screenshot({ path: screenshotPath });
    expect(fs.existsSync(screenshotPath)).toBe(true);

    await page.getByTestId('live-confirm-cancel-btn').click();
  });

  test('状态视觉 2: 新建连接弹窗与 CTP 动态表单', async ({ page }) => {
    await page.goto('/connections');
    await page.getByTestId('create-connection-btn').click();

    const modal = page.getByTestId('add-connection-modal');
    await expect(modal).toBeVisible();

    const screenshotPath = path.join(SNAPSHOT_DIR, 'state-modal-add-connection.png');
    await page.screenshot({ path: screenshotPath });
    expect(fs.existsSync(screenshotPath)).toBe(true);
  });

  test('状态视觉 3: 四通道诊断探测成功卡片状态', async ({ page }) => {
    await page.goto('/connections');
    await page.getByTestId('create-connection-btn').click();
    await page.getByTestId('gateway-select').selectOption('ctp');
    await page.getByTestId('test-probe-btn').click();

    const probeResult = page.getByTestId('probe-result-card');
    await expect(probeResult).toBeVisible();

    const screenshotPath = path.join(SNAPSHOT_DIR, 'state-card-probe-result.png');
    await page.screenshot({ path: screenshotPath });
    expect(fs.existsSync(screenshotPath)).toBe(true);
  });
});

import { test, expect } from '@playwright/test';
import * as fs from 'fs';
import * as path from 'path';

const SNAPSHOT_DIR = path.join(process.cwd(), 'test-results/visual-snapshots');

test.describe('TEST-015: 桌面宽屏视觉回归与主题基线 (1440x900 & 1280x800)', () => {
  test.beforeAll(() => {
    if (!fs.existsSync(SNAPSHOT_DIR)) {
      fs.mkdirSync(SNAPSHOT_DIR, { recursive: true });
    }
  });

  const viewports = [
    { name: '1440x900', width: 1440, height: 900 },
    { name: '1280x800', width: 1280, height: 800 },
  ];

  const pagesToTest = [
    { name: 'overview', path: '/', testId: 'overview-equity-card' },
    { name: 'market', path: '/market', testId: 'market-chart-container' },
    { name: 'trade', path: '/trade', testId: 'trade-symbol-select' },
    { name: 'strategies', path: '/strategies', testId: 'strategies-table' },
    { name: 'account', path: '/account', testId: 'account-balance-card' },
    { name: 'connections', path: '/connections', testId: 'connections-grid' },
    { name: 'pnl', path: '/pnl', testId: 'pnl-net-total-card' },
    { name: 'logs', path: '/logs', testId: 'logs-container' },
  ];

  for (const vp of viewports) {
    for (const p of pagesToTest) {
      test(`桌面视口 ${vp.name} - 页面: ${p.name}`, async ({ page }) => {
        await page.setViewportSize({ width: vp.width, height: vp.height });
        await page.goto(p.path);

        // 等待关键 DOM 元素就绪，避免骨架/空白快照
        await expect(page.getByTestId(p.testId)).toBeVisible();

        // 截图并保存到 visual snapshots 目录
        const screenshotPath = path.join(SNAPSHOT_DIR, `${vp.name}-${p.name}.png`);
        await page.screenshot({ path: screenshotPath, fullPage: false });

        expect(fs.existsSync(screenshotPath)).toBe(true);

        // 验证页面无横向溢出破损
        const hasHorizontalScrollbar = await page.evaluate(() => {
          return document.documentElement.scrollWidth > window.innerWidth;
        });
        expect(hasHorizontalScrollbar).toBe(false);
      });
    }
  }
});

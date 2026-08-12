import { test, expect } from '@playwright/test';
import * as fs from 'fs';
import * as path from 'path';

const SNAPSHOT_DIR = path.join(process.cwd(), 'test-results/visual-snapshots');

test.describe('TEST-016: 窄屏与移动端响应式视觉基线 (1024x768, 768x1024, 390x844, 412x915)', () => {
  test.beforeAll(() => {
    if (!fs.existsSync(SNAPSHOT_DIR)) {
      fs.mkdirSync(SNAPSHOT_DIR, { recursive: true });
    }
  });

  const responsiveViewports = [
    { name: 'tablet-1024x768', width: 1024, height: 768 },
    { name: 'portrait-768x1024', width: 768, height: 1024 },
    { name: 'mobile-iphone-390x844', width: 390, height: 844 },
    { name: 'mobile-android-412x915', width: 412, height: 915 },
  ];

  const keyPages = [
    { name: 'overview', path: '/', testId: 'overview-equity-card' },
    { name: 'trade', path: '/trade', testId: 'trade-submit-btn' },
    { name: 'connections', path: '/connections', testId: 'connections-grid' },
  ];

  for (const vp of responsiveViewports) {
    for (const p of keyPages) {
      test(`响应式视口 ${vp.name} - 页面: ${p.name}`, async ({ page }) => {
        await page.setViewportSize({ width: vp.width, height: vp.height });
        await page.goto(p.path);

        await expect(page.getByTestId(p.testId)).toBeVisible();

        const screenshotPath = path.join(SNAPSHOT_DIR, `${vp.name}-${p.name}.png`);
        await page.screenshot({ path: screenshotPath, fullPage: false });

        expect(fs.existsSync(screenshotPath)).toBe(true);
      });
    }
  }
});

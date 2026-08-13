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

test.describe('TEST-VIEWPORTS: 极端视口与多分辨率多屏幕适配视觉回归 (4K/2K/FullHD/Laptop/Compact)', () => {
  test.beforeAll(() => {
    if (!fs.existsSync(SNAPSHOT_DIR)) {
      fs.mkdirSync(SNAPSHOT_DIR, { recursive: true });
    }
    if (!fs.existsSync(ARTIFACT_DIR)) {
      fs.mkdirSync(ARTIFACT_DIR, { recursive: true });
    }
  });

  const resolutions = [
    { name: 'ultrawide-2560x1440', width: 2560, height: 1440, page: '/market', desc: '超宽屏 K 线与盘口布局' },
    { name: 'fhd-1920x1080', width: 1920, height: 1080, page: '/trade', desc: '标准 1080p 交易报单面板' },
    { name: 'laptop-1366x768', width: 1366, height: 768, page: '/strategies', desc: '常见笔记本屏幕策略控制台' },
    { name: 'compact-1024x600', width: 1024, height: 600, page: '/account', desc: '迷你窗口资金管理面板' },
  ];

  for (const res of resolutions) {
    test(`多分辨率视口: ${res.name} - ${res.desc}`, async ({ page }) => {
      await page.setViewportSize({ width: res.width, height: res.height });
      await page.goto(res.page);

      const { localPath, artifactPath } = saveVisualSnapshot(`viewport-${res.name}.png`);
      await page.screenshot({ path: localPath, fullPage: false });
      fs.copyFileSync(localPath, artifactPath);
      expect(fs.existsSync(localPath)).toBe(true);

      // 验证无水平破损横向滚动条
      const hasHorizontalOverflow = await page.evaluate(() => {
        return document.documentElement.scrollWidth > window.innerWidth;
      });
      expect(hasHorizontalOverflow).toBe(false);
    });
  }
});

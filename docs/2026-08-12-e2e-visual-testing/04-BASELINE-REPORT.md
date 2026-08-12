# Quant Desktop 测试基线盘点与缺口分析报告 (TEST-001)

日期：2026-08-12  
状态：基线盘点完成，所有既有单测/集成/构建已通过

## 1. 现有测试套件运行基线

| 测试套件 / 命令 | 耗时 | 测试文件数 | 用例数 | 状态 | 备注 |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `pnpm test` (Vitest 3.0.5) | ~6.3s | 16 文件 | 76 用例 | **PASS** | 覆盖 auth, database, license, storage, trading (contracts, manifest, demo-mode, connection-vault, gateway-integration, pnl-logs), admin-rbac, dataset-download, license-lifecycle, software-release, desktop-e2e |
| `pnpm typecheck` (TypeScript 5.7.3) | ~3.0s | 7 packages | - | **PASS** | 全部 workspace 子包严格类型检查 0 错误 |
| `pnpm build` (Next.js 15.5.23 + tsc) | ~28.7s | 39 页面 | - | **PASS** | 静态与动态页面生成正常，无打包错误 |

## 2. 现有测试与 E2E 规范的缺口清单 (Gap Analysis)

根据 `docs/2026-08-12-e2e-visual-testing/01-TEST-PLAN.md` 规范要求，盘点如下差异与缺口：

1. **测试性质缺口**：
   - 现有的 `tests/integration/desktop-e2e.test.ts` 是基于内存 Store 与 UseCase 驱动的服务层集成回归测试，**并非真正的真实浏览器 DOM 渲染与用户交互 E2E 测试**。
2. **浏览器 Harness 缺失**：
   - 仓库内当前未配置 Headless 浏览器测试框架（如 `@playwright/test`），缺少浏览器测试生命周期管理（Next.js Dev Server 启动/停止、端口监听、上下文隔离）。
3. **定位器与可访问性契约缺口**：
   - 前端页面组件尚需完善标准稳定的 `data-testid`、`aria-label` 与语义化角色选择器，避免脆弱 CSS 选择器导致测试不稳定。
4. **确定性 Fixture 与 Mock Gateway 注入缺口**：
   - 需要统一提供 D-001 ~ D-007 确定性测试数据工厂、固定时间戳（`2026-08-12T09:30:00.000Z`）、Mulberry32 PRNG seed（`20260812`）与可注入的网络/网关异常（超时、拒单、部分成交、断线）。
5. **视觉回归与快照基线缺失**：
   - 尚未建立桌面宽屏（1440x900, 1280x800）、窄屏（1024x768, 768x1024, 390x844）以及多状态（loading, empty, error, stale, danger）的视觉快照基线。
6. **Gateway 合约矩阵覆盖缺口**：
   - 需要针对 13 类已登记 Gateway（`demo`, `ctp`, `xtp`, `tts`, `mini`, `sopt`, `femas`, `esunny`, `tora`, `ib`, `rqdata`, `xt`, `rpc`）建立独立契约与生命周期 Negative Matrix 测试，特别是明确区分交易网关与纯数据服务（`rqdata`, `xt`）。

## 3. 下一步依赖与审批项 (Next Steps)

进入 **TEST-002 (浏览器 harness 与隔离生命周期)** 所需工具提案：
- **提案工具**：`@playwright/test` (推荐版本 `^1.49.x` 或当前锁定版本)
- **理由**：支持多视口截图、Trace 记录、网络 Mock、独立 BrowserContext 隔离，天然契合视觉与 E2E 规范要求。
- **替代方案**：Vitest Browser Mode / Cypress / Puppeteer。
- **风险评估**：需确保本地无外网环境时浏览器二进制预装就绪，且测试 artifacts 绝不采集任何敏感密钥。

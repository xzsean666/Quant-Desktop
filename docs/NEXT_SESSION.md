# Current Progress

## Completed

### Quant License & Catalog Platform (Phase 0 - Phase 6)
- **Phase 0 (Bootstrap)**: Monorepo initialized with Next.js 15 App Router, TypeScript strict, pnpm workspace, docker-compose, shared error model (`AppError`, stable error codes, status mapping), request IDs, deterministic clock, strict Zod schemas, Prisma schema, DatabasePort interfaces, Prisma and in-memory transactional database adapters, and catalog seed.
- **Phase 1 (Security & Auth)**: Environment variable validation with secret redaction, Argon2id password hashing, opaque session lifecycle, and HttpOnly/SameSite cookie management, Admin RBAC guard supporting `ADMIN` and `OPERATOR` roles.
- **Phase 2 (Catalog)**: Product, Feature, Plan use cases and admin REST routes with interactive management UI.
- **Phase 3 (License Domain & Admin)**: Pure licensing domain rules, HMAC-SHA-256 peppered hashing, constant-time verification, machine fingerprint normalization, admin application use cases, and admin license console with one-time raw key reveal dialog.
- **Phase 4 (Desktop License API)**: Ed25519 compact JWS signer/verifier, `/api/v1/license/activate`, `/api/v1/license/refresh`, `/api/v1/license/heartbeat`, `/api/v1/license/status`, `/api/v1/license/deactivate`, sliding window rate limiter adapter.
- **Phase 5 (Dataset & S3)**: Dataset and immutable DatasetVersion application use cases and routes, S3 adapter with presigned GET URL (TTL clamped 600-1800s), `/api/v1/data/download` authorization API with feature verification and audit logging.
- **Phase 6 (Software Release, Quality & Ops)**: Software release management, `/api/v1/software/latest`, health endpoints (`/api/v1/health`, `/api/v1/health/dependencies`), structured JSON logging.

### Quant Desktop Trading Upgrade (DTASK-001 - DTASK-027)
- **Phase 0 (Contracts & Manifests: DTASK-001 to DTASK-003)**:
  - `@quant/trading` package initialized with strict TypeScript configuration and vitest coverage.
  - Unified trading domain contracts: `SessionMode`, `ConnectionState`, `SubChannelHealth`, `Instrument`, `Tick`, `Bar`, `Order`, `Trade`, `Position`, `AccountSnapshot`, `StrategyRun`, `PnlPoint`, `ActionEvent`.
  - Gateway Manifest system & dynamic form schemas with strict secret redaction and capability definitions for CTP, XTP, TTS, Demo, Mini, SOPT, FEMAS, Esunny, TORA, IB, RQData, XtQuant, RPC.
- **Phase 1 (Demo Mode, Fixtures & Engine: DTASK-004 to DTASK-007)**:
  - `SessionModeManager` with strict state guards preventing invalid mode switches while connections are active or strategies are running.
  - Deterministic Mulberry32 `SeededPRNG`, `DemoMarketFixture` producing tick streams, 5-level depth books, and historical bars without network access.
  - `DemoMatchingEngine` with client request idempotency, market/limit matching, and cancellation.
  - Partitioned `InMemoryTradingStore` with isolated `demoState` and `liveState`, plus zero-leak `resetDemoData()`.
- **Phase 2 (Secret Vault, Connections & Probes: DTASK-008 to DTASK-012)**:
  - `SecretVaultPort` & AES-256-GCM `LocalEncryptedSecretVault` with automatic key masking (`****1234`).
  - `ConnectionManager` enforcing single active connection constraint.
  - `ManifestFormService` processing dynamic gateway forms with separate public config and secret storage.
  - `TestConnectionUseCase` performing non-destructive 4-channel capability probes (`transport`, `market_data`, `trading`, `account`).
  - `ActionConfirmationGuard` enforcing explicit two-step user confirmation for high-risk operations.
- **Phase 3 (vn.py Gateway Adapters & Trading Loop: DTASK-013 to DTASK-016)**:
  - `TradingGatewayPort` and `CtpGatewayAdapter` implementing full vn.py CTP gateway bridge, symbol normalization, and event dispatch.
  - End-to-end `TradingService` coordinating order submission, cancellation, account sync, and action event recording.
- **Phase 4 (Desktop Workspace Web UI: DTASK-017 to DTASK-021)**:
  - Pro dark trading workspace theme (`apps/web/app/globals.css`) with dedicated status bar, mode switch guards, and navigation shell.
  - React Desktop State Context (`apps/web/lib/desktop-store.tsx`) providing deterministic real-time market ticks, order book, and account sync.
  - Real-time Overview Dashboard (`/`), Market K-Line & 5-Level Depth Quotes (`/market`), Order Entry & Position Manager (`/trade`), Strategy Center & Lifecycle Attribution (`/strategies`), and Account Manager (`/account`).
  - Dynamic Gateway Connections page (`/connections`) with manifest-driven form fields, 4-channel diagnostic probe modal, and activation guards.
- **Phase 5 (PnL Analytics, Action Logs & Audit Export: DTASK-022 to DTASK-026)**:
  - `PnlCalculator` computing realized/unrealized PnL, strategy attribution breakdown, fees, and max drawdown.
  - `LogRedactionService` ensuring zero plain-text secrets in action event logs, supporting single-click redacted JSON copy, CSV export, and JSON export.
  - PnL Analytics UI (`/pnl`) and Audit Logs UI (`/logs`).
- **Phase 6 (Regression Verification: DTASK-027 & MVP Open-Access Upgrade)**:
  - Full E2E regression integration test suite (`tests/integration/desktop-e2e.test.ts`).
  - Added first-class **DRY_RUN (实盘影子/仿真测试)** mode alongside **DEMO** and **LIVE** with partitioned state and isolated reset.
  - Enabled **Zero-Registration & License-Bypass Open MVP Mode (免注册/免授权码体验)**: instant out-of-the-box access to all DEMO, DRY_RUN, and LIVE trading features, connections, and strategies without login barriers.
  - 100% test pass rate: **16 test files, 76 test cases passing cleanly**.
  - Monorepo production build (`pnpm build`) and typecheck (`pnpm typecheck`) pass with 0 errors.

### Quant Desktop E2E & Visual Testing (TEST-001 - TEST-021)
- **TEST-001 ~ TEST-004 (测试基线、Playwright Harness、Selector 契约与确定性 Fixture)**:
  - 验证全量 16 个测试文件、76 个测试用例全部通过 (`pnpm test`)，生成基线盘点报告 `04-BASELINE-REPORT.md`。
  - 安装配置 `@playwright/test`、Playwright Chromium 浏览器环境与自动化 Dev Server。
  - 在前端 8 个主要页面（`/`, `/market`, `/trade`, `/strategies`, `/account`, `/connections`, `/pnl`, `/logs`）注入全量稳定 `data-testid` 契约。
  - 建立确定性测试数据源 `tests/fixtures/test-fixtures.ts`（Mulberry32 PRNG、固定 UTC 锚点时间、安全断言）。
- **TEST-005 ~ TEST-014 (10 大核心浏览器端到端 E2E 测试套件)**:
  - `01-mode.spec.ts`: 免注册零门槛启动、8 路由跳转、LIVE 模式二次输入确认。
  - `02-connections-demo.spec.ts`: 新建连接、动态 Manifest 表单、四通道健康探测、活动连接切换。
  - `03-connections-live.spec.ts`: 密码掩码属性验证、Secret 零明文外露。
  - `04-market.spec.ts`: 标的切换、SVG K 线图表、五档盘口价格渲染。
  - `05-trading.spec.ts`: 限价/市价报单、成交回报、持仓更新、未成交撤单。
  - `06-account.spec.ts`: 脱敏账户标识、资金四要素卡片、持仓明细展示。
  - `07-strategies.spec.ts`: 策略启动/停止状态流转、参数 JSON 检查器。
  - `08-pnl-logs.spec.ts`: PnL 归因筛选、日志级别过滤、CSV/JSON 导出。
  - `09-recovery.spec.ts`: 页面刷新状态持久化与安全恢复。
  - `10-reset-isolation.spec.ts`: Demo 数据一键重置与物理隔离。
- **TEST-015 ~ TEST-017 (全视口与关键交互状态视觉回归套件 - 重点任务)**:
  - `01-desktop-visual.spec.ts`: 覆盖 `1440x900` 与 `1280x800` 桌面视口下全 8 个主页面的视觉渲染快照（16 张）。
  - `02-responsive-visual.spec.ts`: 覆盖 `1024x768` (Tablet), `768x1024` (Portrait), `390x844` (iPhone), `412x915` (Android) 响应式视口（12 张）。
  - `03-states-visual.spec.ts`: 覆盖 LIVE 实盘确认弹窗、新建连接弹窗、四通道诊断健康卡片等关键交互状态（3 张）。
  - 全部 31 张视觉快照均已生成、校验并持久化保存在 `test-results/visual-snapshots/`。
- **TEST-018 ~ TEST-021 (Gateway 契约、Negative Matrix 与凭据防泄漏安全回归)**:
  - `tests/unit/gateway-matrix.test.ts`: 全 13 类 Manifest Schema 与能力 Negative Matrix（纯数据服务 `rqdata`, `xt` 严格禁用交易）、10 类交易柜台 Mock Lifecycle 及 RPC 跨进程服务测试。
  - `tests/unit/security-audit.test.ts`: `LogRedactionService` 自动掩码过滤敏感凭据、`SecretVault` 隔离及 CSV/JSON 导出安全。
  - 产出完整测试执行报告：`docs/2026-08-12-e2e-visual-testing/05-TEST-EXECUTION-REPORT.md`。

### 全球与国内 16 家交易所规格调研与自适应交易引擎落地
- **交易所规格注册表 (`packages/trading/src/domain/exchange-registry.ts`)**:
  - 全面调研并覆盖国内与全球 16 家交易所：`CFFEX` (中金所), `SHFE` (上期所), `INE` (上期能源), `DCE` (大商所), `CZCE` (郑商所), `GFEX` (广期所), `SSE` (上交所), `SZSE` (深交所), `BSE` (北交所), `HKEX` (港交所), `CME` (芝加哥商业交易所), `CBOT` (芝加哥期货交易所), `NYMEX` (纽约商业交易所), `COMEX` (纽约商品交易所), `EUREX` (欧洲期货交易所), `ICE` (洲际交易所)。
  - 精确处理交易所关键规则差异：
    - **平仓报单机制 (`OffsetRule`)**: SHFE / INE 严格区分平今 (`CLOSE_TODAY`) 与平昨 (`CLOSE_YESTERDAY`)；CFFEX / DCE / CZCE / GFEX / CME 通用平仓 (`CLOSE`)；SSE / SZSE / BSE 现货买卖无需平仓标志 (`NOT_APPLICABLE`)。
    - **结算交收制度 (`SettlementRule`)**: 期货/期权/ETF 为 T+0，A股现货为 T+1，港股正股为 T+0买卖/T+2交收。
    - **时区与交易时段**: 覆盖国内日盘/夜盘多小节竞价，海外 23 小时连续竞价。
    - **代表性合约库**: 覆盖 IF/IH/TL, RB/CU/AU, SC/EC, M/I, MA/SA, LC/SI, 茅台/宁德/贝特瑞, 腾讯/恒指, NQ/ES/ZN/CL/GC/FESX/B 等全品种。
- **网关一键预设与交互增强 (`packages/trading/src/domain/gateway-registry.ts` & Web UI)**:
  - 13 款网关支持快速测试环境预设：SimNow 7x24 第一套/第二套、TTS 官方仿真、XTP 仿真测试、IBKR Paper/Live 端口等。
  - 报单面板自适应交易所规则：SHFE/INE 自动显示开仓/平今/平昨三态按钮并提示防拒单规则；股票现货提示 T+1 买卖规则。
  - 连接中心新增【交易所配置矩阵】交互查看全 16 家交易所时段表、规则要点与合约乘数。
- **全量测试验证**:
  - 新增 `tests/unit/exchange-registry.test.ts` 专项验证 16 交易所规格、平仓规则、多时区与合约乘数。
  - 产出完整调研报告：`docs/2026-08-12-e2e-visual-testing/06-EXCHANGE-CONFIGURATION-REPORT.md`。

## Current State

- 100% 测试通过率达成：
  - **Vitest 单元/集成测试**: 19 个测试文件，88 个测试用例 **全部通过** (100%)。
  - **Playwright E2E 浏览器测试**: 10 个测试文件，13 个用例 **全部通过** (100%)。
  - **Playwright 视觉回归测试**: 3 个测试文件，31 张视口与交互状态快照 **全部通过** (100%)。
  - **TypeScript 严格模式类型检查**: 7 个 packages 0 错误通过 (`pnpm typecheck`)。
  - **Next.js 15 App Router 生产编译**: 39 个路由 0 错误编译通过 (`pnpm build`)。
- 全套测试流水线命令：`pnpm test`、`pnpm test:e2e`、`pnpm test:visual`、`pnpm test:all`。
- 全架构分层规范严格遵循：`route/UI -> application/store -> domain/ports -> adapters`。
- 敏感凭据零泄露、本地化安全存储与 Demo/DryRun/Live 隔离验证完毕。

## Pending Tasks (Post-MVP)

- `TASK-101`: Redis distributed rate limiter adapter for multi-instance cluster deployments.
- `TASK-102`: Plan-Dataset entitlement and granular monthly download bandwidth quotas.
- `TASK-103`: Self-service user registration, Stripe billing/invoicing, and multi-tenant organization support.
- `DTASK-101`: Native desktop packaging via Electron / Tauri sidecar for local C++ vn.py runtime binaries.
- `DTASK-102`: Advanced TradingView Lightweight Charts integration with custom indicators.

## Operational & Safety Notes

- Local secrets are stored encrypted at rest using AES-256-GCM and never sent over the network or logged in plain text.
- DEMO and LIVE modes are strictly partitioned; demo state reset is non-destructive to live data.

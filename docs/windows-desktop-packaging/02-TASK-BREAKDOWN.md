# Windows Desktop Packaging 任务拆分

本清单专门给能力较弱的实现模型使用。一次只执行一个 `WDTASK`，完成并人工验收后再执行下一个。每个任务只解决一个可观察行为；不得把相邻任务合并成“顺手完成整个阶段”。

## 统一执行规则

1. 先读取 `Agent.md`、`docs/SPEC.md`、`docs/ARCHITECTURE.md`、`docs/BUILD.md`、`docs/INTEGRATIONS.md`、`docs/DECISIONS.md`、`docs/NEXT_SESSION.md`、`docs/desktop-upgrade/*` 和本目录全部规格。
2. 先运行 `git status --short`，保留用户已有改动；不得使用 reset、checkout 或删除未知文件。
3. 开始时输出：理解、当前任务边界、允许修改文件、依赖、验收命令、风险和停止条件。
4. 先写测试/契约，再写最小实现；只修改当前任务列出的路径。
5. 没有用户明确授权当前 `WDTASK` 时，只能分析和提出文件清单，不得修改代码。
6. 不新增未批准依赖。需要 Electron、electron-builder、Rust、Python 包或 GitHub Action 时，先在任务允许范围内记录版本和理由；超出范围先停。
7. 不把 secret 放入命令行、环境快照、日志、截图、测试 fixture、URL、ASAR、提交记录或 crash report。
8. Windows 安装/签名/VC++ 行为必须在 Windows runner 或 clean VM 验证；Linux 上构建成功不能替代 Windows 验收。
9. 每个完成任务更新 `docs/NEXT_SESSION.md`，并只创建一个本地 commit：`feat(desktop): WDTASK-xxx ...` 或 `fix(desktop): ...`。
10. 任何实际未运行的命令都必须标记为“未运行”，不得声称通过。

## 允许的目录约定

实现阶段可创建以下目录，但只有当前任务列出的目录可修改：

```text
apps/desktop/                    # Electron main/preload/packaging entry
apps/web/                        # 现有 Next UI/server，按任务最小改动
packages/desktop-runtime/        # runtime manifest、supervisor、IPC contracts
packages/trading/                # 现有 ports/adapters，仅按任务接入
runtime/python/                  # 构建生成物，不提交完整二进制
scripts/desktop/                 # 可复现构建、校验和诊断脚本
.github/workflows/desktop-*.yml  # Windows CI
tests/desktop/                   # desktop/runtime/installer tests
docs/windows-desktop-packaging/  # 只更新本目录相关 handoff
```

## Phase 0：锁定事实和契约

### WDTASK-001：冻结 Windows 支持矩阵

目标：确定 Windows 版本、x64 架构、Node/Electron/Next/Python/vn.py/gateway/协议版本的单一清单。

允许修改：`docs/windows-desktop-packaging/*`、`docs/INTEGRATIONS.md`（只补充引用/版本决策）。依赖：无。

实现要点：记录每个版本来源、发布日期、许可证、native wheel 和 VC++ 运行库要求；把“已验证”与“候选”分开。

验收：文档中没有未解释的 `latest`；支持矩阵能回答“在什么 Windows、什么 gateway、什么 Python 上可运行”。

停止条件：官方版本、gateway 字段或许可证无法确认。

### WDTASK-002：定义桌面进程和资源边界

目标：把 Electron main、Next server、renderer/preload、Python engine、userData 和 License Server 的边界写成契约。

允许修改：`docs/windows-desktop-packaging/*`、新增 `packages/desktop-runtime` 的契约草稿。依赖：WDTASK-001。

验收：给出一条启动、关闭、崩溃和 Live 连接的数据流；明确 renderer 不接触 secret/child process。

### WDTASK-003：定义 RuntimeManifest、EngineProfile 和 GatewayConfig schema

目标：定义 runtime/app/engine/protocol/version/hash/architecture 的运行时 manifest，以及统一的 `DEMO_VNPY`、`BACKTEST_VNPY`、`LIVE_VNPY` profile 和 vn.py `GatewayManifest/GatewayConfig` schema。

允许修改：`packages/desktop-runtime/src/manifest.ts`、`tests/desktop/manifest.test.ts`、相关 package exports。依赖：WDTASK-002。

验收：缺字段、错误架构、未知写字段、hash 格式、版本不兼容、环境不允许字段、未知 gateway 字段和 secret 原文均被拒绝；schema 不读取文件、不启动进程。

### WDTASK-004：定义 Engine IPC schema

目标：定义 JSONL `hello`、`probe_gateway`、`connect`、`run_backtest`、`start_strategy`、`stop_strategy`、`subscribe`、`shutdown`、response、event、error 以及 request/event id。

允许修改：`packages/desktop-runtime/src/ipc.ts`、`tests/desktop/ipc.test.ts`。依赖：WDTASK-003。

验收：命令白名单、未知字段拒绝、事件必需字段、secret 字段拒绝、GatewayConfig 与 engine profile 绑定、协议版本错误都有测试。

## Phase 1：Electron/Next Desktop Host

### WDTASK-005：建立 Electron host 最小壳

目标：创建 main、preload、开发启动脚本和一个无交易逻辑的窗口。

允许修改：`apps/desktop/*`、根/desktop package manifest、最小测试。依赖：WDTASK-002。

验收：开发命令可打开窗口；renderer 不能直接访问 Node；关闭窗口能结束 main；不启动 Python、不改交易行为。

### WDTASK-006：生产 Next standalone launcher

目标：Electron main 在随机 loopback 端口拉起 Next standalone，并等待 `/api/health` readiness。

允许修改：`apps/desktop/src/next-server.ts`、`apps/web/next.config.ts`（只为 standalone 所需）、`tests/desktop/next-server.test.ts`。依赖：WDTASK-005。

验收：固定端口被占用时仍可启动；health 超时给稳定错误；生产启动不依赖全局 `next` 或用户 Node。

### WDTASK-007：最小 preload IPC bridge

目标：只暴露 `getAppInfo`、`getRuntimeHealth`、`selectMode` 等 allowlist 方法，禁止任意 channel 和任意 shell 执行。

允许修改：`apps/desktop/src/preload.ts`、`apps/desktop/src/ipc/*`、renderer 类型声明、测试。依赖：WDTASK-004、WDTASK-005。

验收：未知 channel 被拒绝；renderer 无 `require`/`process`/`child_process`；IPC 输入经过 schema。

### WDTASK-008：Electron 生命周期状态机

目标：实现 `STARTING -> READY -> CLOSING -> CLOSED/FAILED`，并保证 BrowserWindow、Next server 和 future engine 的关闭顺序。

允许修改：`apps/desktop/src/lifecycle.ts`、测试。依赖：WDTASK-006。

验收：重复 close 幂等；readiness 失败不显示假 ready；关闭时有超时和诊断。

## Phase 2：Python Runtime 构建

### WDTASK-009：建立 Windows runtime 构建目录

目标：在 Windows runner 上生成临时 Python runtime 输出目录，不把二进制提交 Git。

允许修改：`scripts/desktop/build-python-runtime.ps1`、`runtime/python/README.md`、CI workflow、`.gitignore`、构建测试。依赖：WDTASK-001。

验收：同一 lock/输入在 Windows x64 生成同一 manifest 结构；输出目录可被复制到任意路径后执行 health probe。

### WDTASK-010：锁定 Python/vn.py/gateway 依赖

目标：生成 wheelhouse/requirements lock 和许可证清单，明确 vn.py core、`vnpy_ctastrategy`、`vnpy_ctabacktester`、官方 `vnpy_paperaccount`、vn.py data/database 组件和 P0 live gateway。离线 Demo 不依赖 TTS/SimNow；TTS/SimNow 只作为单独的仿真柜台验收路径。

允许修改：`runtime/python/requirements*.txt`、`scripts/desktop/*`、`docs/windows-desktop-packaging/05-RESEARCH.md`。依赖：WDTASK-001、WDTASK-009。

验收：无网络构建阶段可从 wheelhouse 安装；所有 native wheel 有 Python/ABI/架构标记；未验证包不能进入 release。

停止条件：没有可获得的匹配 Windows wheel、许可证不清晰或需要用户现场编译。

### WDTASK-011：安装第三方包到 embedded runtime

目标：按 Python 官方 embeddable 规则把第三方包作为应用资源 vendoring，不在用户机执行 pip。

允许修改：`scripts/desktop/build-python-runtime.ps1`、`runtime/python/*`、构建测试。依赖：WDTASK-010。

验收：`python.exe -c` 可导入 `vnpy`、`vnpy_ctastrategy`、`vnpy_ctabacktester`、目标 gateway、datafeed/database 和 engine package；`sys.path` 不包含构建机路径；没有 pip install 运行时行为。

### WDTASK-012：native DLL/Qt/plugin 依赖审计

目标：列出 `.pyd/.dll` 依赖，验证 PATH/插件目录设置和 VC++ 策略。

允许修改：`scripts/desktop/verify-native-deps.ps1`、runtime manifest、测试和文档。依赖：WDTASK-011。

验收：每个 native module 在干净 Windows runner 可加载；缺 DLL 时返回哪个文件、哪个组件和修复建议；不靠用户手工复制 DLL。

### WDTASK-013：RuntimeManifest 生成和 hash 校验

目标：对 runtime、engine、native files 生成 SHA-256 manifest，并在启动前校验。

允许修改：`scripts/desktop/*`、`packages/desktop-runtime/src/manifest-verifier.ts`、测试。依赖：WDTASK-003、WDTASK-012。

验收：篡改/缺文件/架构错误/版本不匹配阻止 Live；错误不泄露绝对路径中的用户名或 secret。

## Phase 3：Python Engine Sidecar

### WDTASK-014：vn.py Engine hello/health/profile 命令

目标：实现基于 vn.py `MainEngine/EventEngine` 的 Python engine，启动后第一条消息为 `hello`；支持 `vnpy_paperaccount`、`vnpy_ctastrategy`、`vnpy_ctabacktester`、`DEMO_VNPY`、`BACKTEST_VNPY`、`LIVE_VNPY` profile 的 import/capability probe，但 health 阶段不连接真实账户。

允许修改：`runtime/python/engine/*`、`tests/desktop/engine-health.test.ts`、构建脚本。依赖：WDTASK-004、WDTASK-011。

验收：无 gateway secret 也能 health；返回 protocol/runtime/python/vn.py/strategy-app/backtester/gateway 信息；profile 不允许加载错误组件；失败有稳定错误码并以非零退出。

### WDTASK-015：Node PythonSupervisor

目标：由 Electron main 以绝对资源路径启动 engine，解析 JSONL、处理 backpressure、超时和退出码。

允许修改：`packages/desktop-runtime/src/python-supervisor.ts`、`apps/desktop/src/*`、测试。依赖：WDTASK-008、WDTASK-014。

验收：engine 崩溃可观测；重复 start 不产生第二个 engine；stdout/stderr 脱敏；只允许 resources 下的可执行文件。

### WDTASK-016：Engine graceful shutdown 和 crash policy

目标：实现停止策略、断开 gateway、flush 事件、超时 kill 和有限次数重启。

允许修改：`packages/desktop-runtime/src/python-supervisor.ts`、`apps/desktop/src/lifecycle.ts`、测试。依赖：WDTASK-015。

验收：关闭幂等；崩溃不会自动恢复 Live 下单；连续崩溃进入 FAILED 并给诊断；Demo 不受影响。

### WDTASK-017：策略 artifact 传递

目标：定义策略文件/代码从 UI 到 engine 的安全传递方式，绑定 strategy_id、run_id、hash 和 validator result。

允许修改：`packages/desktop-runtime/src/strategy-artifact.ts`、现有 strategy validator 的适配层、测试。依赖：WDTASK-004、WDTASK-015。

验收：未知路径、路径穿越、未验证策略、重复 artifact hash 被拒绝；engine 不执行安装目录外任意文件。

## Phase 4：交易和模式接入

### WDTASK-018：vn.py GatewayManifest 与交易所配置探测

目标：从内置 vn.py engine 实际注册信息、gateway `connect()` 字段、endpoint 和合约事件生成 `GatewayManifest`；实现 `GatewayConfig` 的 schema、环境隔离、endpoint/交易所 mapping 和 capability probe，区分 transport/market/trading/account 子通道。

允许修改：`packages/trading` gateway ports/adapter、runtime bridge、测试。依赖：WDTASK-014、现有 `docs/desktop-upgrade/03-INTEGRATION-MATRIX.md`。

验收：未安装/未验证 gateway 显示 `UNAVAILABLE/UNVERIFIED`；不根据 gateway 名称猜字段；环境不匹配、缺字段、endpoint 错误、合约映射版本不匹配和能力缺失均阻止对应操作。

### WDTASK-019：vn.py PaperAccount Demo / Live connect-disconnect 命令

目标：实现 `DEMO_VNPY/PAPER_LOCAL` 的 `vnpy_paperaccount` + `LocalFixtureGateway` 启停，以及 `DEMO_VNPY/GATEWAY_SIM` 与 `LIVE_VNPY` gateway 的统一 schema 校验、secret reference 解引用、endpoint 选择、connect、disconnect 和脱敏状态事件。`PAPER_LOCAL` 不使用网络；`GATEWAY_SIM` 只使用实际 vn.py 仿真 gateway。

允许修改：engine gateway adapter、secret port、runtime bridge、unit/integration tests。依赖：WDTASK-018；开发阶段可使用契约化 mock secret port，WDTASK-024 必须在 Live 发布前完成。

验收：Live 二次确认前不 connect；`PAPER_LOCAL` 不读取 Live secret、不发起网络连接；`GATEWAY_SIM` 只连接 manifest 声明的 vn.py 仿真 endpoint；secret 不进命令行/日志；断开后不自动下单；重启默认 `DISCONNECTED`；本地 Demo 的行情由 `LocalFixtureGateway` 进入 vn.py EventEngine，订单/成交/持仓由 `vnpy_paperaccount` 事件驱动，仿真柜台和 Live 均由实际 vn.py gateway 事件驱动。

### WDTASK-020：vn.py market/account/order event bridge

目标：把 vn.py engine 的 tick/bar/account/order/trade/contract/position 事件（来自 Demo 或 Live gateway）转为现有 canonical contracts；保留 gateway id、exchange、symbol mapping、source 和时间字段。

允许修改：对应 gateway adapter、normalizer、tests。依赖：WDTASK-019、现有 contracts。

验收：UTC、source、stale、gateway ids、strategy attribution 和 mode 正确；拒单/断线不伪造成功事件。

### WDTASK-021：Live order idempotency and safety gate

目标：用 `client_request_id` 防止重复下单，增加启动策略/下单/撤单的模式和连接确认。

允许修改：trading application、runtime bridge、tests。依赖：WDTASK-020。

验收：重复请求返回同一本地 Order；Live 断线禁止新单；禁止把 Demo order 发给 live gateway；用户确认字段不可由 renderer 伪造绕过。

### WDTASK-022：移除 TypeScript 交易执行并接入 DEMO_VNPY

目标：把现有 Demo 入口迁移为 vn.py engine 的 `DEMO_VNPY` profile；TypeScript 只发命令和展示事件，删除/禁用 TS 撮合、TS 策略执行和 TS PnL 权威计算路径。

允许修改：`apps/desktop`、`packages/trading` 的最小 bridge、engine profile、Demo tests。依赖：WDTASK-014、WDTASK-019、WDTASK-020。

验收：断开网络但保留内置 Python runtime、`vnpy_paperaccount` 和 `LocalFixtureGateway` 时，`DEMO_VNPY` 可运行；缺少任何 vn.py 组件时显示明确不可用，不降级到 TS 撮合；Demo 不读取 Live secret、不加载 Live gateway、不写 Live store；订单/成交/策略/PnL 事件均来自 vn.py engine；现有 e2e 改为验证 bridge，不再验证 TS 模拟器。

### WDTASK-023：Gateway 配置存储、导入导出和迁移

目标：实现 `GatewayConfig` 草稿/测试/启用/停用/删除、secret_ref、endpoint、交易所/symbol mapping 版本和 `NEEDS_REVIEW` 迁移。

允许修改：`packages/trading` connection/config domain、desktop persistence、tests、相关 UI contract。依赖：WDTASK-018。

验收：只能有一个 active config；导出不含 secret；manifest/engine/package 变化会要求重新 probe；CTP/TTS/XTP 字段不会串用；配置失败可恢复。

## Phase 5：本机数据和安全

### WDTASK-024：Windows secret storage port

目标：定义 OS Credential Manager adapter 的 port；无 keychain 时使用现有加密 vault 策略，不落原文。

允许修改：`packages/trading` 或 `packages/desktop-runtime` secret port/adapter、测试和文档。依赖：WDTASK-002。

验收：renderer 只看到 reference/末四位；删除、轮换和读取失败有稳定错误；Demo 路径不能调用该 port。

### WDTASK-025：日志/crash 脱敏审计

目标：审计 Electron、Next、Supervisor、engine 和 gateway raw response 的字段白名单。

允许修改：logging adapter、runtime bridge、tests、`docs/windows-desktop-packaging/*`。依赖：WDTASK-015、WDTASK-019、WDTASK-024。

验收：自动扫描 fixture/log output 不出现 secret、token、完整账号、presigned URL、机器指纹和命令行原文。

### WDTASK-026：用户数据目录和迁移

目标：固定 `%LOCALAPPDATA%/QuantDesktop` 子目录、schema version、备份和向后兼容迁移。

允许修改：desktop runtime path/migration、tests、`docs/windows-desktop-packaging/01-UPGRADE-SPEC.md`。依赖：WDTASK-008。

验收：安装目录只读；升级不删除 Demo/Live history；迁移失败进入只读恢复页并可导出诊断。

## Phase 6：Windows Installer and Release

### WDTASK-027：electron-builder/NSIS 资源布局

目标：把 Next standalone、Electron host、engine 和 Python runtime 放到正确资源目录；native binary 不进 ASAR。

允许修改：desktop package manifest、builder config、构建脚本、打包 smoke test。依赖：WDTASK-006、WDTASK-013、WDTASK-015、WDTASK-026。

验收：安装包解压后资源路径符合 manifest；安装到带空格/非 ASCII 的路径仍能启动；只读 resources 可运行。

### WDTASK-028：VC++ runtime 和前置检查

目标：验证目标 native binary 需要的 VC++ 运行库，决定 installer prerequisite 或自包含策略。

允许修改：NSIS config、PowerShell check、文档和 Windows test。依赖：WDTASK-012、WDTASK-027。

验收：clean VM 缺运行库时安装器可解释地修复或拒绝；版本/架构匹配；不下载未知 URL。

### WDTASK-029：代码签名和 checksum

目标：为 setup、app、engine/runtime manifest 建立签名/校验流程，支持内部 unsigned 构建但明显标记。

允许修改：CI workflow、release scripts、docs/runbook、测试。依赖：WDTASK-027。

验收：CI 能验证签名和 SHA-256；凭据只来自 secret store；日志不输出证书私钥或 token。

### WDTASK-030：Windows CI build matrix

目标：在 Windows x64 runner 构建 web、desktop、runtime、installer，并上传带 manifest 的 artifact。

允许修改：`.github/workflows/desktop-windows.yml`、scripts、package manifests、CI docs。依赖：WDTASK-009、WDTASK-029。

验收：从 clean checkout 可重复构建；缓存失效不会偷偷使用用户 Python；artifact 有版本、commit、protocol、runtime hash。

### WDTASK-031：安装/卸载/升级 smoke

目标：在 clean VM 自动执行安装、启动、Demo smoke、关闭、升级、回滚和卸载。

允许修改：`tests/desktop/installer/*`、CI workflow、release docs。依赖：WDTASK-027、WDTASK-030。

验收：安装后无需开发工具；用户数据保留规则正确；失败步骤收集脱敏日志和截图；Windows VM 结果可追踪。

### WDTASK-032：首次启动诊断页

目标：当 Next、runtime、engine、DLL、许可证或 gateway 失败时显示组件、错误码、修复建议和导出诊断按钮。

允许修改：现有 UI 的诊断页、desktop IPC、tests。依赖：WDTASK-013、WDTASK-015、WDTASK-031。

验收：每种故障都有非空错误码；诊断包不含 secret；Live 失败不能降级成假连接。

### WDTASK-033：更新和回滚

目标：实现签名 release manifest、临时下载、原子切换、health gate 和上一版本回滚。

允许修改：updater module、installer config、tests、release docs。依赖：WDTASK-029、WDTASK-031。

验收：断网、篡改包、协议不兼容和新版本启动失败都保留旧版本；不覆盖用户数据和 secret。

## Phase 7：最终验证与文档

### WDTASK-034：vn.py Demo offline end-to-end

目标：覆盖无网络、保留内置 Python/vn.py runtime、`vnpy_paperaccount`、`LocalFixtureGateway`、无 license refresh 时的 `DEMO_VNPY` 启动、vn.py 策略、订单、PnL、日志和 reset。

允许修改：`tests/desktop`、必要的 Demo bridge、`docs/windows-desktop-packaging/04-RELEASE-CHECKLIST.md`。依赖：WDTASK-022、WDTASK-031。

验收：完整记录 vn.py engine、gateway config、命令、VM 信息、结果和已知限制；不声称 Live；不允许 TS fallback。

### WDTASK-035：Live mock end-to-end

目标：用 mock vn.py gateway 验证 gateway config、connect、subscribe、account、order/cancel、trade、disconnect、重连和幂等。

允许修改：mock gateway、integration tests、runtime bridge、release checklist。依赖：WDTASK-021、WDTASK-031。

验收：Demo/Live 数据和 secret 隔离；所有危险动作有确认；断线不自动恢复下单。

### WDTASK-036：vn.py 回测端到端

目标：用 `BACKTEST_VNPY` 调用 vn.py CTA backtesting engine，验证同一策略 artifact、历史数据、合约 metadata、手续费/滑点、交易记录和结果导出。

允许修改：回测 bridge、`tests/desktop`、验收报告。依赖：WDTASK-014、WDTASK-017、WDTASK-020。

验收：回测执行、交易明细、统计指标和 PnL 来自 vn.py；UI 不重复计算或改变结果；相同输入可复现；失败返回稳定诊断。

### WDTASK-037：真实仿真账户验收

目标：在隔离的 TTS/SimNow 或其他已批准仿真环境验证一个真实 gateway；记录字段、版本、失败码和时序。

允许修改：仅测试 fixture、gateway manifest、验收报告和必要的小修复。依赖：WDTASK-035、WDTASK-036。

停止条件：没有合法测试账户、gateway 字段无法确认、native DLL 不稳定或数据/订单行为不可复现。

### WDTASK-038：发布运行手册和支持矩阵

目标：补齐安装、诊断、升级、回滚、secret、gateway 支持、日志收集和已知限制文档。

允许修改：本目录、`docs/BUILD.md`、`docs/INTEGRATIONS.md`（只补桌面链接）。依赖：WDTASK-031 至 WDTASK-037。

验收：新工程师可以从 clean Windows VM 按手册完成构建和验收；支持/不支持范围没有歧义。

## Post-MVP（不得提前实现）

- WDTASK-101：Tauri v2 迁移评估，只有 Electron 资源/性能/安全无法满足时启动。
- WDTASK-102：多 active gateway/多账户。
- WDTASK-103：第二个独立的非 vn.py 交易执行引擎（明确禁止，除非产品重新决策）。
- WDTASK-104：增量 runtime 下载、差分更新和企业离线镜像。

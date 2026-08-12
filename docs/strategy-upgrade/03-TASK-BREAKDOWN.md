# 策略升级任务拆分

本清单专门给低级模型使用。每次只领取一个 `STASK`，不得跨任务实现。实现任务开始前必须获得用户对该任务的明确授权；文档任务不授权代码实现。每个任务完成后运行其验收命令、更新 `docs/NEXT_SESSION.md`（如实现仓库已采用该流程）、创建本地 commit，并报告事实。

## 通用执行规则

- 先读 `Agent.md`、本目录 `README.md`、`01-SPEC.md`、相关 `02-PARAMETER-CATALOG.md` 条目，以及现有代码/测试。
- 先检查 `git status`，保留用户已有改动。
- 只改任务允许的文件；超出清单先停下。
- 先补契约/测试，再写最小实现；不使用临时硬编码绕过失败。
- UI 不读取 Python 文件并执行；依赖方向保持 `UI -> application/store -> domain/ports -> adapter`。
- 策略源代码、参数、订单、账户、PnL 不上传 License Server；secret 不进日志、localStorage、URL、快照或错误。
- 不把 AST 扫描、正则黑名单或同进程 `exec` 说成安全沙箱。
- 所有时间用 UTC 存储；策略交易时段使用显式 IANA timezone。

## 阶段 0：契约与研究

### STASK-001：策略资产与验证问题模型

目标：定义 `StrategyAsset`、`ValidationIssue`、`ValidationReport`、状态和错误码。

允许修改：Desktop shared/contracts、schema tests、相关文档。

依赖：无。验收：未知字段拒绝；状态转换表可测试；报告可区分 warning/error/block；不依赖 Python runtime。

### STASK-002：策略文件边界与 hash

目标：实现 `.py` 文件扩展名、大小/行数、工作区路径、symlink escape、UTF-8/编码和 SHA-256 检查。

允许修改：strategy application/domain、ports、unit tests。

依赖：STASK-001。验收：越界路径、二进制、超大文件、symlink、编码错误均返回稳定问题；日志只含相对路径和 hash 前缀。

### STASK-003：版本化 Dataset 与 parameter hash 契约

目标：定义 `DatasetVersionRef`、`ParameterSnapshot`、`GeneratorVersion`、结果可复现元数据。

允许修改：shared/contracts、schema tests。

依赖：STASK-001。验收：同数据版本+参数 hash 可唯一定位 run；任何字段变更产生新 hash；不使用浮点字符串的隐式不稳定格式。

## 阶段 1：只读预览与静态分析

### STASK-004：AST 语法解析预览

目标：使用 Python `ast.parse` 服务/sidecar 生成无副作用的源码摘要：类、基类、函数、装饰器、常量、import、参数列表、源码位置。

允许修改：Python strategy tooling/adapter、fixture、unit tests；不能导入用户模块。

依赖：STASK-002。验收：合法文件摘要稳定；语法/编码错误有行列；顶层副作用不会执行；复杂/超大 AST 有限制。

### STASK-005：import graph 与依赖 manifest

目标：解析绝对/相对 import、stdlib、允许包、缺失包和版本声明，生成依赖报告。

允许修改：strategy tooling、manifest schema、tests。

依赖：STASK-004。验收：不执行 import；动态 import 标为风险；未声明/未锁版本依赖不能直接通过；只识别允许 root。

### STASK-006：静态风险规则引擎

目标：实现 AST 风险规则：动态执行、网络、shell、secret/env、文件逃逸、pickle/ctypes、无限循环迹象、重复下单/缺少保护等。

允许修改：strategy domain/rules、rule fixtures、tests。

依赖：STASK-004。验收：每条命中有 code/severity/location/remediation；规则可版本化；明确“提示不是隔离”。

### STASK-007：vn.py CTA 契约识别

目标：识别已锁定版本的 `CtaTemplate` 子类、`author`、`parameters`、`variables` 和生命周期方法。

允许修改：vn.py adapter/ports、fixtures、contract tests。

依赖：STASK-004、STASK-005。验收：缺类/重复类/错误基类/缺方法分别报告；参数只接受允许的基础类型；未知框架版本阻断。

## 阶段 2：隔离验证与测试

### STASK-008：验证 runner 协议

目标：定义独立 Python 子进程 runner 的 JSON 输入/输出 envelope、退出码和 issue 映射。

允许修改：runner CLI、protocol schema、unit tests。

依赖：STASK-001、STASK-004。验收：stdin/stdout 协议可解析；stderr 截断；异常/退出码/超时可区分；不返回 secret/完整绝对路径。

### STASK-009：子进程 import probe

目标：在受限子进程中验证模块可导入、类可实例化和参数默认值，不调用交易连接或顶层副作用。

允许修改：runner、adapter、fixtures、tests。

依赖：STASK-007、STASK-008。验收：`shell=False`、固定 cwd/env、临时模块名；导入异常可定位；网络/文件/secret 尝试被阻断或报告。

### STASK-010：操作系统级 sandbox profile

目标：为 Linux 和 Windows 定义隔离能力探测及 profile：非 root、无网络、只读输入、输出目录、CPU/内存/文件/进程/输出限制。

允许修改：runner adapter、platform probe、integration tests、运行说明。

依赖：STASK-008。验收：能力不可用时返回 `SANDBOX_UNAVAILABLE` 并阻断执行；不能仅靠 Python builtins 过滤；Unix `resource` 限制有平台分支。

### STASK-011：pytest 收集与策略测试契约

目标：在隔离 runner 中执行 `pytest --collect-only` 和白名单测试入口，固定 plugin/PYTHONPATH，收集 passed/failed/skipped。

允许修改：runner、test adapter、fixtures、tests。

依赖：STASK-010。验收：测试发现遵循 `test_*.py`/`*_test.py` 规则；不自动加载全局插件；超时/失败/无测试可区分；测试不可触网。

### STASK-012：验证报告聚合器

目标：合并文件、AST、依赖、契约、静态、import、测试和 sandbox 结果，计算 PASS/PASS_WITH_WARNINGS/FAIL/BLOCKED。

允许修改：application/reporting、schema、tests。

依赖：STASK-002、STASK-006、STASK-009、STASK-011。验收：稳定排序和稳定 error code；阻断问题不能被 warning 覆盖；报告绑定 source/parameter hash。

## 阶段 3：example 与回测/Demo

### STASK-013：example Dual Thrust + EMA + ATR 策略

目标：提供可运行、可解析、可回测的 example Python 策略和最小测试。

允许修改：策略 examples、fixture tests、文档示例。

依赖：STASK-007、STASK-012。验收：参数列表与 `02-PARAMETER-CATALOG.md` 一致；warmup、上一根 bar、止损、仓位和停止撤单有测试；Demo 无网络。

### STASK-014：策略参数 schema 与约束校验

目标：将 example 和模板参数映射为 JSON schema/运行时 schema，支持类型、范围、枚举、跨字段约束和 instrument capability。

允许修改：strategy domain/schema、tests。

依赖：STASK-003、STASK-013。验收：`fast < slow`、`atr <= warmup`、数量/tick、时间段、互斥模式均覆盖；错误指出字段和修复建议。

### STASK-015：回测输入与成本模型

目标：定义固定 Dataset Version、回溯时长、时间段、timezone、复权、缺口、手续费、滑点、乘数和初始资金。

允许修改：backtest application/ports、domain contracts、unit tests。

依赖：STASK-003、STASK-014。验收：结果可复现；数据缺口不静默填充；成本和 multiplier 可重算；禁止未来 bar。

### STASK-016：隔离回测 runner

目标：在 sandbox 中回放 example/已验证策略，输出交易、权益、回撤、Sharpe/Sortino（适用时）和 warning。

允许修改：backtest adapter/runner、fixtures、integration tests。

依赖：STASK-010、STASK-015。验收：超时、内存、网络、异常、空数据可见；输出绑定 dataset checksum、参数 hash、engine version；不触发真实 gateway。

### STASK-017：Demo smoke 与停止恢复

目标：把策略信号接入现有 `DemoMarketFixture`/`DemoMatchingEngine`，验证订单归因、幂等、撤单、停止和重置。

允许修改：trading application/strategy adapter、integration tests。

依赖：STASK-013、STASK-016。验收：固定 seed 可重放；所有订单有 strategy/run id；停止不再下单；Demo 不能读取 Live secret。

## 阶段 4：可视化策略生成器

### STASK-018：模板 manifest

目标：定义至少 `dual_thrust_ema_atr`、`ma_cross_atr`、`breakout_atr`、`bollinger_mean_reversion`、`grid_inventory` 五个模板的字段白名单、依赖、风险等级和禁用条件。

允许修改：strategy template domain/schema、fixtures/tests。

依赖：STASK-014。验收：模板字段均来自参数目录；启用/禁用规则可测试；网格默认 Live blocked；没有自由代码字段。

### STASK-019：确定性 Python renderer

目标：根据模板 manifest + 参数快照生成规范化 Python 源码、参数声明、author、version、生命周期和风险注释。

允许修改：generator package、golden files、unit tests。

依赖：STASK-018。验收：同输入同 hash；不同参数有最小 diff；生成代码通过 AST/契约检查；模板不能注入任意 import/表达式。

### STASK-020：生成器回测与报告绑定

目标：生成策略后自动串联 validation、backtest、Demo smoke，保存每一步 run id 和结果引用。

允许修改：application workflow、tests。

依赖：STASK-012、STASK-016、STASK-017、STASK-019。验收：任一步失败不能标记 `DEMO_READY`；报告可追溯代码/参数/数据版本；重复提交幂等。

### STASK-021：参数表单与字段说明 UI

目标：实现分组参数编辑器：signal/filter/risk/execution/data/backtest；每个字段显示类型、默认值、范围、单位、说明、风险和依赖错误。

允许修改：strategies page/components、UI tests。

依赖：STASK-018、STASK-020。验收：禁止手输不符合 schema 的值；依赖变化即时显示；运行中只读；无障碍 label/keyboard/empty/loading/error 状态完整。

### STASK-022：生成代码预览与 diff

目标：展示生成策略只读代码、参数 JSON、source hash、generator version、与上一版本 diff 和下载/保存动作。

允许修改：strategy UI/application、E2E/visual tests。

依赖：STASK-019、STASK-021。验收：代码区不能执行；长文件可滚动；diff 不遮挡参数；导出不包含 secret；刷新不丢 draft。

### STASK-023：导入策略向导

目标：实现选择 Python 文件、预览、验证报告、测试收集、回测/Demo 门禁和保存版本。

允许修改：strategy page/application、file bridge/adapter、E2E tests。

依赖：STASK-002、STASK-012、STASK-020。验收：非法文件可解释；阻断级问题无启动按钮；验证过程可取消/超时；结果可重试且幂等。

## 阶段 5：运行门禁与质量

### STASK-024：策略启动/停止 application use case

目标：把 `StrategyRun` 生命周期连接到 validation、connection、risk、freshness 和 mode 规则。

允许修改：strategy application/domain、existing strategy tests。

依赖：STASK-017、STASK-020。验收：运行中参数不可改；Live 需要二次确认；stale/账户过期/未连接拒绝；停止撤单失败进入 ERROR。

### STASK-025：策略级风险门禁

目标：实现 max position、daily loss、drawdown、order frequency、consecutive errors、stale price 和 kill switch 检查。

允许修改：risk domain/ports、tests。

依赖：STASK-014、STASK-024。验收：硬限制不可由策略参数覆盖；触发后撤单/禁止新开仓并记录 ActionEvent；Demo/Live 分区。

### STASK-026：策略 UI 运行报告和关联链路

目标：在策略详情显示源码/参数/data/report hash、心跳、状态、订单/成交/PnL/事件关联和警告。

允许修改：strategies page/components、E2E/visual tests。

依赖：STASK-024、STASK-025。验收：每个模式有明显标识；订单可跳回策略 run；无数据/过期数据可见；不显示 secret。

### STASK-027：端到端策略回归

目标：覆盖导入合法/非法 Python、生成五种模板、验证、回测、Demo、停止、参数版本、Live 阻断、刷新恢复。

允许修改：E2E fixtures/tests、当前模块必要小修复。

依赖：STASK-001 至 STASK-026。验收：相关 lint/typecheck/unit/integration/E2E/build 全通过；无未解释 flaky；Demo 流程无网络。

## 后置任务（不得提前实现）

### STASK-101：多文件策略包

前置：产品确认依赖封装、源码扫描和可审核打包格式；默认不接受 zip。

### STASK-102：参数自动优化与 walk-forward

前置：数据版本、过拟合报告、并发资源限制和产品风险规则确认；不能把最优参数自动发布 Live。

### STASK-103：策略市场/云端同步

前置：源码版权、加密、用户授权、保留期和 Server 边界 ADR；默认不上传。

### STASK-104：自动断线恢复下单

前置：订单对账、重复下单、风险复核和人工确认设计；默认只恢复查询/行情。

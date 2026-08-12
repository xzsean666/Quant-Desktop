# E2E 与视觉测试任务拆分

目标：把测试实施拆成低级模型可以逐项完成、逐项验收的任务。每次只发送一个 TASK；完成后暂停，人工检查 `git diff` 和真实测试证据，再发送下一个。

## 通用执行规则

1. 开始前必须读取 `Agent.md`、`docs/2026-08-12-e2e-visual-testing/README.md`、`01-TEST-PLAN.md`，以及任务依赖的现有文档和代码。
2. 先输出：理解、当前状态、允许修改的文件、依赖、验收命令、风险；再开始工作。
3. 只修改任务列出的文件。没有必要的 selector、fixture、配置或依赖不能顺手加入。
4. 不接真实交易所、不使用真实凭据、不发送真实订单、不改变生产数据。
5. 先写失败测试或契约，再写最小测试 harness；不要修改应用逻辑来绕过失败。
6. 固定时间、随机数和 seed；禁止依赖 `sleep`、当前市场行情或开发者本地状态。
7. 测试失败时保留截图/trace/日志并报告；不要添加 `skip`、`only`、宽泛断言或自动更新全部快照。
8. 完成后运行任务命令，并在报告中区分通过、失败、阻塞和未运行。
9. 任务只建立测试能力，不代表产品行为已经正确；产品缺陷应留在失败状态等待修复。
10. 本文档是规划，不授权本次修改代码；实施仍需要用户明确授权对应任务。

## 阶段 0：基线与测试基础设施

### TEST-001：测试基线盘点与可运行性

目标：确认现有 Vitest、构建、开发服务器和已有 `tests/integration/desktop-e2e.test.ts` 的真实状态，建立 E2E 缺口清单。

依赖：无。允许修改：测试文档、测试报告；若获得实现授权，才可修改最小测试配置。验收：运行 `pnpm test`、`pnpm typecheck`、`pnpm build` 或记录阻塞原因；明确当前没有浏览器 E2E/视觉基线时的缺口；不改应用代码。

### TEST-002：浏览器 harness 与隔离生命周期

目标：建立批准的浏览器测试入口、开发服务器启动/关闭、临时数据、worker 隔离、失败 artifact 目录。

依赖：TEST-001。允许修改：浏览器测试配置、`tests/e2e` 基础文件、测试脚本和必要的开发依赖（依赖必须先记录并获批准）。验收：一个空 smoke 能启动页面、访问、关闭；重复运行不互相污染；真实命令和版本记录清楚。

### TEST-003：稳定 selector 与可访问性契约

目标：为导航、模式徽章、连接状态、表格行、危险操作、弹窗和错误文本定义稳定 locator；优先 role/label/test id，不使用脆弱 CSS 或中文文本拼接。

依赖：TEST-002。允许修改：测试和必要的 UI selector 标记。验收：主要页面 locator 唯一；键盘可到达关键操作；图标按钮有 aria-label；selector 变更不会依赖视觉样式。

### TEST-004：确定性 fixture、clock、mock gateway 和异常注入

目标：提供 D-001 至 D-007 数据工厂、固定时间/随机、fake gateway、事件队列和网络/数据库故障开关。

依赖：TEST-002。允许修改：`tests/fixtures`、测试 adapters、测试配置；不改生产 gateway 逻辑。验收：同 seed 两次结果一致；Demo 无网络可运行；可注入 timeout、partial fill、reject、stale、重复事件；fixture 无真实 secret。

## 阶段 1：核心浏览器 E2E

### TEST-005：启动、导航与 Demo/Live 模式状态

目标：覆盖 E2E-001：启动、全局壳层、模式徽章、刷新、运行中禁止切换、切换前停止策略和断开连接。

依赖：TEST-003、TEST-004。允许修改：`tests/e2e/mode.spec.*` 及必要 selector。验收：Demo 无网络/secret 启动；Live 切换需要确认；刷新不丢模式；失败有稳定断言。

### TEST-006：Demo 连接 onboarding 与四通道探测

目标：覆盖 E2E-002：manifest 动态字段、必填/未知字段、草稿、测试连接、启用、断开、单 active 和测试不下单。

依赖：TEST-005。允许修改：连接 E2E、fixture、必要 selector。验收：四通道状态分别断言；测试失败/成功均不产生订单；重启恢复 `DISCONNECTED`；Demo 不访问 Live secret。

### TEST-007：Live mock 安全 onboarding 与 secret 防泄漏

目标：覆盖 E2E-003：遮罩、二次确认、启用失败、刷新不自动恢复交易、日志/网络/localStorage/截图/导出无 secret。

依赖：TEST-006。允许修改：Live mock E2E、secret scanning helper、必要安全测试配置。验收：使用固定假 secret 也不能出现在 artifact；确认内容包含 mode/gateway/脱敏账号/能力；失败不会 active。

### TEST-008：行情、K 线、source、时区和 stale

目标：覆盖 E2E-004 与异常 Bar/Tick：标的搜索、订阅/取消、历史分页、实时更新、source/adjustment/timezone、倒序/缺口/脏数据告警。

依赖：TEST-004、TEST-005。允许修改：行情 E2E、数据 fixture、必要 selector。验收：图表显示 source/as_of/timezone/latency/stale；断线不生成未来 tick；异常数据拒绝或显式告警。

### TEST-009：订单、成交、撤单、拒单与幂等

目标：覆盖 E2E-005：Demo 下单全生命周期、部分成交、撤单、拒单原因、详情时间线、重复请求、刷新后不重复下单。

依赖：TEST-004、TEST-006。允许修改：交易 E2E、mock gateway/fixture。验收：每个状态有可见文本和事件；同一 client_request_id 只有一张订单；拒单不自动重试；订单/成交带 mode/source/strategy 归因。

### TEST-010：账户、持仓、风险和 stale 快照

目标：覆盖 E2E-006 与异常账户数据：成交后余额/持仓、保证金、today/yesterday、查询失败、旧快照、缺字段 N/A。

依赖：TEST-009。允许修改：账户 E2E、fixture。验收：数值与来源/时间一致；旧快照明确 stale；不可用资金不会被当作可下单资金；负 margin/非法关系有告警或拒绝。

### TEST-011：策略生命周期与订单归因

目标：覆盖 E2E-007：启动、暂停、恢复、停止、error、heartbeat 超时、Live 确认、停止后编辑参数、strategy_id/run_id、UNASSIGNED。

依赖：TEST-009、TEST-010。允许修改：策略 E2E、fixture。验收：状态转换不越级；Live 未确认不能启动；每个策略订单/成交可追溯；手工订单单独归因。

### TEST-012：PnL、回撤、差异和日志导出

目标：覆盖 E2E-008：已实现/未实现/总 PnL、费用、乘数、币种、策略/日期/模式筛选、gateway 差异、日志跳转、CSV/JSON 导出。

依赖：TEST-010、TEST-011。允许修改：PnL/日志 E2E、导出断言 helper。验收：Demo/Live 默认不混合；stale 价格有标记；UNASSIGNED 不丢失；导出范围正确且无 secret/完整 URL。

### TEST-013：断线、刷新、重启、数据库故障和恢复

目标：覆盖 E2E-009：提交中刷新、gateway 断线、事件乱序、数据库只读、服务 503；恢复顺序和人工确认。

依赖：TEST-009、TEST-010。允许修改：故障注入 E2E、测试 adapter。验收：不重复下单；最终订单状态单一；先同步订单/账户再行情；恢复交易必须确认；错误可诊断。

### TEST-014：Demo reset、导出和 Live 隔离

目标：覆盖 E2E-010：生成两种模式数据、reset、清理统计、mode 导出、secret 引用和审计保留。

依赖：TEST-012、TEST-013。允许修改：reset/isolation E2E、fixture。验收：只清 Demo；Live 订单/secret/审计不变；reset 有确认、幂等和结果；导出有 mode。

## 阶段 2：视觉回归

### TEST-015：桌面宽屏和主题基线

目标：为总览、行情、交易、策略、账户、连接、日志、PnL 建立 1440x900 与 1280x800 的 dark/light（若存在）基线。

依赖：TEST-005 至 TEST-012。允许修改：视觉测试、快照目录、mask 配置。验收：等待稳定状态而非 sleep；动态字段有最小 mask；人工批准前不更新基线；无文字/布局遮挡。

### TEST-016：窄屏、折叠导航和横向表格

目标：验证 1024x768、768x1024、390x844、412x915；覆盖导航折叠、抽屉、表格横滚、图表和弹窗。

依赖：TEST-015。允许修改：视觉/响应式测试、必要 selector。验收：关键操作仍可键盘/触屏访问；没有重叠、裁剪、不可读列或按钮溢出。

### TEST-017：loading/empty/error/stale/danger 视觉状态

目标：为每个主要页面建立加载中、空列表、无权限、连接降级、stale、错误、确认弹窗和成功状态截图。

依赖：TEST-015、TEST-016。允许修改：视觉状态测试、fixture。验收：颜色不是唯一语义；错误可读且不挡控件；loading 不导致 grid 跳动；敏感值不出截图。

## 阶段 3：Gateway 合约与交易所覆盖

### TEST-018：全 manifest schema 与能力 negative matrix

目标：逐一检查 `demo/ctp/xtp/tts/mini/sopt/femas/esunny/tora/ib/rqdata/xt/rpc` 的字段、secret、版本、时区、文档 URL、能力；明确数据服务不能下单。

依赖：TEST-004。允许修改：gateway contract tests、矩阵报告。验收：每个 manifest 有正例和未知/缺失字段负例；`rqdata`/`xt` order/account/positions 为 false；UI 不显示可下单入口。

### TEST-019：交易 gateway mock lifecycle matrix

目标：对 CTP、CTP Mini、FEMAS、Esunny、XTP、SOPT、TORA、IB、TTS、RPC 使用统一 contract suite，验证四通道、symbol、时区、订单/账户/断线语义。

依赖：TEST-018、TEST-006、TEST-009、TEST-010、TEST-013。允许修改：mock adapters、contract tests；禁止真实 gateway。验收：缺能力时显示 N/A/禁用；支持能力全生命周期通过；所有 gateway 都生成独立报告。

### TEST-020：数据服务与跨进程服务负向测试

目标：验证 RQData/XtQuant 只能历史/数据能力，RPC 需要 REQ/SUB、超时和断线可见；不能误导用户为交易账户。

依赖：TEST-018。允许修改：contract/UI E2E。验收：交易页不能从数据服务发单；数据源切换显示 source/adjustment/timezone；RPC 半连接和超时有稳定状态。

## 阶段 4：安全与发布门槛

### TEST-021：安全扫描与全量回归报告

目标：汇总 secret 扫描、敏感 artifact 检查、lint/typecheck/build/unit/integration/e2e/visual/gateway matrix，形成可复现报告和已知限制。

依赖：TEST-001 至 TEST-020。允许修改：CI/测试脚本/报告文档（仅在获授权后）。验收：无 `only/skip`；关键链路重复运行无 flake；失败分类真实；报告不声称未运行命令通过；未验证真实交易所明确列为手工阻塞项。

## 任务完成回执模板

```text
Task: TEST-xxx
Understanding: <5-10 lines>
Files changed: <only allowed files>
Commands:
- <command>: PASS/FAIL/BLOCKED
Evidence: <screenshot/trace/report paths>
Review:
- scope:
- data isolation:
- secret handling:
- flaky risk:
Known issues: <facts only>
Next task: <TEST-xxx>
```


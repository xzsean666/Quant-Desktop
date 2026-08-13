# Windows Desktop Packaging 升级规格

## 1. 产品结果

发布一个面向 Windows x64 的 Quant Desktop 安装包（NSIS `.exe`）。安装后的应用必须在普通用户环境中使用应用内资源启动，不依赖用户预装 Python、Node.js、pnpm、Git、Visual Studio 或仓库源码。

第一阶段的支持承诺是 Windows 11 x64；Windows 10 只有在 vn.py 版本、Electron 版本、VC++ 运行库和 clean VM 全部通过验证后才能单独声明支持。ARM64、32 位 Windows 和 macOS/Linux 不在本阶段承诺范围。

### 1.1 三类执行模式，统一由 vn.py 提供语义

| 模式 | 运行时 | 数据/连接 | 策略与交易语义 | 目的 |
| --- | --- | --- | --- | --- |
| `DEMO_VNPY` | 内置 Python runtime + vn.py `MainEngine/EventEngine` | 官方 `vnpy_paperaccount` + 应用内 `BaseGateway` 兼容的确定性本地行情源；禁止真实账户和 Live secret | `vnpy_ctastrategy`、`vnpy_paperaccount` 和 vn.py order/event/trade/position/PnL 语义 | 无网络风险演示、联调和验收 |
| `BACKTEST_VNPY` | 同一个内置 Python runtime + vn.py CTA backtester | vn.py database/datafeed 或已校验 Dataset；不连接交易账户 | vn.py 回测引擎、策略类、手续费/滑点/合约乘数配置 | 历史回测、参数优化和结果分析 |
| `LIVE_VNPY` | 同一个内置 Python runtime + vn.py engine | 用户确认的 vn.py gateway 和本机 secret | 同一套 vn.py strategy/app 运行时 | 真实行情、账户、订单和成交 |

TypeScript、Next.js 和 Electron 不属于交易执行层。现有 TypeScript Demo/回测仅作为迁移前实现，必须逐步删除或改为 vn.py engine 的 UI 适配；不得继续保留第二套撮合、策略状态、回测或 PnL 口径。

这里的“外部”仅指执行引擎：CTP/TTS/XTP/IB 等外部柜台仍可使用，但必须通过 vn.py gateway 进入同一个 vn.py engine；RQData/XtQuant 或本地 Dataset 只能作为 vn.py datafeed/backtester 的数据输入，不能自行产生订单、成交、策略 callback 或权威 PnL。

`DEMO_VNPY` 的默认实现不是一个含糊的“vn.py 仿真 gateway”：它固定使用 vn.py 官方 `vnpy_paperaccount` 本地仿真应用，再由应用内 `LocalFixtureGateway`（实现 vn.py `BaseGateway`，只发布合约、Tick/Bar 和时间事件，不实现订单撮合）提供确定性行情。订单撮合、订单/成交/持仓事件和 Demo PnL 必须在 vn.py `MainEngine`/`PaperEngine`/vn.py strategy app 进程内完成。`vnpy_tts`、SimNow 或其他仿真柜台需要网络和账号，只能作为单独的 `LIVE_VNPY` 仿真环境验收，不是离线 Demo 的依赖。

为了避免“Demo”概念混淆，`DEMO_VNPY` 必须有显式 provider：

| provider | 用途 | vn.py 组件 | 网络/账号 |
| --- | --- | --- | --- |
| `PAPER_LOCAL`（默认） | 安装后断网可用的确定性 Demo | `vnpy_paperaccount` + `LocalFixtureGateway` + `vnpy_ctastrategy` | 不联网，不读 Live secret |
| `GATEWAY_SIM` | 验证与仿真交易所/柜台的真实 gateway 交互 | 实际 `vn.py gateway`，例如 `vnpy_tts`、CTP test 或 SimNow 对应 gateway | 需要对应仿真账号/endpoint；所有请求仍经 vn.py |

`PAPER_LOCAL` 和 `GATEWAY_SIM` 都不能调用 TypeScript 撮合器。前者的本地行情适配器不是交易引擎，后者的仿真柜台也不是第二套策略或回测引擎。

## 2. 进程架构

```text
Windows user
  |
  v
QuantDesktop.exe (Electron main)
  |-- BrowserWindow -> http://127.0.0.1:<ephemeral-port> (Next standalone)
  |-- preload -> allowlisted IPC only
  |-- PythonSupervisor -> resources/engine/quant-engine.exe or python.exe
  |       |-- embedded CPython + vendored vn.py wheels + .pyd/.dll
  |       |-- one active vn.py gateway/configuration
  |       `-- JSONL stdin/stdout protocol, no public listener
  `-- userData: logs, non-secret config, local database, crash reports

%LOCALAPPDATA%/QuantDesktop/
  data/       normalized orders, trades, bars, PnL and Demo state
  secrets/    OS Credential Manager reference or encrypted-vault metadata
  logs/       redacted structured logs
  updates/    staged update and rollback metadata
```

### 2.1 边界规则

- Renderer 不得导入 `fs`、`child_process`、Python、Prisma、gateway adapter 或 secret vault。
- Electron main 才能启动/停止 Next server 和 Python engine；preload 只暴露 allowlist 命令。
- Python engine 不监听 `0.0.0.0`，默认使用 stdio JSONL；若后续改为 named pipe，必须保留随机 token、ACL 和版本化协议。
- 安装目录和 `resources` 视为只读；写入 `%LOCALAPPDATA%/QuantDesktop`。不要把运行时更新写回安装目录。
- Demo、回测和 Live 都由同一个 vn.py engine 执行，但使用不同的 engine profile、数据源、store 和 secret policy；`DEMO_VNPY`/`BACKTEST_VNPY` 进程不得读取 Live secret，也不得加载 Live gateway 配置。
- `DEMO_VNPY/PAPER_LOCAL` 只加载 `vnpy_paperaccount` 和 `LocalFixtureGateway`；`LocalFixtureGateway` 是 vn.py `BaseGateway` 数据适配器，不得包含第二套订单撮合、策略或 PnL 引擎。
- `DEMO_VNPY/GATEWAY_SIM` 只加载明确列入 manifest 的 vn.py 仿真 gateway；不得把 SimNow/TTS/CTP test 的协议代码直接写进 TypeScript。
- UI 只能发送版本化的 `EngineProfile`、`GatewayConfig`、`StrategyArtifact` 和回测命令；不能自行解释订单撮合或策略 callback。

## 3. Electron 与 Next.js 集成

### 3.1 开发模式

- Electron 连接开发用 Next server，支持现有 `pnpm dev` 工作流。
- Python engine 可以使用 mock vn.py engine 做 IPC 开发，但不能用 TypeScript mock 代替 vn.py 语义验收。
- Demo 生产路径使用 `vnpy_paperaccount` + `LocalFixtureGateway`；测试 mock 只能替换输入或连接故障，不能替换 PaperEngine、vn.py strategy app 或 vn.py event semantics。
- 任何 mock gateway 必须在运行时 manifest 中明确标记；只有 vn.py engine 报告的 gateway/configuration capability 才能显示为可用。

### 3.2 生产模式

1. 构建 Next.js standalone 输出并固定 Node/Electron 版本。
2. Electron main 在随机 loopback 端口启动本地 Next server。
3. 等待带超时的 `/api/health` readiness，再加载 BrowserWindow。
4. 启动时执行 runtime manifest/hash/架构校验。
5. 用户选择 Demo、回测或 Live profile 后，PythonSupervisor 启动同一协议的 vn.py engine；只有 Live 通过风险确认后才允许加载 Live gateway 和 secret。
6. 关闭窗口时先停止策略、断开 gateway、关闭 Python engine，再退出 Next server。

禁止在生产包中依赖 `localhost:3000` 固定端口、全局 `next` 命令或用户的 Node 安装。

## 3.3 vn.py 交易所/gateway 配置

交易所配置是由 vn.py engine 探测结果驱动的版本化对象，不是 UI 自由拼接的字典。交易 gateway、行情 datafeed、RPC/service 和回测数据服务必须分开建模；只有具有交易能力的 vn.py gateway 才能进入交易连接选择器。

每个 `GatewayManifest` 至少包含：

```ts
type GatewayManifest = {
  gateway_id: string;             // 例如 ctp、tts、xtp，由 vn.py 注册信息提供
  display_name: string;
  package_name: string;           // 例如 vnpy_ctp
  package_version: string;
  engine_version: string;
  category: 'trading' | 'datafeed' | 'service';
  markets: string[];
  environments: Array<'DEMO' | 'LIVE' | 'BACKTEST'>;
  fields: Array<{
    key: string;                  // 必须对应实际 vn.py gateway.connect() 字段
    label: string;
    kind: 'text' | 'password' | 'number' | 'file' | 'select';
    required: boolean;
    secret: boolean;
    default_value?: string | number;
    validation: string;
    allowed_in: Array<'DEMO' | 'LIVE' | 'BACKTEST'>;
  }>;
  endpoints: Array<{
    name: string;
    host: string;
    port: number;
    environment: 'DEMO' | 'LIVE';
  }>;
  capabilities: {
    tick: boolean;
    historical_bars: boolean;
    order: boolean;
    cancel: boolean;
    account: boolean;
    positions: boolean;
    simulated: boolean;
  };
  exchange_mapping_version: string;
  timezone: string;
  docs_url: string;
  support_status: 'VERIFIED' | 'CANDIDATE' | 'UNAVAILABLE';
};
```

用户填写的 `GatewayConfig` 必须包含 `config_id`、`gateway_id`、`manifest_version`、`engine_version`、`environment`、`endpoint_id`、规范化字段、`secret_ref`、`account_alias`、`symbol_mapping_version` 和最近一次 probe 结果。原始 secret 不保存到配置；导出配置只包含 secret reference 和脱敏摘要。vn.py `connect()` 签名、gateway package 或合约映射变化时，旧配置进入 `NEEDS_REVIEW`，不能静默连接。

固定工作流：

```text
选择 `DEMO_VNPY`（自动加载 `vnpy_paperaccount` + `LocalFixtureGateway`）或选择 vn.py live gateway -> 读取 manifest -> 选择 `BACKTEST_VNPY`/`LIVE_VNPY` profile
-> 填字段和 endpoint -> schema 校验 -> 保存 secret_ref
-> 不下单 capability probe -> 连接测试
-> 显示 package/endpoint/四通道状态/Exchange 与 symbol mapping 版本
-> 用户确认 -> 设置为唯一 active configuration
```

验收必须覆盖必填字段、未知字段、环境隔离、服务器地址/端口、DNS/代理、交易所枚举、合约乘数、最小价格变动、交易日历、时区、超时/重试、脱敏账户标识、配置导入导出和错误码。CTP、TTS、XTP 等 gateway 的字段不能互相复用，必须以实际 vn.py 包的 `connect()` 和 `ContractData`/`Exchange` 事件为准。

## 4. 内置 Python/vn.py 运行时

### 4.1 发布物要求

运行时构建必须在 Windows x64 runner 上完成并生成可追踪 manifest，至少包含：

```json
{
  "runtime_id": "python-vnpy-win-x64-<version>",
  "python_version": "<pinned>",
  "vnpy_version": "<pinned>",
  "gateway_packages": [{"name": "vnpy_ctp", "version": "<pinned>"}],
  "strategy_apps": ["vnpy_ctastrategy"],
  "backtest_apps": ["vnpy_ctabacktester"],
  "architecture": "win-x64",
  "vc_runtime": "<required-version-or-policy>",
  "engine_protocol": "1",
  "files_sha256": {"relative/path": "<sha256>"}
}
```

优先使用官方 CPython Windows embeddable distribution 加上构建时 vendored third-party packages；也可以使用经过验证的独立 CPython/venv 发行物。无论选择哪一种，必须证明：

- 从任意安装路径启动，不依赖构建机绝对路径和 `PATH`。
- `python.exe`、`python*.dll`、`.pyd`、gateway DLL 和 Qt/其他插件 DLL 都能解析。
- `vnpy`、目标 gateway、策略运行入口和健康检查可导入。
- 包含的第三方包、许可证和 native binary 来源可追踪。
- 运行时资源不在 ASAR 内，升级时整体替换，不原地 `pip install`。

Python 官方文档说明 embeddable package 不包含 pip，第三方包应由应用在构建时一起提供。因此安装器不能在用户机器上临时联网执行 `pip install`。

### 4.2 Python engine 启动契约

Engine 启动后第一条 stdout 消息必须是 `hello`，包含 `protocol_version`、`runtime_id`、`python_version`、`vnpy_version`、`gateway_ids` 和 `capabilities`。任何 import、DLL 或协议错误必须返回稳定错误码并退出，不能只打印堆栈后假装 ready。

最小命令集合：

| 命令 | 必须行为 |
| --- | --- |
| `health` | 返回 runtime、engine、已安装 vn.py gateway manifest 和 capability 状态，不连接真实账户 |
| `probe_gateway` | 按 `gateway_id + manifest_version + environment + endpoint` 做不下单探测，返回字段、版本、合约映射和四通道能力 |
| `connect` | 只接收经过 schema 校验的 `GatewayConfig` 和 secret reference 解引用结果；返回脱敏账户标识和子通道状态 |
| `disconnect` | 停止新订单、撤销/同步策略后断开 gateway |
| `start_strategy` | 接收已生成且已验证的 vn.py 策略 artifact、参数、gateway config id 和 strategy/run id |
| `run_backtest` | 使用 vn.py CTA backtesting engine、指定 datafeed/dataset、合约 metadata、手续费/滑点和策略 artifact 执行回测 |
| `stop_strategy` | 幂等停止指定策略并返回最终状态 |
| `subscribe` | 按 canonical symbol 映射并返回 source/timezone/stale 信息 |
| `shutdown` | 在超时内停止策略、断开 gateway、flush 事件并退出 |

事件必须包含 `event_id`、`occurred_at`、`mode`、`connection_id`、`source`、`severity` 和 `protocol_version`。Secret、完整账户号和 raw gateway response 不得出现在事件中。

## 5. Windows 安装与升级

### 5.1 安装器

- 第一阶段 target：NSIS setup `.exe`，x64。
- `resources/python-runtime-win-x64`、`resources/engine` 和 native DLL 必须通过 `extraResources` 或等价机制放在 ASAR 外。
- 安装器检查 Windows 版本、架构、磁盘空间和 VC++ 运行库；缺失时提供可解释的安装/修复路径。
- 安装包、内置可执行文件和更新包必须代码签名；CI 在无签名凭据时只能产出明确标记的内部构建。
- 安装器不把用户 secret、策略文件或交易数据库放入安装目录。

### 5.2 升级与回滚

- 每个 release 是不可变版本，包含 app、engine、runtime、protocol 和 checksum。
- 升级先下载临时目录，校验签名和 SHA-256，再原子切换版本目录。
- 首次启动新版本通过 health/readiness 和最小 Demo smoke 后才写入 `current`。
- 新版本启动失败、runtime hash 不匹配或协议不兼容时回滚上一版本，并保留脱敏诊断。
- 数据 schema migration 必须向后兼容；安装器不能删除交易历史或 secret。

## 6. 安全与隐私

- Live secret 通过 Windows Credential Manager 或加密 vault port 存储；renderer 只拿 secret reference，不拿原文。
- Python engine 的环境变量、命令行参数和日志不能包含 secret 原文。
- 连接测试只返回 capability、脱敏账户和错误码。
- 策略文件先经过现有 AST/risk validator，再复制到用户数据目录或传入 engine；禁止任意路径执行。
- Electron IPC、engine protocol、runtime manifest、update manifest 都拒绝未知写字段。
- 崩溃报告只包含版本、组件、错误码、request/event id 和脱敏路径。

## 7. 验收标准

### P0 安装和 vn.py Demo/回测

1. 在没有 Python、Node、pnpm、Git 和网络的 clean Windows 11 x64 VM 上安装并启动。
2. 首次进入 `DEMO_VNPY`，由内置 vn.py engine 加载 `vnpy_paperaccount` 和 `LocalFixtureGateway`，可运行策略并产生 vn.py order/trade/PnL/日志事件。
3. `BACKTEST_VNPY` 使用同一 vn.py 策略和合约 metadata；回测结果不能由 TypeScript 重新计算后冒充 vn.py 结果。
4. Demo/回测不访问真实 gateway、不读取 Live secret、不写 Live store。
5. 安装目录权限为普通用户可运行，用户数据写入 `%LOCALAPPDATA%`。

### P0 Runtime 和 Live gate

1. Runtime health 报告固定 Python/vn.py/gateway 版本、架构、协议版本和 hash。
2. 从两个不同路径安装后，Python engine 都能 handshake；不依赖构建机路径。
3. 至少一个明确列入支持矩阵的 vn.py gateway 完成 manifest/schema、endpoint、环境、capability probe、仿真账号或测试环境的 connect、subscribe、account、order/cancel、trade event 和 disconnect 验收。
4. Live 连接、启动策略和下单均有确认；断线不自动恢复下单；重复 request 不重复下单。
5. 没有有效 runtime、协议不兼容或 DLL 缺失时，UI 显示可操作诊断，不允许 Live 启动。

### P0 发布质量

1. Installer、app、engine 和 native binaries 具备签名/校验结果。
2. 升级、取消升级、启动失败回滚和卸载不破坏用户数据。
3. 单元、集成、Electron smoke、Windows clean VM、Demo offline 和 Live mock tests 全部记录实际结果。

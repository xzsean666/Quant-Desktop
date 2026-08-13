# Windows 打包调研与方案记录

调研日期：2026-08-12
原则：只使用官方文档或项目官方仓库作为事实来源；版本在实现前重新核对。

## 1. 官方事实

### Electron

- Electron 官方说明桌面应用需要额外的 packaging/distribution 工具；Electron Forge 是官方推荐入口之一。参见 [Application Distribution](https://www.electronjs.org/docs/latest/tutorial/application-distribution/) 和 [Packaging Your Application](https://www.electronjs.org/docs/latest/tutorial/tutorial-packaging)。
- Electron 的发布还包括代码签名、发布和更新；未签名的 Windows 安装包会增加系统安全提示。参见 [Distribution Overview](https://www.electronjs.org/docs/latest/tutorial/distribution-overview)。
- 本项目选择 `electron-builder` 作为实现工具，是工程决策，不是 Electron 核心自带能力。选择依据是它提供 Windows target、NSIS、`extraResources` 和 ASAR 外置资源配置；实现时必须固定版本并阅读对应版本文档。参见 [electron-builder Windows](https://www.electron.build/docs/win/)、[Application Contents](https://www.electron.build/docs/contents/) 和 [Configuration](https://www.electron.build/docs/configuration/)。

### Python Windows runtime

- Python 官方文档说明 Windows embeddable distribution 是最小 ZIP，包含解释器和 DLL，默认隔离系统环境；不包含 pip。第三方包应由应用构建/安装流程一起提供，不能把用户机 `pip install` 当作产品安装步骤。参见 [Using Python on Windows: The embeddable package](https://docs.python.org/3/using/windows.html#the-embeddable-package)。
- 因此本项目采用“构建时 vendoring、安装时只解压、运行时不联网安装”的原则。是否使用官方 embeddable distribution、独立 CPython 或其他可重定位发行物，必须通过 WDTASK-009 至 WDTASK-013 的路径、import、native DLL 和 clean VM 验收后锁定。

### vn.py

- vn.py 官方仓库当前公开建议 Windows 11 及以上、64 位 Python 3.10 以上，并推荐使用其 VeighNa Studio 发行物；gateway 和 native 依赖会随版本变化。vn.py 官方应用模块还包括 `vnpy_ctastrategy`、`vnpy_ctabacktester` 和 `vnpy_paperaccount`：前两者分别用于 CTA 自动交易和 CTA 回测，后者是本地仿真交易 app，不是交易 gateway。`vnpy_paperaccount` 需要行情输入才能在本地撮合，因此离线 Demo 需要一个只实现 vn.py `BaseGateway` 行情事件的 `LocalFixtureGateway`。参见 [vn.py official repository](https://github.com/vnpy/vnpy)、[vnpy_ctastrategy](https://github.com/vnpy/vnpy_ctastrategy)、[vnpy_ctabacktester](https://github.com/vnpy/vnpy_ctabacktester) 和 [vnpy_paperaccount](https://github.com/vnpy/vnpy_paperaccount)。
- 这不能直接证明把整个 VeighNa Studio 原样嵌入本产品是可行或可再分发的。必须单独确认目标 gateway 包、许可证、依赖、C++ DLL 和产品分发许可；未完成前只能标为 candidate/unverified。

### Microsoft Visual C++ runtime

- Microsoft 说明使用 MSVC 构建的应用需要目标架构匹配且版本不低于构建工具的 Visual C++ Redistributable；官方推荐使用受支持的最新 v14 redistributable。参见 [Latest Supported Visual C++ Redistributable Downloads](https://learn.microsoft.com/en-us/cpp/windows/latest-supported-vc-redist) 和 [Redistribute Visual C++ files](https://learn.microsoft.com/en-us/cpp/windows/redistributing-visual-cpp-files)。
- 安装策略必须明确是 NSIS prerequisite/central deployment 还是经过许可审查的 app-local DLL。不能把“用户已有 VC++”当作安装即用保证。

### Tauri 作为替代方案

- Tauri 官方支持将 Python CLI/API 或 PyInstaller binary 作为 sidecar，并要求按 target triple 提供对应 binary。参见 [Embedding External Binaries](https://v2.tauri.app/develop/sidecar/)。
- Tauri Windows 发布可生成 MSI 或 NSIS setup；WebView2 runtime 的安装策略必须单独配置，MSI 还受 WiX/Windows 构建环境限制。参见 [Windows Installer](https://v2.tauri.app/distribute/windows-installer/)。
- Tauri 更小，但本仓库当前是 Next.js/Node 服务链；若不把 Next 改成静态前端并新增 Rust host，迁移面、CI 和 IPC 边界都会增加。因此本阶段不采用 Tauri；它保留为 Electron 无法满足资源、性能或安全门禁时的独立评估。

## 2. 方案比较

| 方案 | 优点 | 关键风险 | 本阶段判断 |
| --- | --- | --- | --- |
| Electron + Python sidecar | 复用 Next/Node；主进程管理子进程成熟；NSIS/资源布局直接 | 包体较大；需严控 IPC 和 native DLL | 推荐 |
| Tauri + Python sidecar | 包体较小；sidecar 和权限边界清晰 | Rust host、WebView2、Next server 迁移和 CI 增加 | 后备 |
| Electron + PyInstaller 单文件 engine | engine 发布简单 | PyInstaller 对 vn.py/Qt/native DLL/插件的隐式依赖可能漏打包；调试和更新复杂 | 只作为实验，不作为首选假设 |
| Electron + 用户自行安装 Python | 初期开发快 | 不符合安装即用；版本、DLL、权限和支持成本不可控 | 拒绝 |
| 把 Python/vn.py 编译成纯 Node addon | 理论上单进程 | C++/Python ABI、gateway 生态和维护成本极高 | 拒绝 |
| 原样打包 VeighNa Studio | 可能快速获得完整运行时 | 产品集成、许可证、品牌、升级、数据边界和定制能力不明确 | 只作供应商方案评估 |

## 3. 推荐落地路线

1. 先完成 `DEMO_VNPY` Electron offline 包：证明 UI、Next standalone、vn.py engine、`vnpy_paperaccount`、`LocalFixtureGateway`、安装器和用户数据路径正确。
2. 再锁定 `vnpy_ctastrategy`、`vnpy_ctabacktester` 和官方 `vnpy_paperaccount`，实现离线 Demo；另行锁定一个 P0 live gateway（CTP/其他）完成 Windows runtime 构建和 `health`。
3. 通过 fixture `BaseGateway` 完成 GatewayManifest/GatewayConfig、endpoint、交易所/symbol mapping、IPC、模式隔离、幂等和错误恢复；随后再用合法 TTS/SimNow 仿真账户验收真实 gateway 路径。
4. 验证 `BACKTEST_VNPY` 与 `DEMO_VNPY` 共用策略 artifact 和合约 metadata 后，才开放真实 Live gateway；未通过 runtime hash、VC++、签名、clean VM 和风险确认的构建不允许 Live。

## 4. 主要风险与缓解

| 风险 | 影响 | 缓解/门禁 |
| --- | --- | --- |
| `.pyd/.dll` 与 Python/VC++ ABI 不匹配 | engine 启动崩溃或 gateway import 失败 | Windows runner 构建；逐个 native load probe；锁 Python/包/架构 |
| embeddable runtime 路径不可重定位 | 只在构建机可运行 | 删除绝对路径；两个安装路径 clean VM smoke |
| Qt/plugin 目录漏打包 | UI/engine 启动后无窗口或连接失败 | manifest + native dependency audit + clean VM |
| ASAR 内 executable 无法加载 | Python/engine 找不到 DLL | `extraResources`/ASAR 外布局测试 |
| Demo/回测误加载 Live gateway 或配置 | 交易安全事故 | vn.py engine profile、GatewayConfig environment、独立 store、无网络测试、secret port 拒绝 |
| Electron IPC 过宽 | 本地任意命令执行 | preload allowlist、schema、无 Node integration |
| 更新覆盖 userData | 历史订单/secret 丢失 | 版本目录、原子切换、migration backup、rollback test |
| 无签名安装包被拦截 | 用户无法安装或误以为病毒 | Windows code signing、发布前 clean VM 和签名检查 |
| gateway 官方支持变化 | 回归或错误承诺 | 每个 release 重新 capability probe，支持矩阵分级 |
| license/交易边界混淆 | 隐私和架构违规 | Server 只做 control plane；本地交易事件不出 Server |

## 5. 未决问题，必须在实现前回答

1. 首个 P0 live gateway 是 `vnpy_ctp` 还是其他包？Live 仿真账号使用 TTS/SimNow 时，其 endpoint、账号和服务器地址由谁提供？离线 `DEMO_VNPY` 不依赖这些外部账号。
2. 目标 vn.py、`vnpy_ctastrategy`、`vnpy_ctabacktester`、Python 和 gateway 的确切版本、再分发许可证和 native DLL 来源是什么？
3. 每个交易所/gateway 的 `connect()` 字段、endpoint、Exchange/symbol mapping、合约乘数、最小价格变动和交易日历如何锁定版本？
4. 是否允许安装器联网下载 VC++（Electron 默认不需要 WebView2），还是必须完全离线？
5. Windows 代码签名证书、时间戳服务和 release artifact 存储在哪里？
6. 真实 Live 策略是否允许任意用户上传 Python 文件，还是只允许运行经过生成/审计的 vn.py strategy artifact？
7. 是否需要企业离线安装镜像、代理配置、自动更新频道和长期支持版本？

## 6. 研究边界

本调研没有声称：任何当前 gateway 已在本仓库真实账户上连接成功；任何 `.pyd/.dll` 已可直接打包；或只添加 Electron 就能提供实盘。上述内容必须由任务清单中的 Windows 构建、mock、仿真账户和 clean VM 验收逐项证明。

# 调研与来源记录

## 0. 强制结论

vn.py 是本产品唯一的交易执行内核。`DEMO_VNPY` 使用官方 `vnpy_paperaccount` + 应用内 `LocalFixtureGateway`，`BACKTEST_VNPY` 使用 vn.py CTA backtesting，`LIVE_VNPY` 使用 vn.py 真实 gateway。Electron、Next.js、TypeScript、本地 read model 不得另实现撮合、策略 callback、回测成交或权威 PnL。Windows runtime、引擎启动、交易所配置、安装验收和清理任务详见 [`docs/windows-desktop-packaging`](../windows-desktop-packaging/README.md)。

## 1. vn.py 官方支持列表

参考：<https://github.com/vnpy/vnpy>、<https://github.com/vnpy/vnpy_paperaccount>（访问日期：2026-08-12）。官方 README 当前列出国内 gateway：CTP、CTP Mini、CTP Securities、FEMAS、Esunny、HTS、XTP、TORA、OST、EMT、SGIT、KsGold、LStar、Rohon、Jees、ComStar、TTS；海外 gateway：Interactive Brokers、Esunny 9.0、Direct Futures；并单列 RQData、XtQuant 和 RPC 等特殊应用/服务。`vnpy_paperaccount` 是官方本地仿真 app，不是 gateway；离线 Demo 需要把确定性行情作为 vn.py `BaseGateway` 事件输入。

该列表是“框架生态支持”而非本产品已验证列表。vn.py 4.x 及各 gateway 已拆分为独立包，字段、依赖、许可证、行情/交易能力和版本会变化。实现前要锁定版本并以实际 gateway `connect()`、事件和官方文档做 capability probe。未完成真实账号或仿真验证的项目只能显示“需安装/需验证”。

官方仓库还说明 `cta_strategy`、`cta_backtester`、`spread_trading`、`option_master` 等是应用模块；它们不等于交易 gateway，不应在连接选择器中和交易所混为一类。

## 2. 设计稿

参考：<https://stitch.withgoogle.com/projects/12280844402348693322>（用户提供）。当前抓取环境无法读取项目画面或导出组件，因此本文档没有假设其具体字段、页面数量或代码。实现时由产品/设计人员补充截图或可访问设计 token，再映射到 `02-UI-SPEC.md`；业务范围仍以本文档为准。

保留的设计方向：统一视觉语言、清晰层级、适合交易工作区的密度和状态表达。需要避免把设计稿中的虚拟货币、钱包或交易所品牌隐喻带入中国市场 gateway 产品。

## 3. 成熟终端模式

### TradingView Account Manager

参考：<https://www.tradingview.com/support/solutions/43000786138-what-is-the-account-manager/>（访问日期：2026-08-12）。公开说明显示 Account Manager 位于图表底部，连接 broker 后提供账户摘要、订单/持仓/历史，并展示 balance、equity、realized/unrealized PnL、margin、available funds 和 margin buffer 等指标。

本项目借鉴：顶部账户摘要 + 下方订单/持仓/历史分区；指标必须带来源和更新时间；连接状态与交易工作区保持可见。没有照搬 TradingView 品牌、布局代码或视觉资产。

### Sierra Chart

参考：<https://www.sierrachart.com/index.php?page=doc%2FTradeAccountAndRiskManagement.php>（访问日期：2026-08-12）。公开文档强调连接 data feed、管理 trade account 和 simulated/live order routing/risk management。

本项目借鉴：连接生命周期、模拟/实盘分离、风险管理和账户设置要成为显式工作流；断线、账户和路由状态不能藏在设置页。没有假设其内部实现。

### Trading terminal chart layout

参考：<https://tradingview.com/charting-library-docs/latest/trading_terminal/>（访问日期：2026-08-12）。其文档展示 trading platform 的多图表布局能力。

本项目借鉴：行情页允许稳定的图表/盘口/事件布局，并提供来源、时间和 stale 状态；MVP 先单标的主图，不提前做复杂多图同步。

## 4. 关键推论与限制

1. 交易 gateway 和 datafeed 应分开建模：vn.py 官方列表本身也把 RQData/XtQuant 作为行情/特殊服务列出。
2. 实时行情和订单应共享 active gateway 的 symbol mapping 与交易时段；历史 K 线可回退 datafeed，因此每根 Bar 必须记录来源和口径。
3. PnL 不应只展示 gateway 一个字段：策略归因、费用、乘数和无归因订单需要本地可重算模型。
4. 本地客户端的 API credential 不应上传云端；这属于产品隐私和交易安全约束，不是从某个第三方 UI 直接推导出的事实。
5. 所有外部资料会变化；实现前重新核对版本和链接，若事实变化先更新本文件和相关决策。

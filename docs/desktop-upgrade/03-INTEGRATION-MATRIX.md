# vn.py Gateway 对接矩阵

## 1. 版本与核对规则

当前矩阵根据 vn.py 官方仓库 README 的公开 gateway 列表整理。vn.py 及各独立 gateway 包会变化；开始实现前必须锁定 vn.py 主版本、gateway 包版本、Python 版本，并执行一次 capability probe。列表存在不等于当前环境已安装或某个账号有权限。

## 2. 官方 gateway 分类

| 分类 | gateway id | 官方公开支持范围 | MVP UI 标签 | 默认优先级 |
| --- | --- | --- | --- | --- |
| 国内期货/期权 | `ctp` | CTP 国内期货、期权 | CTP | P0 |
| 国内期货/期权 | `mini` | CTP Mini 国内期货、期权 | CTP Mini | P1 |
| ETF 期权 | `sopt` | CTP 证券/ETF 期权 | CTP Securities | P1 |
| 国内期货 | `femas` | 飞马国内期货 | FEMAS | P1 |
| 国内期货/黄金 TD | `esunny` | 易盛国内期货、黄金 TD | Esunny | P1 |
| ETF 期权 | `hts` | 顶点 HTS ETF 期权 | HTS | P2 |
| A 股/ETF 期权 | `xtp` | 中泰 XTP 国内证券、ETF 期权 | XTP | P0（证券） |
| A 股/ETF 期权 | `tora` | 华鑫奇点国内证券、ETF 期权 | TORA | P1 |
| A 股 | `ost` | 东证 OST 国内证券 | OST | P2 |
| A 股 | `emt` | 东方财富 EMT 国内证券 | EMT | P2 |
| 黄金 TD/期货 | `sgit` | 飞鼠黄金 TD、国内期货 | SGIT | P2 |
| 黄金 TD | `ksgold` | 金仕达黄金 | KsGold | P2 |
| 期货资管 | `lstar` | 利星资管 | LStar | P2 |
| 期货资管 | `rohon` | 融航 | Rohon | P2 |
| 期货资管 | `jees` | 杰宜斯 | Jees | P2 |
| 银行间 | `comstar` | 中汇亿达银行间市场 | ComStar | P2 |
| 仿真期货 | `tts` | TTS 国内期货仿真 | TTS Demo | P0（Demo） |
| 海外证券/期货/期权 | `ib` | Interactive Brokers 海外证券、期货、期权、贵金属等 | Interactive Brokers | P1 |
| 海外期货 | `tap` | 易盛 9.0 外盘 | Esunny 9.0 | P2 |
| 海外期货 | `da` | 直达期货 | Direct Futures | P2 |
| 行情/跨进程 | `rqdata` | RQData 跨市场实时行情 | RQData Datafeed | P1（数据） |
| 行情/跨进程 | `xt` | XtQuant 跨市场行情 | XtQuant Datafeed | P1（数据） |
| 跨进程 | `rpc` | vn.py RPC 服务 | RPC | P2 |

`rqdata`、`xt` 和 `rpc` 不是普通交易账户 gateway。它们在 UI 中应出现在“数据服务/运行时服务”类别，不能让用户误以为填写它们即可下单。

## 3. MVP 建议范围

**强制规则：所有 MVP 模式都通过 vn.py engine。** `DEMO_VNPY` 必须使用官方 `vnpy_paperaccount` + 实现 vn.py `BaseGateway` 的 `LocalFixtureGateway`，`BACKTEST_VNPY` 必须使用 `vnpy_ctabacktester`/vn.py 回测引擎，`LIVE_VNPY` 使用 vn.py 真实 gateway。`LocalFixtureGateway` 只提供行情事件，不实现第二套撮合；`vnpy_tts`/SimNow 只作为需要网络账号的独立仿真柜台验收路径。本文历史的“内置 Demo adapter”表述只表示迁移前代码，不是最终架构。

### P0 实现

- `DEMO_VNPY`：内置 vn.py engine + `vnpy_paperaccount` + `LocalFixtureGateway`。
- `BACKTEST_VNPY`：内置 vn.py engine + `vnpy_ctabacktester`。
- `ctp`：中国期货主路径，字段和事件模型覆盖最完整。
- `xtp`：如果产品首批目标是 A 股/ETF，应与 CTP 并列 P0；否则延后到 P1。

### P1 兼容

`mini`、`sopt`、`femas`、`esunny`、`tora`、`ib`、`rqdata`、`xt`。P1 先完成 manifest、能力探测和连接测试，再按用户真实账号验证下单与行情，不把未验证的 gateway 标为“已支持”。

### P2 展示但不承诺

其余官方列表项可在选择器显示为“需安装/需验证”，必须提供文档链接和缺失依赖说明。不能渲染可提交但永远失败的假表单。

## 4. 统一 manifest

每个交易 gateway 的 manifest 至少包含：

```ts
type GatewayManifest = {
  id: string;
  displayName: string;
  category: 'futures' | 'securities' | 'options' | 'overseas' | 'data' | 'service';
  markets: string[];
  packageName: string;
  packageVersionRange: string;
  fields: Array<{
    key: string;
    label: string;
    kind: 'text' | 'password' | 'number' | 'select' | 'file';
    required: boolean;
    secret: boolean;
    placeholder?: string;
    validation: string;
  }>;
  capabilities: {
    tick: boolean;
    historicalBars: boolean;
    order: boolean;
    cancel: boolean;
    account: boolean;
    positions: boolean;
    simulated: boolean;
  };
  timezone: string;
  docsUrl: string;
};
```

Manifest 只描述字段和能力，不存 secret。实际字段名必须以 Python engine 中对应 vn.py gateway 的 `connect()` 签名、注册信息和官方文档为准，不能从 gateway 名称推断。TypeScript 不得复制一套交易实现。

## 5. 对接验收矩阵

每个宣布“已支持”的 gateway 都必须通过以下测试：

| 层次 | 验收 |
| --- | --- |
| schema | 必填字段、secret 字段、未知字段拒绝、脱敏摘要 |
| lifecycle | 保存草稿、测试、启用、断开、删除 secret、重启恢复为 DISCONNECTED |
| capability | transport/行情/交易/账户四通道真实探测并显示 |
| market | 订阅 tick、取消订阅、历史 bar、时区/合约映射 |
| trading | 下单、状态回报、撤单、拒单、重复 request 幂等 |
| account | 余额、持仓、委托、成交、查询失败和 stale 标记 |
| safety | Live 二次确认、断线不自动下单、日志/崩溃报告无 secret |
| demo isolation | Demo 不读取 Live secret、不访问真实网络、不写 Live 数据 |

# 交易所与交易柜台接入总览 (Exchange & Gateway Guide)

欢迎使用 **Quant-Desktop** 交易所接入指南！本项目基于开源量化框架 [VeighNa (vn.py)](https://github.com/vnpy/vnpy) 接口生态进行构建，并提供了系统化的一体化交易管理与策略执行能力。

本文件夹采用**一个交易所一个独立文档**的标准化架构编写，包含各大交易所的规则要点、接口包来源、官方网站链接、字段配置说明与常见问题排查。

---

## 1. 交易所独立接入文档索引

### 🇨🇳 国内金融期货与商品期货交易所
- 📊 **[中国金融期货交易所 (CFFEX)](./cffex.md)** —— 股指期货 (`IF/IH/IC/IM`)、国债期货 (`TS/TF/T/TL`)、股指期权
- 🏗️ **[上海期货交易所 (SHFE)](./shfe.md)** —— 螺纹钢、热卷、沪铜、沪铝、沪金、沪银、橡胶（**严格区分平今/平昨**）
- 🛢️ **[上海国际能源交易中心 (INE)](./ine.md)** —— 原油、低硫燃料油、集运指数欧线、国际铜（**严格区分平今/平昨**）
- 🌾 **[大连商品交易所 (DCE)](./dce.md)** —— 铁矿石、豆粕、棕榈油、生猪、焦炭、焦煤（通用平仓、组合套利 `SP/SPC`）
- 🧪 **[郑州商品交易所 (CZCE)](./czce.md)** —— 纯碱、甲醇、PTA、白糖、玻璃（3位/4位数字年份合约兼容转换）
- 🔋 **[广州期货交易所 (GFEX)](./gfex.md)** —— 碳酸锂、工业硅等绿色新能源关键衍生品

### 📈 国内证券与A股股票交易所
- 🏙️ **[上海证券交易所 (SSE)](./sse.md)** —— 沪市主板、科创板 (688)、沪市 ETF (510/588)、上证50/300ETF期权
- 🌆 **[深圳证券交易所 (SZSE)](./szse.md)** —— 深市主板、创业板 (300)、深市 ETF (159)、创业板ETF期权
- 🏢 **[北京证券交易所 (BSE)](./bse.md)** —— 创新型中小企业股票 (82/83/87/88/43 代码段)
- 🪙 **[上海黄金交易所 (SGE)](./sge.md)** —— 黄金现货延期 Au(T+D)、白银延期 Ag(T+D)

### 🌏 香港与全球海外衍生品交易所
- 🇭🇰 **[香港交易所 (HKEX)](./hkex.md)** —— 港股正股 (如腾讯 `00700`)、恒生指数期货 (`HSI`)、恒生科技期货 (`HSTECH`)
- 🇺🇸 **[芝加哥商业交易所 (CME)](./cme.md)** —— E-mini 纳指 (`NQ`)、E-mini 标普 (`ES`)、比特币期货 (`BTC`)
- 🇺🇸 **[芝加哥期货交易所 (CBOT)](./cbot.md)** —— 10年期美国国债 (`ZN`)、美大豆 (`ZS`)、玉米 (`ZC`)、小麦 (`ZW`)
- 🇺🇸 **[纽约商业交易所 (NYMEX)](./nymex.md)** —— WTI 原油 (`CL`)、天然气 (`NG`)、微型原油 (`MCL`)
- 🇺🇸 **[纽约商品交易所 (COMEX)](./comex.md)** —— COMEX 黄金 (`GC`)、白银 (`SI`)、高级铜 (`HG`)
- 🇪🇺 **[欧洲期货交易所 (EUREX)](./eurex.md)** —— Euro Stoxx 50 指数期货 (`FESX`)、德国国债期货 (`Bund`)
- 🌐 **[洲际交易所 (ICE)](./ice.md)** —— Brent 布伦特原油期货 (`B`)、美元指数期货 (`DX`)

### 🛠️ 仿真测试与数据集群服务
- 🧪 **[上期技术 SimNow 7x24 仿真平台](./simnow.md)** —— 国内期货免费全天候测试环境
- 🕹️ **[VeighNa 官方 TTS 仿真服务](./tts.md)** —— OpenCTP 7x24 模拟测试服务器
- 🚀 **[Quant-Desktop 内置高仿真 Demo 引擎](./demo.md)** —— 本地零依赖 100 万虚拟资金模拟撮合
- 📡 **[米筐 RQData 金融数据服务](./rqdata.md)** —— 跨市场高频历史 Bar 与财务因子数据
- ⚡ **[迅投 QMT / XtQuant 极速服务](./xtquant.md)** —— 本地 MiniQmt 终端行情与两融直连
- 🔗 **[vn.py RPC 跨进程分布式集群](./rpc.md)** —— ZeroMQ 架构跨网络机房托管交易集群

---

## 2. 交易所与网关驱动支持矩阵

| 交易所代码 | 交易所全称 | 核心品种分类 | 推荐底层驱动包 | 官方文档 / 申请渠道 | 独立指南 |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `CFFEX` | 中国金融期货交易所 | 股指/国债期货 | `vnpy_ctp` / `vnpy_femas` | [中金所官网](http://www.cffex.com.cn/) | [详细文档](./cffex.md) |
| `SHFE` | 上海期货交易所 | 金属/能源化工 | `vnpy_ctp` / `vnpy_mini` | [上期所官网](https://www.shfe.com.cn/) | [详细文档](./shfe.md) |
| `INE` | 上海国际能源交易中心 | 原油/国际铜/集运 | `vnpy_ctp` / `vnpy_mini` | [能源中心官网](https://www.ine.cn/) | [详细文档](./ine.md) |
| `DCE` | 大连商品交易所 | 铁矿/农产品/塑料 | `vnpy_ctp` / `vnpy_mini` | [大商所官网](http://www.dce.com.cn/) | [详细文档](./dce.md) |
| `CZCE` | 郑州商品交易所 | 纯碱/甲醇/白糖 | `vnpy_ctp` / `vnpy_esunny` | [郑商所官网](http://www.czce.com.cn/) | [详细文档](./czce.md) |
| `GFEX` | 广州期货交易所 | 碳酸锂/工业硅 | `vnpy_ctp` / `vnpy_femas` | [广期所官网](http://www.gfex.com.cn/) | [详细文档](./gfex.md) |
| `SSE` | 上海证券交易所 | 主板/科创板/ETF | `vnpy_xtp` / `vnpy_tora` / `vnpy_xt` | [上交所官网](http://www.sse.com.cn/) | [详细文档](./sse.md) |
| `SZSE` | 深圳证券交易所 | 主板/创业板/ETF | `vnpy_xtp` / `vnpy_tora` / `vnpy_xt` | [深交所官网](http://www.szse.cn/) | [详细文档](./szse.md) |
| `BSE` | 北京证券交易所 | 中小企业股票 | `vnpy_xtp` / `vnpy_tora` / `vnpy_xt` | [北交所官网](http://www.bse.cn/) | [详细文档](./bse.md) |
| `SGE` | 上海黄金交易所 | 黄金T+D/白银T+D | `vnpy_ksgold` / `vnpy_sgit` | [金交所官网](https://www.sge.com.cn/) | [详细文档](./sge.md) |
| `HKEX` | 香港交易所 | 港股正股/恒指期货 | `vnpy_ib` (盈透证券) | [港交所官网](https://www.hkex.com.hk/) | [详细文档](./hkex.md) |
| `CME` | 芝加哥商业交易所 | 纳指标普/比特币 | `vnpy_ib` (盈透证券) | [CME官网](https://www.cmegroup.com/) | [详细文档](./cme.md) |
| `CBOT` | 芝加哥期货交易所 | 美债/大豆/小麦 | `vnpy_ib` (盈透证券) | [CBOT官网](https://www.cmegroup.com/) | [详细文档](./cbot.md) |
| `NYMEX` | 纽约商业交易所 | WTI原油/天然气 | `vnpy_ib` (盈透证券) | [NYMEX官网](https://www.cmegroup.com/) | [详细文档](./nymex.md) |
| `COMEX` | 纽约商品交易所 | 黄金/白银/铜 | `vnpy_ib` (盈透证券) | [COMEX官网](https://www.cmegroup.com/) | [详细文档](./comex.md) |
| `EUREX` | 欧洲期货交易所 | 欧洲50/德国国债 | `vnpy_ib` (盈透证券) | [EUREX官网](https://www.eurex.com/) | [详细文档](./eurex.md) |
| `ICE` | 洲际交易所 | 布伦特原油/美元指数 | `vnpy_ib` (盈透证券) | [ICE官网](https://www.theice.com/) | [详细文档](./ice.md) |

---

## 3. 标准接入四步法

```mermaid
sequenceDiagram
    autonumber
    actor Trader as 交易员 / 开发者
    participant App as Quant-Desktop (UI)
    participant Core as Connection Manager
    participant GW as 交易网关 / 柜台

    Trader->>App: 1. 打开【连接配置 (Connections)】页面
    Trader->>App: 2. 选择目标网关驱动 (如 CTP / XTP / IB / Demo)
    Trader->>App: 3. 填入账户凭证 (账号/密码/前置地址/AppID/AuthCode)
    Trader->>App: 4. 点击【测试连通性 (Test Connection)】
    App->>Core: 校验配置并调用 Adapter 建立 Socket 通信
    Core->>GW: 发起登录握手、认证与交易日确认
    GW-->>Core: 确认成功并返回就绪状态
    Core-->>App: 反馈测试通过 (SUCCESS)
    Trader->>App: 5. 启用连接并在行情与策略中使用
```

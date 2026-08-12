# 全交易所规格与交易网关配置调研及落地报告

**生成时间**: 2026-08-12  
**执行版本**: Quant Desktop v1.0.0  
**状态**: ✅ 全部 16 家交易所与 13 款网关配置已完成全链路调研、代码落地与自动化测试验证

---

## 1. 调研背景与核心规则差异

在量化交易系统（特别是连接 CTP / XTP / TORA / IB 等多种柜台）中，不同交易所的核心交易机制存在关键差异，如果不按交易所精准适配，会导致严重拒单（Reject）或结算违规：

### 1.1 平仓报单机制 (Offset Rule)
- **严格区分平今与平昨 (`SPLIT_TODAY_YEST`)**：
  - **上期所 (SHFE)** 与 **上海国际能源交易中心 (INE)**
  - 必须明确使用 `CLOSE_TODAY`（平今仓）或 `CLOSE_YESTERDAY`（平昨仓）。若持昨仓报平今、或持今仓报平昨，柜台将直接拒单。
- **通用平仓 (`GENERIC_CLOSE`)**：
  - **中金所 (CFFEX)**、**大商所 (DCE)**、**郑商所 (CZCE)**、**广期所 (GFEX)**、**CME Group (CME/CBOT/NYMEX/COMEX)**、**EUREX**、**ICE**
  - 使用标准 `CLOSE` 即可，柜台/交易所按先开先平（FIFO）撮合。
- **现货买卖无需平仓标志 (`NOT_APPLICABLE`)**：
  - **上交所 (SSE)**、**深交所 (SZSE)**、**北交所 (BSE)** 股票/ETF 现货
  - 采用直接买入（BUY）/ 卖出（SELL），不携带期货特有的 Offset 字段。

### 1.2 结算交收机制 (Settlement Rule)
- **T+0 回转交易**: 国内所有期货交易所 (CFFEX, SHFE, INE, DCE, CZCE, GFEX)、期权、ETF基金、美股/港股期货与海外期货 (CME, NYMEX 等)。
- **T+1 交易交收**: A 股股票现货 (SSE, SZSE, BSE)。
- **T+0 买卖 / T+2 资金交收**: 港股正股 (HKEX)。

---

## 2. 交易所规格完整矩阵清单 (16 家交易所)

| 交易所代码 | 交易所全称 | 资产类别 | 平仓规则 | 结算制度 | 时区 | 核心品种示例与乘数 |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **CFFEX** | 中国金融期货交易所 | 期货 / 期权 | 通用平仓 | T+0 | Asia/Shanghai | 沪深300 (IF, x300), 上证50 (IH, x300), 30年国债 (TL, x10000) |
| **SHFE** | 上海期货交易所 | 商品期货 / 期权 | **严格平今/平昨** | T+0 | Asia/Shanghai | 螺纹钢 (RB, x10), 沪铜 (CU, x5), 沪金 (AU, x1000) |
| **INE** | 上海国际能源交易中心 | 国际期货 / 期权 | **严格平今/平昨** | T+0 | Asia/Shanghai | 原油 (SC, x1000), 集运指数欧线 (EC, x50) |
| **DCE** | 大连商品交易所 | 商品期货 / 期权 | 通用平仓 | T+0 | Asia/Shanghai | 豆粕 (M, x10), 铁矿石 (I, x100), 焦炭 (J, x100) |
| **CZCE** | 郑州商品交易所 | 商品期货 / 期权 | 通用平仓 | T+0 | Asia/Shanghai | 甲醇 (MA, x10), 纯碱 (SA, x20), 白糖 (SR, x10) |
| **GFEX** | 广州期货交易所 | 新能源期货 / 期权 | 通用平仓 | T+0 | Asia/Shanghai | 碳酸锂 (LC, x1), 工业硅 (SI, x5) |
| **SSE** | 上海证券交易所 | 股票 / ETF / 期权 | 现货买卖 | T+1 (ETF T+0) | Asia/Shanghai | 贵州茅台 (600519), 300ETF (510300), 科创50 (588000) |
| **SZSE** | 深圳证券交易所 | 股票 / ETF / 期权 | 现货买卖 | T+1 (ETF T+0) | Asia/Shanghai | 平安银行 (000001), 宁德时代 (300750), 创业板ETF (159915) |
| **BSE** | 北京证券交易所 | 创新型股票 | 现货买卖 | T+1 | Asia/Shanghai | 贝特瑞 (835185) (常规 ±30% 涨跌幅限制) |
| **HKEX** | 香港交易所 | 股票 / ETF / 期货 | 现货买卖/期货 | T+0 (交收 T+2)| Asia/Hong_Kong | 腾讯控股 (00700), 恒生指数期货 (HSI, x50) |
| **CME** | 芝加哥商业交易所 | 全球期货 / 期权 | 通用平仓 | T+0 | America/Chicago | 纳指100 (NQ, x20), 标普500 (ES, x50) |
| **CBOT** | 芝加哥期货交易所 | 农产品 / 美债期货 | 通用平仓 | T+0 | America/Chicago | 10年期美债 (ZN, x1000), 玉米 (ZC, x50) |
| **NYMEX** | 纽约商业交易所 | 能源期货 | 通用平仓 | T+0 | America/New_York | WTI 原油 (CL, x1000), 天然气 (NG, x10000) |
| **COMEX** | 纽约商品交易所 | 贵金属期货 | 通用平仓 | T+0 | America/New_York | COMEX 黄金 (GC, x100), 白银 (SI, x5000) |
| **EUREX** | 欧洲期货交易所 | 欧洲股指 / 债券 | 通用平仓 | T+0 | Europe/Berlin | Euro Stoxx 50 (FESX, x10) |
| **ICE** | 洲际交易所 | 全球能源 / 外汇 | 通用平仓 | T+0 | America/New_York | 布伦特原油 (B, x1000), 美元指数 (DX, x1000) |

---

## 3. 架构落地与代码模块

### 3.1 交易所注册表与规则引擎
- **文件**: [`packages/trading/src/domain/exchange-registry.ts`](file:///home/sean/git/Quant-Services/Quant-Desktop/packages/trading/src/domain/exchange-registry.ts)
- 导出 `ALL_EXCHANGE_SPECS`, `getExchangeSpec(code)`, `listAllExchangeSpecs()`, `getAllConfiguredInstruments()`。
- 定义交易时段明细 (`tradingSessions`)、涨跌幅限制规则 (`priceLimitDescription`)、代表性合约与乘数。

### 3.2 13 款网关 Manifest 与快速预设环境
- **文件**: [`packages/trading/src/domain/gateway-registry.ts`](file:///home/sean/git/Quant-Services/Quant-Desktop/packages/trading/src/domain/gateway-registry.ts)
- 覆盖全部 13 款网关：
  1. `demo` (内置高保真撮合模拟)
  2. `ctp` (SimNow 7x24 第一套/第二套环境预设)
  3. `xtp` (中泰证券 XTP 极速测试环境预设)
  4. `tts` (VeighNa 官方 7x24 期货仿真预设)
  5. `mini` (CTP Mini 期货)
  6. `sopt` (CTP 证券与 ETF 期权)
  7. `femas` (飞马低延迟期货)
  8. `esunny` (易盛期货/黄金TD)
  9. `tora` (华鑫奇点证券/期权)
  10. `ib` (盈透 TWS Paper 7497 / Live 7496 预设)
  11. `rqdata` (米筐金融数据跨市场历史K线)
  12. `xt` (迅投 QMT / MiniQmt 极速行情与两融)
  13. `rpc` (vn.py 跨进程集群通信)

### 3.3 UI 交易界面交易所自适应与规则卡片
- **报单面板 [`apps/web/app/trade/page.tsx`](file:///home/sean/git/Quant-Services/Quant-Desktop/apps/web/app/trade/page.tsx)**:
  - 切换至 SHFE/INE 时，平仓按钮自动转换为【开仓】、【平今】、【平昨】三态选择，并提供上期所规则提醒；
  - 切换至 A股/ETF (SSE/SZSE/BSE) 时，自动禁用平仓选项并提示现货 T+1 买卖规则；
  - 实时根据所选标的乘数与最小跳动点计算预估合约价值与保证金。
- **连接与交易所配置中心 [`apps/web/app/connections/page.tsx`](file:///home/sean/git/Quant-Services/Quant-Desktop/apps/web/app/connections/page.tsx)**:
  - 新增【交易所配置矩阵】标签页，可视化交互查看 16 家交易所全部参数、交易时段表及合约细则；
  - 新建连接弹窗集成【⚡ 快速加载测试预设环境】一键填充 SimNow、TTS、XTP、IBKR 等标准测试地址。
- **行情分析面板 [`apps/web/app/market/page.tsx`](file:///home/sean/git/Quant-Services/Quant-Desktop/apps/web/app/market/page.tsx)**:
  - 支持按【国内期货】、【国内证券】、【海外与全球】分类过滤自选池；
  - 动态显示交易所归属标签与币种符号 ($ / HK$ / ¥)。

---

## 4. 测试与质量验证指标 (100% 通过)

| 测试类型 | 测试用例数 | 结果 | 耗时 |
| :--- | :--- | :--- | :--- |
| **Vitest 单元与集成测试** | 19 个文件 / 88 个测试用例 | ✅ 100% Passed | 6.5s |
| **Playwright E2E 浏览器全流程** | 10 个测试套件 / 13 个用例 | ✅ 100% Passed | 41.2s |
| **Playwright 视觉回归测试** | 3 个视觉套件 / 31 张快照 | ✅ 100% Passed | 1.1m |
| **TypeScript 全包类型检查** | 7 个子包 (`pnpm typecheck`) | ✅ 0 Errors | 4.6s |
| **Next.js 生产环境构建打包** | 39 个 App Router 路由 | ✅ 100% Clean | 28.2s |

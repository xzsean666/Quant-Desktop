# Quant-Desktop 内置高仿真模拟引擎 (Demo / Paper) 指南

**内置模拟引擎 (`demo`)** 是 Quant-Desktop 专为量化初学者、策略语法调试及无网络环境研发的高精度本地撮合交易网关。

---

## 1. 核心特性与优势

```mermaid
flowchart LR
    Strategy[量化策略 Engine] -->|买卖报单| DemoEngine[内置高精度模拟撮合引擎]
    MarketFixture[全市场多周期 Tick 回放源] -->|实时盘口| DemoEngine
    DemoEngine -->|撮合成交 / 持仓更新| TradingStore[本地交易账本]
    TradingStore -->|实时权益 / PnL| UI[桌面端监控面板]
```

- 🚀 **零门槛即开即用**：无需申请任何券商或交易所账号，断网亦可离线运行。
- 💰 **虚拟初始资金**：开箱默认分配 1,000,000 元（可自定义资金规模）。
- 🌐 **全市场仿真覆盖**：内置涵盖中金所股指国债、上期所黑色有色贵金属、大商所农产品、郑商所化工、广期所新能源及沪深 A 股/ETF 标的。
- ⚙️ **高精度撮合逻辑**：支持限价单撮合、市价单滑点模拟、撤单响应及账户日内动态未平仓盈亏计算。

---

## 2. 在 Quant-Desktop 中的配置方法

打开 Quant-Desktop **【Connections】** 页面，选择 **内置模拟 (Demo / Paper)**，点击使用默认预设即可：

```json
{
  "id": "demo_master",
  "gatewayId": "demo",
  "name": "标准 100 万默认模拟环境",
  "config": {
    "account_name": "Demo Master Trader",
    "initial_capital": 1000000
  }
}
```

---

## 3. 适用场景

1. **策略语法校验**：验证新编写策略的买入、卖出、平仓逻辑是否按预期执行。
2. **UI 监控与报表测试**：测试持仓列表、成交记录、权益曲线在多笔交易发生时的渲染。
3. **断网演示与教学**：在无网络或飞行模式下进行量化系统演示。

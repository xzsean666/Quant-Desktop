# 芝加哥商业交易所 (CME) 接入指南

**芝加哥商业交易所 (Chicago Mercantile Exchange, 简称 CME)** 是 CME 集团旗下的旗舰级金融衍生品交易所，上市全球最具流动性的股指期货（标普500、纳斯达克100）、加密货币期货（比特币、以太坊）以及外汇期货合约。

---

## 1. 交易所基本信息

| 属性 | 规格说明 |
| :--- | :--- |
| **交易所代码** | `CME` |
| **官方网站** | [https://www.cmegroup.com/](https://www.cmegroup.com/) |
| **产品规格数据库** | [https://www.cmegroup.com/markets/products.html](https://www.cmegroup.com/markets/products.html) |
| **核心期货品种** | E-mini 标普500 (`ES`)、E-mini 纳指100 (`NQ`)、微型标普 (`MES`)、微型纳指 (`MNQ`)、比特币期货 (`BTC`)、微型比特币 (`MBT`)、以太坊期货 (`ETH`)、欧元兑美元期货 (`6E`)、日元兑美元期货 (`6J`) |
| **结算币种** | 美元 (USD) |
| **交易制度** | T+0 双向交易、24 小时连续交易 |
| **交易时区** | `America/Chicago` (CST/CDT) / `America/New_York` (EST/EDT) |
| **平仓规则** | 通用平仓 (`GENERIC_CLOSE`) |

---

## 2. 核心交易规则与机制

### 2.1 全球 24 小时连续交易时段 (CME Globex)

```mermaid
gantt
    title CME Globex 交易周 (美东时间 EST)
    dateFormat YYYY-MM-DD HH:mm
    axisFormat %a %H:%M

    section 交易周期
    周日晚开盘 : 2026-08-09 18:00, 2026-08-10 17:00
    每日维护休市 (60分钟) : 2026-08-10 17:00, 2026-08-10 18:00
    周一至周五连续交易 : 2026-08-10 18:00, 2026-08-14 17:00
    周末休市 : 2026-08-14 17:00, 2026-08-16 18:00
```

- **连续交易**：美东时间周日下午 18:00 至周五下午 17:00 几乎全天候运行。
- **每日清算维护窗口**：每个交易日美东时间 `17:00 - 18:00`（休市 60 分钟）。

### 2.2 动态价格限制与熔断机制 (Price Limits)
- 股指期货在隔夜交易时段设有 **±5% / ±7%** 的价格波动限制。
- 美股常规交易时段与美股现货熔断联动（**7%、13%、20%** 三级动态熔断）。

---

## 3. 支持的接入网关驱动

根据 [VeighNa / vn.py 官方规范](https://github.com/vnpy/vnpy)，Quant-Desktop 推荐使用 **Interactive Brokers (IBKR)** 网关直连 CME：

| 网关驱动 | 接口包 | 适用场景 | 说明 |
| :--- | :--- | :--- | :--- |
| **Interactive Brokers (IBKR)** | `vnpy_ib` | 全球股指 / 加密货币 / 外汇期货 | [vnpy_ib](https://github.com/vnpy/vnpy_ib) |
| **直达期货** | `vnpy_da` | 外盘期货 | [vnpy_da](https://github.com/vnpy/vnpy_da) |
| **易盛 9.0 外盘 (TAP)** | `vnpy_tap` | 外盘期货 | [vnpy_tap](https://github.com/vnpy/vnpy_tap) |

---

## 4. 接入配置步骤 (IB 网关)

在 Quant-Desktop 的 **【Connections】** 页面配置：

```json
{
  "id": "ib_cme_live",
  "gatewayId": "ib",
  "name": "IBKR CME 主连接",
  "config": {
    "host": "127.0.0.1",
    "port": 7496,
    "client_id": 1,
    "account": "YOUR_IB_ACCOUNT"
  }
}
```

---

## 5. 典型合约代码与参数对照表

| Quant-Desktop 标准代码 | IB Symbol | 合约名称 | 最小跳价 (Tick Size) | 合约乘数 | 币种 |
| :--- | :--- | :--- | :--- | :--- | :---: |
| `NQ2406.CME` | `NQ` | E-mini 纳指100期指 2406 | 0.25 点 ($5.00) | $20 | USD |
| `ES2406.CME` | `ES` | E-mini 标普500期指 2406 | 0.25 点 ($12.50) | $50 | USD |
| `MNQ2406.CME` | `MNQ` | 微型 E-mini 纳指100 2406 | 0.25 点 ($0.50) | $2 | USD |
| `MES2406.CME` | `MES` | 微型 E-mini 标普500 2406 | 0.25 点 ($1.25) | $5 | USD |
| `BTC2406.CME` | `BTC` | CME 比特币期货 2406 | 5.00 点 ($25.00) | 5 BTC | USD |

---

## 6. 常见问题排错 (FAQ)

### Q1: 订阅 CME 行情为什么没有最新 Tick？
- **解答**：IBKR 默认提供延迟 15 分钟行情，需在 IBKR 用户管理后台订阅 **CME Real-Time Market Data** 实时数据包。

---

## 7. 相关资源与官方链接

- **CME 集团官网**：[https://www.cmegroup.com/](https://www.cmegroup.com/)
- **Interactive Brokers 官网**：[https://www.interactivebrokers.com/](https://www.interactivebrokers.com/)
- **vn.py 官方 IB 驱动**：[https://github.com/vnpy/vnpy_ib](https://github.com/vnpy/vnpy_ib)
- **vn.py 官方接口说明**：[https://www.vnpy.com/docs/cn/community/info/gateway.html#ib](https://www.vnpy.com/docs/cn/community/info/gateway.html#ib)

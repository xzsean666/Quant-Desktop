# 欧洲期货交易所 (EUREX) 接入指南

**欧洲期货交易所 (Eurex Exchange, 简称 EUREX)** 位于德国法兰克福，是欧洲最大、全球领先的金融衍生品交易所，其上市的 **Euro Stoxx 50 股指期货** 以及 **德国国债期货 (Bund)** 为欧洲市场的宏观基准。

---

## 1. 交易所基本信息

| 属性 | 规格说明 |
| :--- | :--- |
| **交易所代码** | `EUREX` |
| **官方网站** | [https://www.eurex.com/](https://www.eurex.com/) |
| **核心期货品种** | Euro Stoxx 50 股指期货 (`FESX`)、德国10年期国债期货 (`FGBL` Bund)、德国5年期国债期货 (`FGBM` Bobl)、德国2年期国债期货 (`FGBS` Schatz)、德国 DAX 指数期货 (`FDAX`) |
| **结算币种** | 欧元 (EUR)、瑞士法郎 (CHF) |
| **交易制度** | T+0 双向交易 |
| **交易时区** | `Europe/Berlin` (CET UTC+1 / CEST UTC+2) |
| **平仓规则** | 通用平仓 (`GENERIC_CLOSE`) |

---

## 2. 核心交易规则与机制

### 2.1 欧洲基准指数与利率衍生品
- **Euro Stoxx 50 (`FESX`)**：每手乘数 10 欧元，最小跳价 1.0 点（每手对应 10 欧元），流动性极高。
- **德国国债期货 (`FGBL`)**：面值 100,000 欧元，最小跳价 0.01 点（对应 10 欧元），是全球欧洲固收套利核心标的。

### 2.2 交易时段
- 欧洲连续竞价交易时间通常为中欧时间 `08:00 - 22:00`（对应北京时间 14:00/15:00 至次日 04:00/05:00）。

---

## 3. 支持的接入网关驱动

根据 [VeighNa / vn.py 官方规范](https://github.com/vnpy/vnpy)，Quant-Desktop 支持以下网关直连 EUREX：

| 网关驱动 | 接口包 | 适用场景 | 说明 |
| :--- | :--- | :--- | :--- |
| **Interactive Brokers (IBKR)** | `vnpy_ib` | 欧洲股指 / 欧债期货 | [vnpy_ib](https://github.com/vnpy/vnpy_ib) |
| **直达期货** | `vnpy_da` | 外盘期货 | [vnpy_da](https://github.com/vnpy/vnpy_da) |
| **易盛 9.0 外盘 (TAP)** | `vnpy_tap` | 外盘期货 | [vnpy_tap](https://github.com/vnpy/vnpy_tap) |

---

## 4. 接入配置步骤 (IB 网关)

在 Quant-Desktop 的 **【Connections】** 页面配置：

```json
{
  "id": "ib_eurex_live",
  "gatewayId": "ib",
  "name": "IBKR EUREX 欧洲衍生品连接",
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
| `FESX2406.EUREX` | `ESTX50` | Euro Stoxx 50 股指期货 | 1.0 点 (€10.00) | €10 | EUR |
| `FGBL2409.EUREX` | `GBL` | 德国10年期国债期货 (Bund) | 0.01 点 (€10.00) | €100,000 | EUR |
| `FDAX2406.EUREX` | `DAX` | 德国 DAX40 指数期货 | 0.5 点 (€12.50) | €25 | EUR |

---

## 6. 常见问题排错 (FAQ)

### Q1: 欧元结算币种汇率波动如何管理？
- **解答**：IBKR 账户支持统一多币种维持保证金折算，策略持仓期间无需频繁手动兑换欧元，平仓后可择机在 IBKR 终端中按现汇汇率兑换回基准货币。

---

## 7. 相关资源与官方链接

- **EUREX 官方网站**：[https://www.eurex.com/](https://www.eurex.com/)
- **Interactive Brokers 官网**：[https://www.interactivebrokers.com/](https://www.interactivebrokers.com/)
- **vn.py 官方 IB 驱动**：[https://github.com/vnpy/vnpy_ib](https://github.com/vnpy/vnpy_ib)

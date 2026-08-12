# 纽约商品交易所 (COMEX) 接入指南

**纽约商品交易所 (Commodity Exchange, 简称 COMEX)** 是 CME 集团旗下的全球贵金属与基础金属核心交易所，其上市的 **黄金期货 (GC)**、**白银期货 (SI)** 与 **高级铜期货 (HG)** 为全球金融机构与对冲基金的核心交易标的。

---

## 1. 交易所基本信息

| 属性 | 规格说明 |
| :--- | :--- |
| **交易所代码** | `COMEX` |
| **官方网站** | [https://www.cmegroup.com/markets/products.html#parent=comex](https://www.cmegroup.com/markets/products.html#parent=comex) |
| **核心期货品种** | 黄金期货 (`GC`)、微型黄金 (`MGC`)、白银期货 (`SI`)、微型白银 (`SIL`)、高级铜期货 (`HG`) |
| **结算币种** | 美元 (USD) |
| **交易制度** | T+0 双向交易、24 小时连续交易 (CME Globex) |
| **平仓规则** | 通用平仓 (`GENERIC_CLOSE`) |

---

## 2. 核心交易规则与机制

### 2.1 黄金与白银全球定价基准
- **COMEX 黄金 (`GC`)**：每手 100 金衡盎司，跳价 0.10 美元（对应每手 10 美元）。与国内上期所黄金 (`AU`) 存在显著的**内外盘跨市黄金套利 (Gold Arbitrage)** 机会。
- **微型黄金 (`MGC`)**：每手 10 金衡盎司（标准合约的 1/10），跳价 0.10 美元（对应每手 1 美元），资金门槛低。

### 2.2 交易时段
- CME Globex 全球连续交易（美东时间周日 18:00 - 周五 17:00，每日 17:00 - 18:00 维护休市 60 分钟）。

---

## 3. 支持的接入网关驱动

根据 [VeighNa / vn.py 官方规范](https://github.com/vnpy/vnpy)，Quant-Desktop 支持以下网关直连 COMEX：

| 网关驱动 | 接口包 | 适用场景 | 说明 |
| :--- | :--- | :--- | :--- |
| **Interactive Brokers (IBKR)** | `vnpy_ib` | 贵金属 / 铜 / 全球期货 | [vnpy_ib](https://github.com/vnpy/vnpy_ib) |
| **直达期货** | `vnpy_da` | 外盘期货 | [vnpy_da](https://github.com/vnpy/vnpy_da) |
| **易盛 9.0 外盘 (TAP)** | `vnpy_tap` | 外盘期货 | [vnpy_tap](https://github.com/vnpy/vnpy_tap) |

---

## 4. 接入配置步骤 (IB 网关)

在 Quant-Desktop 的 **【Connections】** 页面配置：

```json
{
  "id": "ib_comex_live",
  "gatewayId": "ib",
  "name": "IBKR COMEX 贵金属连接",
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
| `GC2408.COMEX` | `GC` | COMEX 黄金期货 2408 | 0.10 美元 ($10.00) | 100 金衡盎司 | USD |
| `MGC2408.COMEX`| `MGC` | 微型黄金期货 2408 | 0.10 美元 ($1.00) | 10 金衡盎司 | USD |
| `SI2409.COMEX` | `SI` | COMEX 白银期货 2409 | 0.005 美元 ($25.00) | 5,000 金衡盎司 | USD |
| `HG2409.COMEX` | `HG` | 高级铜期货 2409 | 0.0005 美元 ($12.50) | 25,000 磅 | USD |

---

## 6. 常见问题排错 (FAQ)

### Q1: COMEX 黄金与伦敦现货黄金 (XAUUSD) 有何区别？
- **解答**：COMEX 黄金属于交易所场内标准化期货合约，有固定到期月份并受 CFTC 监管；伦敦金属于 OTC 场外现货衍生品。Quant-Desktop 策略支持两者之间的价差跟踪与统计套利。

---

## 7. 相关资源与官方链接

- **COMEX 官方主页**：[https://www.cmegroup.com/](https://www.cmegroup.com/)
- **Interactive Brokers 官网**：[https://www.interactivebrokers.com/](https://www.interactivebrokers.com/)
- **vn.py 官方 IB 驱动**：[https://github.com/vnpy/vnpy_ib](https://github.com/vnpy/vnpy_ib)

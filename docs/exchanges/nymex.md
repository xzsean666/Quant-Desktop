# 纽约商业交易所 (NYMEX) 接入指南

**纽约商业交易所 (New York Mercantile Exchange, 简称 NYMEX)** 是 CME 集团旗下的全球顶级能源期货交易所，其上市的 **WTI 原油 (CL)** 与 **亨利港天然气 (NG)** 是全球能源市场的两大绝对定价基准。

---

## 1. 交易所基本信息

| 属性 | 规格说明 |
| :--- | :--- |
| **交易所代码** | `NYMEX` |
| **官方网站** | [https://www.cmegroup.com/markets/products.html#parent=nymex](https://www.cmegroup.com/markets/products.html#parent=nymex) |
| **核心期货品种** | WTI 轻质原油 (`CL`)、微型原油 (`MCL`)、天然气 (`NG`)、精炼汽油 (`RB`)、取暖油 (`HO`) |
| **结算币种** | 美元 (USD) |
| **交易制度** | T+0 双向交易、24 小时连续交易 (CME Globex) |
| **平仓规则** | 通用平仓 (`GENERIC_CLOSE`) |

---

## 2. 核心交易规则与机制

### 2.1 全球能源基准特性
- **WTI 原油 (`CL`)**：合约规模 1,000 桶，最小跳价 0.01 美元（1 点变动对应 10 美元），为全球原油宏观对冲与跨市套利核心品种。
- **微型原油 (`MCL`)**：合约规模 100 桶（标准合约的 1/10），保证金门槛极低，适合中小量化团队精细化网格管理。

### 2.2 交易时段
- CME Globex 全球连续交易（美东时间周日 18:00 - 周五 17:00，每日 17:00 - 18:00 维护休市 60 分钟）。

---

## 3. 支持的接入网关驱动

根据 [VeighNa / vn.py 官方规范](https://github.com/vnpy/vnpy)，Quant-Desktop 支持以下网关直连 NYMEX：

| 网关驱动 | 接口包 | 适用场景 | 说明 |
| :--- | :--- | :--- | :--- |
| **Interactive Brokers (IBKR)** | `vnpy_ib` | 原油 / 天然气 / 全球能源期货 | [vnpy_ib](https://github.com/vnpy/vnpy_ib) |
| **直达期货** | `vnpy_da` | 外盘期货 | [vnpy_da](https://github.com/vnpy/vnpy_da) |
| **易盛 9.0 外盘 (TAP)** | `vnpy_tap` | 外盘期货 | [vnpy_tap](https://github.com/vnpy/vnpy_tap) |

---

## 4. 接入配置步骤 (IB 网关)

在 Quant-Desktop 的 **【Connections】** 页面配置：

```json
{
  "id": "ib_nymex_live",
  "gatewayId": "ib",
  "name": "IBKR NYMEX 能源连接",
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
| `CL2408.NYMEX` | `CL` | WTI 轻质原油期货 2408 | 0.01 美元 ($10.00) | 1,000 桶 | USD |
| `MCL2408.NYMEX`| `MCL` | 微型 WTI 原油期货 2408 | 0.01 美元 ($1.00) | 100 桶 | USD |
| `NG2408.NYMEX` | `NG` | 亨利港天然气期货 2408 | 0.001 美元 ($10.00) | 10,000 MMBtu | USD |
| `RB2408.NYMEX` | `RB` | RBOB 汽油期货 2408 | 0.0001 美元 ($4.20) | 42,000 加仑 | USD |

---

## 6. 常见问题排错 (FAQ)

### Q1: 原油期货换月移仓时注意什么？
- **解答**：NYMEX 原油期货交割月份转换活跃，通常在到期前 3-5 个交易日主力资金会集中切换至次月合约。Quant-Desktop 策略支持主力合约自动轮换与持仓迁移算法。

---

## 7. 相关资源与官方链接

- **NYMEX 官方专区**：[https://www.cmegroup.com/](https://www.cmegroup.com/)
- **Interactive Brokers 官网**：[https://www.interactivebrokers.com/](https://www.interactivebrokers.com/)
- **vn.py 官方 IB 驱动**：[https://github.com/vnpy/vnpy_ib](https://github.com/vnpy/vnpy_ib)

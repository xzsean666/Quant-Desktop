# 洲际交易所 (ICE) 接入指南

**洲际交易所 (Intercontinental Exchange, 简称 ICE)** 是全球领先的大宗商品、能源衍生品与金融数据服务集团，旗下上市的 **布伦特原油 (Brent Crude)** 是全球海运石油贸易的最核心基准，**美元指数 (USDX)** 是全球外汇市场的风向标。

---

## 1. 交易所基本信息

| 属性 | 规格说明 |
| :--- | :--- |
| **交易所代码** | `ICE` |
| **官方网站** | [https://www.theice.com/](https://www.theice.com/) |
| **核心期货品种** | Brent 布伦特原油期货 (`B`)、美元指数期货 (`DX`)、荷兰 TTF 天然气期货 (`TTF`)、11号原糖 (`SB`)、2号棉花 (`CT`)、可可 (`CC`) |
| **结算币种** | 美元 (USD)、欧元 (EUR)、英镑 (GBP) |
| **交易制度** | T+0 双向交易、全球连续交易 |
| **平仓规则** | 通用平仓 (`GENERIC_CLOSE`) |

---

## 2. 核心交易规则与机制

### 2.1 全球能源与宏观核心标的
- **布伦特原油 (`B`)**：合约规模 1,000 桶，跳价 0.01 美元（每手 10 美元）。与 NYMEX WTI 原油长期保持 3~8 美元的合理价差，为全球对冲基金经典套利策略标的。
- **美元指数期货 (`DX`)**：合约乘数 1,000 美元，跳价 0.005 点（每手 5 美元），反映美元对全球主要一篮子货币强弱。

### 2.2 交易时段
- 美东时间周日至周五几乎 24 小时连续运行（通常为 `20:00 - 18:00`）。

---

## 3. 支持的接入网关驱动

根据 [VeighNa / vn.py 官方规范](https://github.com/vnpy/vnpy)，Quant-Desktop 支持以下网关直连 ICE：

| 网关驱动 | 接口包 | 适用场景 | 说明 |
| :--- | :--- | :--- | :--- |
| **Interactive Brokers (IBKR)** | `vnpy_ib` | 布伦特原油 / 美元指数 / 软商品 | [vnpy_ib](https://github.com/vnpy/vnpy_ib) |
| **直达期货** | `vnpy_da` | 外盘期货 | [vnpy_da](https://github.com/vnpy/vnpy_da) |
| **易盛 9.0 外盘 (TAP)** | `vnpy_tap` | 外盘期货 | [vnpy_tap](https://github.com/vnpy/vnpy_tap) |

---

## 4. 接入配置步骤 (IB 网关)

在 Quant-Desktop 的 **【Connections】** 页面配置：

```json
{
  "id": "ib_ice_live",
  "gatewayId": "ib",
  "name": "IBKR ICE 洲际大宗连接",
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
| `B2408.ICE` | `B` | Brent 布伦特原油期货 2408 | 0.01 美元 ($10.00) | 1,000 桶 | USD |
| `DX2409.ICE` | `DX` | 美元指数期货 2409 | 0.005 点 ($5.00) | $1,000 | USD |
| `TTF2408.ICE`| `TTF` | 荷兰 TTF 天然气期货 | 0.005 欧元 | 1 MWh | EUR |
| `SB2410.ICE` | `SB` | 11号原糖期货 2410 | 0.01 美分 ($11.20) | 112,000 磅 | USD |

---

## 6. 常见问题排错 (FAQ)

### Q1: 订阅 ICE 实时数据提示需额外授权？
- **解答**：ICE 大宗商品及原油实时行情需要单独的交易所数据订阅授权，请在 IBKR 账户管理后台开通 *ICE Futures US / Europe* 实时行情权限。

---

## 7. 相关资源与官方链接

- **ICE 官网**：[https://www.theice.com/](https://www.theice.com/)
- **Interactive Brokers 官网**：[https://www.interactivebrokers.com/](https://www.interactivebrokers.com/)
- **vn.py 官方 IB 驱动**：[https://github.com/vnpy/vnpy_ib](https://github.com/vnpy/vnpy_ib)

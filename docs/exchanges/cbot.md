# 芝加哥期货交易所 (CBOT) 接入指南

**芝加哥期货交易所 (Chicago Board of Trade, 简称 CBOT)** 是 CME 集团旗下的农产品及利率衍生品核心交易所，拥有全球最核心的美国国债期货系列（2年、5年、10年、30年美债）以及全球农产品基准期货（大豆、玉米、小麦）。

---

## 1. 交易所基本信息

| 属性 | 规格说明 |
| :--- | :--- |
| **交易所代码** | `CBOT` |
| **官方网站** | [https://www.cmegroup.com/markets/products.html#parent=cbot](https://www.cmegroup.com/markets/products.html#parent=cbot) |
| **核心国债期货** | 10年期美国国债 (`ZN`)、30年期美国国债 (`ZB`)、5年期美债 (`ZF`)、2年期美债 (`ZT`)、超长期美债 (`UB`) |
| **核心农产品期货** | 美大豆 (`ZS`)、玉米 (`ZC`)、小麦 (`ZW`)、豆粕 (`ZM`)、豆油 (`ZL`) |
| **结算币种** | 美元 (USD) |
| **交易制度** | T+0 双向交易、24 小时连续交易 (CME Globex) |
| **平仓规则** | 通用平仓 (`GENERIC_CLOSE`) |

---

## 2. 核心交易规则与机制

### 2.1 美国国债期货分数跳价机制 (Fractional Ticks)
- **跳价单位**：美国国债期货在国际市场上传统采用分数报价（如 10年期美债 `ZN` 最小跳价为 **1/64 点**，即 15.625 美元/手）。
- **Quant-Desktop 标准化处理**：系统在内部统一采用标准浮点数（0.015625）进行计算与撮合，并在界面上提供清晰的十进制点位显示。

### 2.2 交易时段
- CME Globex 全球连续交易（美东时间周日 18:00 - 周五 17:00，每日 17:00 - 18:00 维护休市 60 分钟）。

---

## 3. 支持的接入网关驱动

根据 [VeighNa / vn.py 官方规范](https://github.com/vnpy/vnpy)，Quant-Desktop 支持以下网关接入 CBOT：

| 网关驱动 | 接口包 | 适用场景 | 说明 |
| :--- | :--- | :--- | :--- |
| **Interactive Brokers (IBKR)** | `vnpy_ib` | 美债期货 / 全球农产品期货 | [vnpy_ib](https://github.com/vnpy/vnpy_ib) |
| **直达期货** | `vnpy_da` | 外盘期货 | [vnpy_da](https://github.com/vnpy/vnpy_da) |
| **易盛 9.0 外盘 (TAP)** | `vnpy_tap` | 外盘期货 | [vnpy_tap](https://github.com/vnpy/vnpy_tap) |

---

## 4. 接入配置步骤 (IB 网关)

在 Quant-Desktop 的 **【Connections】** 页面配置：

```json
{
  "id": "ib_cbot_live",
  "gatewayId": "ib",
  "name": "IBKR CBOT 主连接",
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
| `ZN2409.CBOT` | `ZN` | 10年期美国国债期货 2409 | 1/64 点 ($15.625) | $1,000 | USD |
| `ZB2409.CBOT` | `ZB` | 30年期美国国债期货 2409 | 1/32 点 ($31.250) | $1,000 | USD |
| `ZS2409.CBOT` | `ZS` | 美黄豆期货 (Soybeans) | 0.25 美分 ($12.50) | 5,000 蒲式耳 | USD |
| `ZC2409.CBOT` | `ZC` | 美玉米期货 (Corn) | 0.25 美分 ($12.50) | 5,000 蒲式耳 | USD |

---

## 6. 常见问题排错 (FAQ)

### Q1: 国债期货价格跳动单位为什么很小？
- **解答**：美债期货价格是以点位表示的面值百分比，每手面值为 100,000 或 200,000 美元，因此每个最小跳价（Tick）对应 15.625 美元或 31.25 美元。

---

## 7. 相关资源与官方链接

- **CBOT 官方主页**：[https://www.cmegroup.com/](https://www.cmegroup.com/)
- **Interactive Brokers 官网**：[https://www.interactivebrokers.com/](https://www.interactivebrokers.com/)
- **vn.py 官方 IB 驱动**：[https://github.com/vnpy/vnpy_ib](https://github.com/vnpy/vnpy_ib)

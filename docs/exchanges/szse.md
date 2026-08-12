# 深圳证券交易所 (SZSE) 接入指南

**深圳证券交易所 (Shenzhen Stock Exchange, 简称 SZSE)** 是中国内地重要的证券交易所之一，包含深市主板股票、创业板股票（成长型创新创业企业）、深市 ETF 基金以及场内 ETF 期权。

---

## 1. 交易所基本信息

| 属性 | 规格说明 |
| :--- | :--- |
| **交易所代码** | `SZSE` |
| **官方网站** | [http://www.szse.cn/](http://www.szse.cn/) |
| **交易规则专区** | [http://www.szse.cn/lawrules/rule/trade/](http://www.szse.cn/lawrules/rule/trade/) |
| **核心股票板块** | 深市主板 (`000`/`001`/`002`)、创业板 (`300`/`301`) |
| **核心基金与期权** | 深市 ETF (`159` 系列，如 159915 创业板ETF、159919 嘉实300ETF)、创业板ETF期权、深市300ETF期权 |
| **结算币种** | 人民币 (CNY) |
| **交易制度** | A股现货 **T+1** / ETF 与期权 **T+0** |
| **平仓规则** | 现货直接买卖 (`NOT_APPLICABLE`) |

---

## 2. 核心交易规则与机制

### 2.1 交易时段与收盘集合竞价禁撤单

```mermaid
gantt
    title 深交所 (SZSE) 交易时钟
    dateFormat HH:mm
    axisFormat %H:%M

    section 交易流程
    开盘集合竞价 (09:15-09:20可撤, 09:20-09:25禁撤单⚠️) : 09:15, 09:25
    早盘连续竞价 : 09:30, 11:30
    午间休市 : 11:30, 13:00
    午盘连续竞价 : 13:00, 14:57
    收盘集合竞价 (14:57-15:00 禁撤单⚠️) : 14:57, 15:00
```

- **⚠️ 收盘集合竞价禁撤单**：深交所在 `14:57 - 15:00` 实行收盘集合竞价，期间**不得撤单**，所有委托只能报入或等待收盘撮合。
- **创业板 2% 价格笼子**：创业板股票在连续竞价期间，买入报价不能高于买入基准价的 102%，卖出报价不能低于卖出基准价的 98%。

---

## 3. 支持的接入网关驱动

根据 [VeighNa / vn.py 官方规范](https://github.com/vnpy/vnpy)，Quant-Desktop 支持以下主流接口接入 SZSE：

| 网关驱动 | 接口包 | 适用场景 | 官方/开源地址 |
| :--- | :--- | :--- | :--- |
| **中泰证券 XTP** | `vnpy_xtp` | A股极速交易 / 两融 / 期权 | [中泰 XTP](https://github.com/vnpy/vnpy_xtp) |
| **华鑫证券奇点 TORA** | `vnpy_tora` | 私募极速量化柜台 | [华鑫 TORA](https://github.com/vnpy/vnpy_tora) |
| **迅投 QMT / XtQuant** | `vnpy_xt` | MiniQmt 本地直连 | [迅投 XtQuant](https://dict.thinktrader.net/) |
| **东方证券 OST** | `vnpy_ost` | 东方证券极速柜台 | [东方证券 OST](https://github.com/vnpy/vnpy_ost) |
| **CTP 期权 (SOPT)** | `vnpy_sopt` | 创业板ETF期权 / 300ETF期权 | [CTP 证券期权](https://github.com/vnpy/vnpy_sopt) |

---

## 4. 接入配置步骤 (以 XTP 为例)

在 Quant-Desktop 的 **【Connections】** 页面配置：

```json
{
  "id": "xtp_szse_live",
  "gatewayId": "xtp",
  "name": "中泰 XTP 深交所连接",
  "config": {
    "user_id": "YOUR_XTP_USER_ID",
    "password": "YOUR_PASSWORD",
    "software_key": "YOUR_SOFTWARE_KEY",
    "client_id": 1,
    "ip": "120.27.164.138",
    "port": 6001,
    "heartbeat_interval": 15
  }
}
```

---

## 5. 典型合约与标的代码格式

| 标准代码 | 标的名称 | 板块类型 | 申报最小单位 | 涨跌幅限制 |
| :--- | :--- | :--- | :--- | :--- |
| `000001.SZSE` | 平安银行 | 深市主板 | 100 股 | ±10% |
| `002594.SZSE` | 比亚迪 | 深市主板 | 100 股 | ±10% |
| `300750.SZSE` | 宁德时代 | 创业板 | 100 股 | ±20% (价格笼子 2%) |
| `300059.SZSE` | 东方财富 | 创业板 | 100 股 | ±20% (价格笼子 2%) |
| `159915.SZSE` | 易方达创业板ETF | ETF基金 | 100 份 (T+0) | ±20% |
| `159919.SZSE` | 嘉实沪深300ETF | ETF基金 | 100 份 (T+0) | ±10% |

---

## 6. 常见问题排错 (FAQ)

### Q1: 尾盘 14:58 发送撤单报错？
- **解答**：深交所 14:57 - 15:00 为收盘集合竞价时段，交易所撮合主机拒绝撤单。自动化策略应在 14:56 前完成未成交订单的撤单处理。

---

## 7. 相关资源与官方链接

- **深交所官网**：[http://www.szse.cn/](http://www.szse.cn/)
- **中泰 XTP 官网**：[https://xtp.zts.com.cn](https://xtp.zts.com.cn)
- **vn.py 官方 XTP 驱动**：[https://github.com/vnpy/vnpy_xtp](https://github.com/vnpy/vnpy_xtp)
- **vn.py 官方 TORA 驱动**：[https://github.com/vnpy/vnpy_tora](https://github.com/vnpy/vnpy_tora)

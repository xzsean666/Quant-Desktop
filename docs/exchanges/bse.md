# 北京证券交易所 (BSE) 接入指南

**北京证券交易所 (Beijing Stock Exchange, 简称 BSE)** 是经国务院批准设立的创新型中小企业主阵地，涵盖 82、83、87、88、43 开头的创新型科技与制造中小企业股票。

---

## 1. 交易所基本信息

| 属性 | 规格说明 |
| :--- | :--- |
| **交易所代码** | `BSE` |
| **官方网站** | [http://www.bse.cn/](http://www.bse.cn/) |
| **业务规则专区** | [http://www.bse.cn/rule/business_rules.html](http://www.bse.cn/rule/business_rules.html) |
| **核心股票代码段** | `82` / `83` / `87` / `88` / `43` 开头股票 |
| **结算币种** | 人民币 (CNY) |
| **交易制度** | 股票现货 **T+1** |
| **涨跌幅限制** | **常规股票 ±30%**（上市首日不设涨跌幅限制） |
| **申报单位** | 单笔买卖申报数量不小于 **100 股**，超额部分可按 **1 股** 逐股递增 |
| **平仓规则** | 现货直接买卖 (`NOT_APPLICABLE`) |

---

## 2. 核心交易规则与机制

### 2.1 宽涨跌幅限制与申报规则
- **±30% 价格波动区间**：北交所股票日内涨跌幅限制为 ±30%，具备较高的波动弹性与动量特征。
- **逐股递增申报**：买入和卖出只要单笔委托 $\ge 100$ 股，超额部分可以为任意整数股（如 101 股、155 股）。

### 2.2 交易时钟
- 开盘集合竞价：`09:15 - 09:25`（09:20 - 09:25 期间不得撤单）
- 连续竞价：`09:30 - 11:30`、`13:00 - 14:57`
- 收盘集合竞价：`14:57 - 15:00`（期间不得撤单）

---

## 3. 支持的接入网关驱动

根据 [VeighNa / vn.py 官方规范](https://github.com/vnpy/vnpy)，Quant-Desktop 支持以下网关接入 BSE：

| 网关驱动 | 接口包 | 适用场景 | 官方/开源地址 |
| :--- | :--- | :--- | :--- |
| **中泰证券 XTP** | `vnpy_xtp` | A股及北交所极速交易 | [中泰 XTP](https://github.com/vnpy/vnpy_xtp) |
| **华鑫证券奇点 TORA** | `vnpy_tora` | 私募极速量化柜台 | [华鑫 TORA](https://github.com/vnpy/vnpy_tora) |
| **迅投 QMT / XtQuant** | `vnpy_xt` | MiniQmt 本地直连 | [迅投 XtQuant](https://dict.thinktrader.net/) |

---

## 4. 接入配置步骤 (以 XTP 为例)

在 Quant-Desktop 的 **【Connections】** 页面配置：

```json
{
  "id": "xtp_bse_live",
  "gatewayId": "xtp",
  "name": "中泰 XTP 北交所连接",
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

## 5. 典型标的代码格式

| 标准代码 | 标的名称 | 板块类型 | 申报最小单位 | 涨跌幅限制 |
| :--- | :--- | :--- | :--- | :--- |
| `835185.BSE` | 贝特瑞 | 北交所股票 | 100 股起 (逐股递增) | ±30% |
| `832000.BSE` | 安徽凤凰 | 北交所股票 | 100 股起 (逐股递增) | ±30% |

---

## 6. 常见问题排错 (FAQ)

### Q1: 报单提示没有北交所交易权限？
- **解答**：北交所个人投资者需开通北交所合格投资者权限（需满足 50 万元证券资产及 24 个月以上交易经验）。请确认在券商柜台已完成北交所权限开通。

---

## 7. 相关资源与官方链接

- **北交所官网**：[http://www.bse.cn/](http://www.bse.cn/)
- **中泰 XTP 官网**：[https://xtp.zts.com.cn](https://xtp.zts.com.cn)
- **vn.py 官方 XTP 驱动**：[https://github.com/vnpy/vnpy_xtp](https://github.com/vnpy/vnpy_xtp)

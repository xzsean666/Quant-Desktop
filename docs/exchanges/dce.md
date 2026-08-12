# 大连商品交易所 (DCE) 接入指南

**大连商品交易所 (Dalian Commodity Exchange, 简称 DCE)** 是国内主要的农产品、油脂油料、黑色系原料（铁矿石、焦炭、焦煤）及化工塑料期货与期权交易所。

---

## 1. 交易所基本信息

| 属性 | 规格说明 |
| :--- | :--- |
| **交易所代码** | `DCE` |
| **官方网站** | [http://www.dce.com.cn/](http://www.dce.com.cn/) |
| **品种与交易规则** | [http://www.dce.com.cn/dalianshangpin/yw-fw/jyw/jygz/index.html](http://www.dce.com.cn/dalianshangpin/yw-fw/jyw/jygz/index.html) |
| **核心期货品种** | 铁矿石 (`i`)、豆粕 (`m`)、豆油 (`y`)、棕榈油 (`p`)、生猪 (`lh`)、焦炭 (`j`)、焦煤 (`jm`)、聚乙烯 (`l`)、聚丙烯 (`pp`)、聚氯乙烯 (`v`)、玉米 (`c`)、鸡蛋 (`jd`) |
| **结算币种** | 人民币 (CNY) |
| **交易制度** | T+0 双向交易、当日无负债结算 |
| **平仓规则** | 通用平仓 (`GENERIC_CLOSE`)，先开先平 |

---

## 2. 核心交易规则与机制

### 2.1 平仓机制：通用平仓 (FIFO 先开先平)
- 大商所采用通用平仓模式，策略报单时直接发送 `CLOSE` 平仓指令即可。
- 交易所撮合系统会自动按照“先开先平”的原则，优先平掉历史老仓，无需区分今昨仓。

### 2.2 交易所原生套利指令 (SP / SPC)
- 大商所系统原生支持跨期套利 (`SP`，例如 `SP m2409&m2501`) 以及跨品种套利 (`SPC`，例如 `SPC i2409&j2409`)。
- **优势**：套利指令单笔报单、双边原子撮合（两腿同时成交，无单腿滑点风险），且交易所自动计算**单向大边保证金优惠**。

### 2.3 交易时段
- **日盘时段**：`09:00 - 10:15`、`10:30 - 11:30`、`13:30 - 15:00`。
- **夜盘时段**：`21:00 - 23:00`（覆盖豆粕、铁矿石、棕榈油等绝大部分主力品种；生猪、鸡蛋等少数品种无夜盘）。

---

## 3. 支持的接入网关驱动

根据 [VeighNa / vn.py 官方规范](https://github.com/vnpy/vnpy)，Quant-Desktop 支持以下网关直连 DCE：

| 网关驱动 | 接口包 | 适用场景 | 说明 |
| :--- | :--- | :--- | :--- |
| **CTP 标准柜台** | `vnpy_ctp` | 实盘交易 / 穿透式接入 | 支持大商所所有期货与期权合约 |
| **CTP Mini 柜台** | `vnpy_mini` | 极速低延迟交易 | 上期技术 Mini 极速柜台 |
| **易盛 Esunny** | `vnpy_esunny` | 期货极速直连 | 易盛系统直连 |
| **SimNow 7x24** | `vnpy_ctp` | 仿真测试 | 免费模拟开发测试 |
| **内置 Demo** | 内置 | 本地模拟 | 无需外部网络与账号 |

---

## 4. 接入配置步骤 (CTP 网关)

### 步骤 1：准备账户
在期货公司开户后获取 CTP API 接入凭证；或在 [SimNow 官方网站](http://www.simnow.com.cn/) 申请测试账号。

### 步骤 2：在 Quant-Desktop 中配置连接

在 **【Connections】** 页面配置：

```json
{
  "id": "ctp_dce_live",
  "gatewayId": "ctp",
  "name": "CTP 大商所连接",
  "config": {
    "broker_id": "9999",
    "user_id": "YOUR_INVESTOR_ID",
    "password": "YOUR_PASSWORD",
    "td_address": "tcp://180.168.146.187:10130",
    "md_address": "tcp://180.168.146.187:10131",
    "app_id": "simnow_client_test",
    "auth_code": "0000000000000000"
  }
}
```

### 步骤 3：测试连接
点击 **【Test Connection】**。连通后在 **【Market】** 页面订阅 `I2409.DCE` 或 `M2409.DCE` 即可接收实时 Tick 推送。

---

## 5. 典型合约代码与参数对照表

| 标准代码 | 网关 Symbol | 合约名称 | 最小跳价 | 合约乘数 | 价格限制 |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `M2409.DCE` | `m2409` | 豆粕期货 2409 | 1.0 元/吨 | 10 吨/手 | ±6% |
| `I2409.DCE` | `i2409` | 铁矿石期货 2409 | 0.5 元/吨 | 100 吨/手 | ±8% |
| `P2409.DCE` | `p2409` | 棕榈油期货 2409 | 2.0 元/吨 | 10 吨/手 | ±7% |
| `LH2409.DCE` | `lh2409` | 生猪期货 2409 | 5.0 元/吨 | 16 吨/手 | ±8% |
| `J2409.DCE` | `j2409` | 焦炭期货 2409 | 0.5 元/吨 | 100 吨/手 | ±8% |
| `C2409.DCE` | `c2409` | 玉米期货 2409 | 1.0 元/吨 | 10 吨/手 | ±5% |

---

## 6. 常见问题排错 (FAQ)

### Q1: 大商所合约代码大小写规范？
- **解答**：在 Quant-Desktop 中，展示统一为大写 `M2409.DCE`；底层 CTP 网关通讯时系统会自动转为小写 `m2409` 发送，无需手动干预。

### Q2: 生猪期货晚上为什么没有行情？
- **解答**：生猪 (`lh`) 与鸡蛋 (`jd`) 期货属于无夜盘农产品，仅在日盘 `09:00 - 15:00` 交易。

---

## 7. 相关资源与官方链接

- **大商所官网**：[http://www.dce.com.cn/](http://www.dce.com.cn/)
- **上期技术 SimNow 官网**：[http://www.simnow.com.cn/](http://www.simnow.com.cn/)
- **vn.py 官方 CTP 驱动**：[https://github.com/vnpy/vnpy_ctp](https://github.com/vnpy/vnpy_ctp)
- **vn.py 官方接口说明**：[https://www.vnpy.com/docs/cn/community/info/gateway.html#ctp](https://www.vnpy.com/docs/cn/community/info/gateway.html#ctp)

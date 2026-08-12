# 上海证券交易所 (SSE) 接入指南

**上海证券交易所 (Shanghai Stock Exchange, 简称 SSE)** 是中国内地最重要的证券交易所之一，涵盖主板股票、科创板股票（硬科技企业）、单市场及跨市场 ETF 基金以及场内股票期权。

---

## 1. 交易所基本信息

| 属性 | 规格说明 |
| :--- | :--- |
| **交易所代码** | `SSE` |
| **官方网站** | [http://www.sse.com.cn/](http://www.sse.com.cn/) |
| **交易规则专区** | [http://www.sse.com.cn/lawandrules/](http://www.sse.com.cn/lawandrules/) |
| **核心股票板块** | 主板 (`600`/`601`/`603`/`605`)、科创板 (`688`) |
| **核心基金与期权** | 沪市 ETF (`510`/`588` 系列，如 510300 沪深300ETF、588000 科创50ETF)、上证50ETF期权、沪深300ETF期权 |
| **结算币种** | 人民币 (CNY) |
| **交易制度** | A股现货 **T+1** / ETF 与期权 **T+0** |
| **平仓规则** | 现货直接买卖 (`NOT_APPLICABLE`)，无需平仓标识 |

---

## 2. 核心交易规则与机制

### 2.1 交易时段与集合竞价规则

```mermaid
gantt
    title 上交所 (SSE) 交易时段
    dateFormat HH:mm
    axisFormat %H:%M

    section 交易时钟
    开盘集合竞价 (09:15-09:20可撤, 09:20-09:25禁撤单⚠️) : 09:15, 09:25
    早盘连续竞价 : 09:30, 11:30
    午间休市 : 11:30, 13:00
    午盘连续竞价 : 13:00, 15:00
```

- **09:20 - 09:25 严禁撤单**：开盘集合竞价后 5 分钟内，交易所主机拒绝一切撤单请求。
- **现货买入申报单位**：
  - **主板股票**：单笔买入必须 $\ge 100$ 股且为 100 股的整数倍（卖出时零股可一次性全部卖出）。
  - **科创板股票**：单笔买入最低为 **200 股**（超过 200 股后可以按 1 股逐股递增，如 201 股、202 股）。
  - **科创板 ±2% 价格笼子**：连续竞价时，买入申报价格不得高于基准价格的 102%，卖出申报价格不得低于基准价格的 98%。

---

## 3. 支持的接入网关驱动

根据 [VeighNa / vn.py 官方规范](https://github.com/vnpy/vnpy)，Quant-Desktop 支持以下主流证券接口接入 SSE：

| 网关驱动 | 接口包 | 适用场景 | 官方/开源地址 |
| :--- | :--- | :--- | :--- |
| **中泰证券 XTP** | `vnpy_xtp` | A股极速交易 / 两融 / 期权 | [中泰 XTP](https://github.com/vnpy/vnpy_xtp) |
| **华鑫证券奇点 TORA** | `vnpy_tora` | 私募极速量化柜台 | [华鑫 TORA](https://github.com/vnpy/vnpy_tora) |
| **东方证券 OST** | `vnpy_ost` | 东方证券极速柜台 | [东方证券 OST](https://github.com/vnpy/vnpy_ost) |
| **迅投 QMT / XtQuant** | `vnpy_xt` | MiniQmt 本地直连 | [迅投 XtQuant](https://dict.thinktrader.net/) |
| **CTP 期权 (SOPT)** | `vnpy_sopt` | 50ETF / 300ETF 期权 | [CTP 证券期权](https://github.com/vnpy/vnpy_sopt) |

---

## 4. 接入配置步骤

### 4.1 中泰 XTP 极速柜台接入
在 Quant-Desktop **【Connections】** 中配置：

```json
{
  "id": "xtp_sse_live",
  "gatewayId": "xtp",
  "name": "中泰 XTP 上交所连接",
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

### 4.2 迅投 MiniQmt 本地接入
启动券商版 MiniQmt 终端后，在 Quant-Desktop 中配置：

```json
{
  "id": "xtquant_sse",
  "gatewayId": "xt",
  "name": "迅投 MiniQmt 证券连接",
  "config": {
    "token": "YOUR_TOKEN",
    "path": "C:\\国金证券QMT交易端\\userdata_mini",
    "account_id": "YOUR_STOCK_ACCOUNT"
  }
}
```

---

## 5. 典型合约与标的代码格式

| 标准代码 | 标的名称 | 板块类型 | 最小申报单位 | 涨跌幅限制 |
| :--- | :--- | :--- | :--- | :--- |
| `600519.SSE` | 贵州茅台 | 沪市主板 | 100 股 | ±10% |
| `601398.SSE` | 工商银行 | 沪市主板 | 100 股 | ±10% |
| `688981.SSE` | 中芯国际 | 科创板 | 200 股起 (逐股递增) | ±20% (价格笼子 2%) |
| `688008.SSE` | 澜起科技 | 科创板 | 200 股起 (逐股递增) | ±20% (价格笼子 2%) |
| `510300.SSE` | 华泰柏瑞沪深300ETF | ETF基金 | 100 份 (T+0) | ±10% |
| `588000.SSE` | 华夏科创50ETF | ETF基金 | 100 份 (T+0) | ±20% |

---

## 6. 常见问题排错 (FAQ)

### Q1: 科创板买入报错“委托数量不符合规则”？
- **排查**：科创板单笔买入申报数量不能小于 200 股。若策略报单 100 股，会被上交所主机直接拒单。

### Q2: 为什么报单被判定为废单？
- **排查**：
  1. 检查限价单价格是否在 ±2% 价格笼子之外；
  2. 检查是否在 `09:20 - 09:25` 期间执行了撤单。

---

## 7. 相关资源与官方链接

- **上交所官网**：[http://www.sse.com.cn/](http://www.sse.com.cn/)
- **中泰 XTP 官网**：[https://xtp.zts.com.cn](https://xtp.zts.com.cn)
- **vn.py 官方 XTP 驱动**：[https://github.com/vnpy/vnpy_xtp](https://github.com/vnpy/vnpy_xtp)
- **vn.py 官方 TORA 驱动**：[https://github.com/vnpy/vnpy_tora](https://github.com/vnpy/vnpy_tora)

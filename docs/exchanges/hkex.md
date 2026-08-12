# 香港交易所 (HKEX) 接入指南

**香港交易及结算所有限公司 (Hong Kong Exchanges and Clearing Limited, 简称 HKEX)** 是全球领先的国际金融资产交易所之一，涵盖港股正股、恒生系列指数期货期权、港交所 ETF 以及离岸人民币衍生品。

---

## 1. 交易所基本信息

| 属性 | 规格说明 |
| :--- | :--- |
| **交易所代码** | `HKEX` |
| **官方网站** | [https://www.hkex.com.hk/](https://www.hkex.com.hk/) |
| **交易规则专区** | [https://www.hkex.com.hk/Services/Rules-and-Practices/Rules-and-Regulations?sc_lang=zh-HK](https://www.hkex.com.hk/Services/Rules-and-Practices/Rules-and-Regulations?sc_lang=zh-HK) |
| **核心股票标的** | 腾讯控股 (`00700`)、阿里巴巴 (`09988`)、美团 (`03690`)、建设银行 (`00939`)、盈富基金 (`02800`) |
| **核心期货标的** | 恒生指数期货 (`HSI`)、小型恒指期货 (`MHI`)、恒生科技指数期货 (`HSTECH`) |
| **结算币种** | 港币 (HKD)、人民币 (双柜台 RMB/HKD) |
| **交易制度** | **T+0 交易**（日内回转） / **T+2 结算交收**（款项与股票清算） |
| **时区** | `Asia/Hong_Kong` (UTC+8) |

---

## 2. 核心交易规则与机制

### 2.1 交易时段对照

```mermaid
gantt
    title HKEX 交易时段划分
    dateFormat HH:mm
    axisFormat %H:%M

    section 港股现货 (股票/ETF)
    开市前竞价时段 : 09:00, 09:30
    早市连续交易 : 09:30, 12:00
    午间休市 : 12:00, 13:00
    午市连续交易 : 13:00, 16:00
    收市竞价时段 : 16:00, 16:10

    section 恒指期货 (HSI/HSTECH)
    T时段 (日盘) : 09:15, 16:30
    T+1时段 (夜盘) : 17:15, 23:59
```

> [!NOTE]
> 恒生指数期货与恒生科技指数期货的 **T+1 夜盘交易时段**持续至次日凌晨 `03:00`，为全球投资者提供隔夜风险对冲通道。

### 2.2 每手股数非标准化 (Board Lot)
港股每手股数由上市公司自行决定（如腾讯每手 100 股、比亚迪股份每手 500 股）。Quant-Desktop 内置最新港股每手股数矩阵，并自动校验委托报单手数。

---

## 3. 支持的接入网关驱动

根据 [VeighNa / vn.py 官方规范](https://github.com/vnpy/vnpy)，Quant-Desktop 推荐使用全球领先的 **Interactive Brokers 盈透证券** 原生 API 接入 HKEX：

| 网关驱动 | 接口包 | 适用场景 | 官方/开源地址 |
| :--- | :--- | :--- | :--- |
| **Interactive Brokers (IBKR)** | `vnpy_ib` | 港股正股 / 恒指期货 / 全球多资产 | [vnpy_ib](https://github.com/vnpy/vnpy_ib) |
| **直达期货** | `vnpy_da` | 外盘及港指期货 | [vnpy_da](https://github.com/vnpy/vnpy_da) |
| **易盛 9.0 外盘 (TAP)** | `vnpy_tap` | 外盘期货 | [vnpy_tap](https://github.com/vnpy/vnpy_tap) |

---

## 4. 接入配置步骤 (以 IBKR 为例)

### 步骤 1：在 Trader Workstation (TWS) 中开启 API
1. 启动本地安装的 **Trader Workstation (TWS)** 客户端或轻量版 **IB Gateway**。
2. 点击顶部菜单 **Edit** $\to$ **Global Configuration** $\to$ 左侧展开 **API** $\to$ 点击 **Settings**。
3. 勾选 **"Enable ActiveX and Socket Clients"**。
4. **取消勾选 "Read-Only API"**。
5. 端口设置：TWS 实盘 `7496`，TWS 模拟 `7497`；在 Trusted IP Addresses 添加 `127.0.0.1`。
6. 点击 Apply 保存。

### 步骤 2：在 Quant-Desktop 中配置连接

在 **【Connections】** 页面配置：

```json
{
  "id": "ib_hkex_live",
  "gatewayId": "ib",
  "name": "IBKR 港股主连接",
  "config": {
    "host": "127.0.0.1",
    "port": 7496,
    "client_id": 1,
    "account": "YOUR_IB_ACCOUNT"
  }
}
```

---

## 5. 典型合约与标的代码格式

| Quant-Desktop 标准代码 | IB Symbol | 标的名称 | 币种 | 交易类型 | 最小交易单位 |
| :--- | :--- | :--- | :---: | :---: | :--- |
| `00700.HKEX` | `700` | 腾讯控股 (正股) | HKD | STOCK | 100 股 |
| `09988.HKEX` | `9988` | 阿里巴巴 (正股) | HKD | STOCK | 100 股 |
| `03690.HKEX` | `3690` | 美团 (正股) | HKD | STOCK | 100 股 |
| `HSI2406.HKEX` | `HSI` | 恒生指数期货 2406 | HKD | FUTURE | 50 HKD/点 |
| `HSTECH2406.HKEX` | `HSTECH` | 恒生科技指数期货 | HKD | FUTURE | 50 HKD/点 |

---

## 6. 常见问题排错 (FAQ)

### Q1: 连接报错 `Couldn't connect to TWS. ErrCode: 502`
- **解答**：确认 TWS 正在运行、API 选项已勾选、端口号填写无误（实盘 7496 / 模拟 7497）。

### Q2: 订阅港股行情提示 `Requested market data is not subscribed (ErrCode: 354)`
- **解答**：在 IBKR 账户后台订阅香港交易所实时行情数据包（*Hong Kong Securities Exchange*）。

---

## 7. 相关资源与官方链接

- **港交所官网**：[https://www.hkex.com.hk/](https://www.hkex.com.hk/)
- **Interactive Brokers 官网**：[https://www.interactivebrokers.com/](https://www.interactivebrokers.com/)
- **vn.py 官方 IB 驱动**：[https://github.com/vnpy/vnpy_ib](https://github.com/vnpy/vnpy_ib)
- **vn.py 官方接口说明**：[https://www.vnpy.com/docs/cn/community/info/gateway.html#ib](https://www.vnpy.com/docs/cn/community/info/gateway.html#ib)

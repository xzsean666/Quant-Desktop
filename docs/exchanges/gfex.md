# 广州期货交易所 (GFEX) 接入指南

**广州期货交易所 (Guangzhou Futures Exchange, 简称 GFEX)** 是经国务院同意、中国证监会批准设立的创新型期货交易所，以服务绿色低碳发展为核心特色，上市碳酸锂、工业硅等全球重要的新能源产业链关键衍生品。

---

## 1. 交易所基本信息

| 属性 | 规格说明 |
| :--- | :--- |
| **交易所代码** | `GFEX` |
| **官方网站** | [http://www.gfex.com.cn/](http://www.gfex.com.cn/) |
| **规则与品种中心** | [http://www.gfex.com.cn/gfex/jygz/list.shtml](http://www.gfex.com.cn/gfex/jygz/list.shtml) |
| **核心期货品种** | 碳酸锂期货 (`lc`)、工业硅期货 (`si`)、多晶硅期货、铂金期货、钯金期货 |
| **核心期权品种** | 碳酸锂期权、工业硅期权 |
| **结算币种** | 人民币 (CNY) |
| **交易制度** | T+0 双向交易、当日无负债结算 |
| **平仓规则** | 通用平仓 (`GENERIC_CLOSE`)，先开先平 |

---

## 2. 核心交易规则与机制

### 2.1 创新绿色新能源品种特性
- **高价格弹性与流动性**：碳酸锂 (`lc`) 现货价格受新能源汽车与储能电池供需影响巨大，日内波动剧烈，适合日内动量与 CTA 趋势策略。
- **交易所动态监管**：广期所会根据市场异常波动频繁调整单日开仓手数上限、日内平今手续费标准及保证金比例。量化策略应在策略层面设置单日下单与撤单流控计数器。

### 2.2 平仓机制
- 采用通用平仓，直接使用 `CLOSE` 指令，交易所自动按先开先平规则匹配。

### 2.3 交易时段
- **日盘时段**：`09:00 - 10:15`、`10:30 - 11:30`、`13:30 - 15:00`。
- **夜盘时段**：`21:00 - 23:00`（碳酸锂、工业硅均支持夜盘交易）。

---

## 3. 支持的接入网关驱动

根据 [VeighNa / vn.py 官方规范](https://github.com/vnpy/vnpy)，Quant-Desktop 支持以下网关直连 GFEX：

| 网关驱动 | 接口包 | 适用场景 | 说明 |
| :--- | :--- | :--- | :--- |
| **CTP 标准柜台** | `vnpy_ctp` | 实盘交易 / 穿透式接入 | 支持广期所所有期货与期权合约 |
| **CTP Mini 柜台** | `vnpy_mini` | 极速低延迟交易 | 上期技术 Mini 极速柜台 |
| **飞马 FEMAS** | `vnpy_femas` | 低延迟期货 | 华鑫等极速穿透柜台 |
| **SimNow 7x24** | `vnpy_ctp` | 仿真测试 | 免费模拟开发 |
| **内置 Demo** | 内置 | 本地模拟 | 无需外部网络 |

---

## 4. 接入配置步骤 (CTP 网关)

在 Quant-Desktop 的 **【Connections】** 页面配置：

```json
{
  "id": "ctp_gfex_live",
  "gatewayId": "ctp",
  "name": "CTP 广期所连接",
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

---

## 5. 典型合约代码与参数对照表

| 标准代码 | 网关 Symbol | 合约名称 | 最小跳价 | 合约乘数 | 价格限制 |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `LC2407.GFEX` | `lc2407` | 碳酸锂期货 2407 | 50.0 元/吨 | 1 吨/手 | ±10% |
| `SI2409.GFEX` | `si2409` | 工业硅期货 2409 | 5.0 元/吨 | 5 吨/手 | ±8% |

---

## 6. 常见问题排错 (FAQ)

### Q1: 碳酸锂平今仓手续费显示扣除较多？
- **解答**：广期所为防范过度投机，对碳酸锂主力合约执行了较高的日内平今手续费标准。日内高频策略应适当降低日内换手或通过跨期对冲降低平仓频次。

---

## 7. 相关资源与官方链接

- **广期所官网**：[http://www.gfex.com.cn/](http://www.gfex.com.cn/)
- **上期技术 SimNow 官网**：[http://www.simnow.com.cn/](http://www.simnow.com.cn/)
- **vn.py 官方 CTP 驱动**：[https://github.com/vnpy/vnpy_ctp](https://github.com/vnpy/vnpy_ctp)
- **vn.py 官方接口说明**：[https://www.vnpy.com/docs/cn/community/info/gateway.html#ctp](https://www.vnpy.com/docs/cn/community/info/gateway.html#ctp)

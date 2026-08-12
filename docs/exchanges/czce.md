# 郑州商品交易所 (CZCE) 接入指南

**郑州商品交易所 (Zhengzhou Commodity Exchange, 简称 CZCE)** 是中国首家成立的期货交易所，主要上市能源化工（纯碱、甲醇、PTA、短纤、尿素）、建材（玻璃）以及农产品（白糖、菜粕、菜油、棉花、苹果、红枣）期货与期权。

---

## 1. 交易所基本信息

| 属性 | 规格说明 |
| :--- | :--- |
| **交易所代码** | `CZCE` |
| **官方网站** | [http://www.czce.com.cn/](http://www.czce.com.cn/) |
| **规则与品种中心** | [http://www.czce.com.cn/cn/jygz/index.htm](http://www.czce.com.cn/cn/jygz/index.htm) |
| **核心期货品种** | 纯碱 (`SA`)、甲醇 (`MA`)、PTA (`TA`)、玻璃 (`FG`)、白糖 (`SR`)、菜粕 (`RM`)、菜油 (`OI`)、棉花 (`CF`)、尿素 (`UR`)、苹果 (`AP`)、红枣 (`CJ`) |
| **结算币种** | 人民币 (CNY) |
| **交易制度** | T+0 双向交易、当日无负债结算 |
| **平仓规则** | 通用平仓 (`GENERIC_CLOSE`)，先开先平 |

---

## 2. 核心交易规则与机制

### 2.1 郑商所合约代码 3 位与 4 位年份规范
- **历史惯例**：郑商所系统早期采用 3 位数字年份（如 2024 年 9 月到期的甲醇合约在柜台代码为 `MA409`，即品种代码 + 年份后 1 位 + 月份 2 位）。
- **标准化映射**：在 Quant-Desktop 中，统一呈现为国际标准的 4 位年月格式 `MA2409.CZCE`；系统适配层在向底层 CTP / 易盛网关通信时会自动转译为柜台支持的格式。

### 2.2 平仓机制
- 采用通用平仓机制，无需分拆今昨仓，平仓时直接下达 `CLOSE` 即可。

### 2.3 交易时段
- **日盘时段**：`09:00 - 10:15`、`10:30 - 11:30`、`13:30 - 15:00`。
- **夜盘时段**：`21:00 - 23:00`（纯碱、甲醇、PTA、白糖、玻璃、菜粕等均有夜盘；苹果、红枣等少数生鲜品种无夜盘）。

---

## 3. 支持的接入网关驱动

根据 [VeighNa / vn.py 官方规范](https://github.com/vnpy/vnpy)，Quant-Desktop 支持以下网关直连 CZCE：

| 网关驱动 | 接口包 | 适用场景 | 说明 |
| :--- | :--- | :--- | :--- |
| **CTP 标准柜台** | `vnpy_ctp` | 实盘交易 / 穿透式接入 | 支持郑商所全部合约 |
| **易盛 Esunny** | `vnpy_esunny` | 极速直连 | 郑商所官方技术服务商，低延迟优势明显 |
| **CTP Mini 柜台** | `vnpy_mini` | 极速柜台 | 上期技术 Mini 柜台 |
| **SimNow 7x24** | `vnpy_ctp` | 仿真测试 | 免费模拟开发 |
| **内置 Demo** | 内置 | 本地模拟 | 无需外部网络 |

---

## 4. 接入配置步骤 (CTP 网关)

在 Quant-Desktop 的 **【Connections】** 页面配置：

```json
{
  "id": "ctp_czce_live",
  "gatewayId": "ctp",
  "name": "CTP 郑商所连接",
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
| `SA2409.CZCE` | `SA409` | 纯碱期货 2409 | 1.0 元/吨 | 20 吨/手 | ±8% |
| `MA2409.CZCE` | `MA409` | 甲醇期货 2409 | 1.0 元/吨 | 10 吨/手 | ±7% |
| `TA2409.CZCE` | `TA409` | PTA 期货 2409 | 2.0 元/吨 | 5 吨/手 | ±6% |
| `FG2409.CZCE` | `FG409` | 玻璃期货 2409 | 1.0 元/吨 | 20 吨/手 | ±7% |
| `SR2409.CZCE` | `SR409` | 白糖期货 2409 | 1.0 元/吨 | 10 吨/手 | ±5% |
| `AP2410.CZCE` | `AP410` | 苹果期货 2410 | 1.0 元/吨 | 10 吨/手 | ±8% |

---

## 6. 常见问题排错 (FAQ)

### Q1: 订阅行情时输入 `MA409` 还是 `MA2409`？
- **解答**：在 Quant-Desktop 的界面或策略中，推荐统一使用标准代码 `MA2409.CZCE`。底层适配层会自动处理 3 位与 4 位年份转换。

---

## 7. 相关资源与官方链接

- **郑商所官网**：[http://www.czce.com.cn/](http://www.czce.com.cn/)
- **易盛信息官网**：[https://www.esunny.com.cn/](https://www.esunny.com.cn/)
- **vn.py 官方 CTP 驱动**：[https://github.com/vnpy/vnpy_ctp](https://github.com/vnpy/vnpy_ctp)
- **vn.py 官方易盛驱动**：[https://github.com/vnpy/vnpy_esunny](https://github.com/vnpy/vnpy_esunny)

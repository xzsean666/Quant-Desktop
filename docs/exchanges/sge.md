# 上海黄金交易所 (SGE) 接入指南

**上海黄金交易所 (Shanghai Gold Exchange, 简称 SGE)** 是经国务院批准、由中国人民银行组建的专门从事黄金、白银、铂金等贵金属现货与现货延期交收交易的全国性交易场所。

---

## 1. 交易所基本信息

| 属性 | 规格说明 |
| :--- | :--- |
| **交易所代码** | `SGE` |
| **官方网站** | [https://www.sge.com.cn/](https://www.sge.com.cn/) |
| **核心合约品种** | 黄金延期 (`Au(T+D)`)、白银延期 (`Ag(T+D)`)、Mini黄金延期 (`mAu(T+D)`)、现货黄金 (`Au99.99` / `Au99.95`) |
| **结算币种** | 人民币 (CNY) |
| **交易制度** | T+0 双向交易、每日延期补偿费（递延费）收付机制 |
| **交易时区** | `Asia/Shanghai` (UTC+8) |

---

## 2. 核心交易规则与机制

### 2.1 延期补偿费机制 (递延费)
- 黄金 T+D 采用现货延期交收机制。每个交易日 15:30 申报交收，根据交收申报的多空数量差额，由少的一方向多的一方支付延期补偿费（通常为合约市值的万分之一点二五）。
- 递延费方向可能为“多付空”或“空付多”，量化持仓策略应计入递延费对净值的微调影响。

### 2.2 交易时段
- 早盘：`09:00 - 11:30`
- 午盘：`13:30 - 15:30`
- 夜盘：`20:00 - 次日 02:30`

---

## 3. 支持的接入网关驱动

根据 [VeighNa / vn.py 官方规范](https://github.com/vnpy/vnpy)，Quant-Desktop 支持以下网关直连 SGE：

| 网关驱动 | 接口包 | 适用场景 | 说明 |
| :--- | :--- | :--- | :--- |
| **金仕达黄金** | `vnpy_ksgold` | 黄金现货及延期 | [vnpy_ksgold](https://github.com/vnpy/vnpy_ksgold) 支持商业银行及金交所会员接入 |
| **飞鼠 SGIT** | `vnpy_sgit` | 黄金现货及延期 | [vnpy_sgit](https://github.com/vnpy/vnpy_sgit) 极速低延迟交易 |
| **易盛 Esunny** | `vnpy_esunny` | 黄金现货延期 | [vnpy_esunny](https://github.com/vnpy/vnpy_esunny) 易盛系统直连 |

---

## 4. 接入配置步骤 (以金仕达黄金为例)

在 Quant-Desktop 的 **【Connections】** 页面配置：

```json
{
  "id": "ksgold_sge_live",
  "gatewayId": "ksgold",
  "name": "金仕达金交所连接",
  "config": {
    "user_id": "YOUR_GOLD_ACCOUNT",
    "password": "YOUR_PASSWORD",
    "td_address": "tcp://180.168.146.187:20002",
    "md_address": "tcp://180.168.146.187:20004",
    "account_type": "黄金账号"
  }
}
```

---

## 5. 典型合约代码与参数对照表

| 标准代码 | 标的名称 | 交易类型 | 最小跳价 | 合约乘数 | 币种 |
| :--- | :--- | :---: | :--- | :--- | :---: |
| `AUTD.SGE` | 黄金延期 Au(T+D) | 延期交收 | 0.01 元/克 | 1,000 克/手 | CNY |
| `AGTD.SGE` | 白银延期 Ag(T+D) | 延期交收 | 1.00 元/千克 | 30 千克/手 | CNY |
| `MAUTD.SGE`| Mini黄金延期 mAu(T+D)| 延期交收 | 0.01 元/克 | 100 克/手 | CNY |

---

## 6. 相关资源与官方链接

- **上金所官网**：[https://www.sge.com.cn/](https://www.sge.com.cn/)
- **vn.py 官方金仕达驱动**：[https://github.com/vnpy/vnpy_ksgold](https://github.com/vnpy/vnpy_ksgold)
- **vn.py 官方飞鼠驱动**：[https://github.com/vnpy/vnpy_sgit](https://github.com/vnpy/vnpy_sgit)

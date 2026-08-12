# 中国金融期货交易所 (CFFEX) 接入指南

**中国金融期货交易所 (China Financial Futures Exchange, 简称 CFFEX)** 是经国务院同意、中国证监会批准设立的中国大陆专门从事金融衍生品（股指期货、股指期权、国债期货）交易与结算的全国性交易所。

---

## 1. 交易所基本信息

| 属性 | 规格说明 |
| :--- | :--- |
| **交易所代码** | `CFFEX` |
| **官方网站** | [http://www.cffex.com.cn/](http://www.cffex.com.cn/) |
| **规则与品种中心** | [http://www.cffex.com.cn/jygz/](http://www.cffex.com.cn/jygz/) |
| **核心期货品种** | 沪深300期指 (`IF`)、上证50期指 (`IH`)、中证500期指 (`IC`)、中证1000期指 (`IM`)、2年期国债 (`TS`)、5年期国债 (`TF`)、10年期国债 (`T`)、30年期国债 (`TL`) |
| **核心期权品种** | 沪深300股指期权 (`IO`)、中证1000股指期权 (`MO`)、上证50股指期权 (`HO`) |
| **结算币种** | 人民币 (CNY) |
| **交易时区** | `Asia/Shanghai` (UTC+8) |
| **交易制度** | T+0 双向交易、当日无负债结算 |
| **平仓规则** | 通用平仓 (`GENERIC_CLOSE`)，先开先平 |

---

## 2. 交易时段与交易机制

### 2.1 交易时段对照表

```mermaid
gantt
    title CFFEX 交易时段划分
    dateFormat HH:mm
    axisFormat %H:%M

    section 股指期货 / 股指期权
    集合竞价 (09:25-09:29报单, 09:29-09:30撮合) : 09:25, 09:30
    早盘连续竞价 : 09:30, 11:30
    午盘连续竞价 : 13:00, 15:00

    section 国债期货 (TS/TF/T/TL)
    集合竞价 (09:10-09:14报单, 09:14-09:15撮合) : 09:10, 09:15
    早盘连续竞价 : 09:15, 11:30
    午盘连续竞价 : 13:00, 15:15
```

> [!NOTE]
> - **无夜盘交易**：中金所目前所有品种均无夜盘交易时段。
> - **国债期货时段差异**：国债期货早盘开盘比股指早 15 分钟（09:15），下午收盘比股指晚 15 分钟（15:15）。跨市场对冲策略在编制调度器时需注意此时段重叠区间。

### 2.2 开平仓与日内平今高额手续费
- **平仓机制**：中金所采用通用平仓，策略报单时直接发送 `CLOSE` 平仓即可，柜台按 FIFO 自动优先平历史持仓。
- **日内平今手续费惩罚**：股指期货（IF/IH/IC/IM）日内平今仓手续费显著高于开仓和平昨仓（通常高出数倍）。量化策略如需频繁调整日内多空方向，推荐使用**锁仓（反向开仓）**替代直接日内平今，以节省摩擦成本。

---

## 3. 支持的接入网关驱动

根据 [VeighNa / vn.py 官方接口规范](https://github.com/vnpy/vnpy)，Quant-Desktop 支持以下底层网关接入 CFFEX：

| 网关驱动 | 接口包 | 适用场景 | 说明 |
| :--- | :--- | :--- | :--- |
| **CTP 标准柜台** | `vnpy_ctp` | 实盘交易 / 穿透式接入 | 上期技术官方 CTP 柜台，国内 99% 期货公司标配 |
| **CTP Mini 柜台** | `vnpy_mini` | 低延迟极速交易 | 上期技术 Mini 极速柜台 |
| **飞马 FEMAS** | `vnpy_femas` | 低延迟金融期货 | 华鑫证券等机构低延迟穿透柜台 |
| **SimNow 7x24** | `vnpy_ctp` | 仿真开发与测试 | 上期技术 SimNow 7x24 全天候仿真环境 |
| **TTS 仿真** | `vnpy_tts` | 全天候模拟测试 | VeighNa 官方 7x24 全天候期货测试服务 |
| **内置 Demo** | 内置 | 本地零依赖测试 | Quant-Desktop 自带高仿真撮合引擎 |

---

## 4. 接入配置步骤 (以 CTP / SimNow 为例)

### 步骤 1：获取 CFFEX 交易凭据
- **实盘账户**：联系国内期货公司（如永安、中信、银河、国泰君安、华泰等）开通期货实盘账户并申请 CTP 看穿式 API 接入。
- **仿真账户**：前往 [SimNow 官方网站](http://www.simnow.com.cn/) 免费注册，获取 6 位纯数字 UserID 与测试前置地址。

### 步骤 2：在 Quant-Desktop 中配置连接

打开 Quant-Desktop 桌面端，点击左侧导航栏 **【Connections】** $\to$ **【新增连接】** $\to$ 选择 **CTP 国内期货与期权 (`ctp`)**：

```json
{
  "id": "ctp_cffex_live",
  "gatewayId": "ctp",
  "name": "CTP 中金所实盘连接",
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

#### 字段详细说明：
- `broker_id`：期货公司经纪商代码（4位纯数字，SimNow 为 `9999`）。
- `user_id`：资金账号 / 投资者代码（UserID）。
- `password`：交易密码（通过本地安全密文隔离保管）。
- `td_address`：交易前置服务器地址（格式：`tcp://ip:port`）。
- `md_address`：行情前置服务器地址（格式：`tcp://ip:port`）。
- `app_id`：看穿式客户端 AppID（如 `client_algo_v1`，SimNow 填 `simnow_client_test`）。
- `auth_code`：看穿式授权码 AuthCode（通常为 16 位字符，SimNow 填 `0000000000000000`）。

### 步骤 3：测试连接与连通性验证
点击 **【Test Connection】**。系统会自动执行：
1. TCP 握手并连接 CTP 前置。
2. 发起客户端看穿式认证 (`ReqAuthenticate`)。
3. 发起投资者登录 (`ReqUserLogin`)。
4. 确认上一交易日结算单 (`ReqSettlementInfoConfirm`)。
5. 验证成功后返回当前交易日状态，即可开启自动交易。

---

## 5. 典型合约代码与标的

在 Quant-Desktop 中，合约代码标准格式为 `标的代码.CFFEX`：

| 标准代码 | 网关 Symbol | 合约名称 | 最小跳价 | 合约乘数 | 保证金比例参考 |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `IF2406.CFFEX` | `IF2406` | 沪深300股指期货 2406 | 0.2 点 (60元) | 300 元/点 | ~12% |
| `IH2406.CFFEX` | `IH2406` | 上证50股指期货 2406 | 0.2 点 (60元) | 300 元/点 | ~12% |
| `IC2406.CFFEX` | `IC2406` | 中证500股指期货 2406 | 0.2 点 (40元) | 200 元/点 | ~12% |
| `IM2406.CFFEX` | `IM2406` | 中证1000股指期货 2406 | 0.2 点 (40元) | 200 元/点 | ~15% |
| `TS2409.CFFEX` | `TS2409` | 2年期国债期货 2409 | 0.005 元 | 2,000,000 元 | ~0.5% |
| `TF2409.CFFEX` | `TF2409` | 5年期国债期货 2409 | 0.005 元 | 1,000,000 元 | ~1.2% |
| `T2409.CFFEX` | `T2409` | 10年期国债期货 2409 | 0.005 元 | 1,000,000 元 | ~2.0% |
| `TL2409.CFFEX` | `TL2409` | 30年期国债期货 2409 | 0.01 元 | 1,000,000 元 | ~3.5% |

---

## 6. 常见问题排错 (FAQ)

### Q1: 连接提示 `CTP: 客户端认证失败 (ErrCode: 63)`
- **原因**：`app_id` 或 `auth_code` 填写有误，或看穿式权限尚未生效。
- **解决**：核对期货公司分配的看穿式凭证；若是 SimNow，确认使用的是 `simnow_client_test` 和 `0000000000000000`。

### Q2: 下单时提示 `CTP: 未确认结算结果 (ErrCode: 40)`
- **原因**：每个交易日首次登录后，必须先确认上一个交易日的结算单后方可报单。
- **解决**：Quant-Desktop 在建立连接时会自动确认结算单，若由于网络波动中断，可在 Connections 页面点击【重新连接】。

---

## 7. 相关资源与官方链接

- **中金所官网**：[http://www.cffex.com.cn/](http://www.cffex.com.cn/)
- **上期技术 SimNow 官网**：[http://www.simnow.com.cn/](http://www.simnow.com.cn/)
- **vn.py 官方 CTP 驱动**：[https://github.com/vnpy/vnpy_ctp](https://github.com/vnpy/vnpy_ctp)
- **vn.py 官方教程**：[https://www.vnpy.com/docs/cn/community/info/gateway.html#ctp](https://www.vnpy.com/docs/cn/community/info/gateway.html#ctp)

# 上期技术 SimNow 7x24 仿真测试环境接入指南

**SimNow (上海期货信息技术有限公司仿真交易平台)** 是上期所官方专门为投资者与程序化开发者提供的免费期货模拟交易平台，其协议与真实 CTP 实盘系统完全一致。

---

## 1. 平台基本信息

| 属性 | 规格说明 |
| :--- | :--- |
| **官方网站** | [http://www.simnow.com.cn/](http://www.simnow.com.cn/) |
| **开户成本** | 免费注册（手机短信验证即可） |
| **账号格式** | 6 位纯数字 InvestorID（如 `088888`） |
| **经纪商代码** | `9999` |
| **支持品种** | CFFEX、SHFE、INE、DCE、CZCE、GFEX 全部国内期货与期权合约 |
| **看穿式凭证** | AppID: `simnow_client_test` / AuthCode: `0000000000000000` |

---

## 2. 仿真服务器前置地址列表

SimNow 提供了两套独立的 7x24 全天候测试环境：

### 2.1 第一套 7x24 环境 (电信网络 - 推荐)
- **交易前置 (Trade)**：`tcp://180.168.146.187:10130`
- **行情前置 (Market)**：`tcp://180.168.146.187:10131`
- **特点**：全天候提供虚拟行情与撮合，适合日常策略调试。

### 2.2 第二套 7x24 环境 (移动 / 联通备用)
- **交易前置 (Trade)**：`tcp://180.168.146.187:10201`
- **行情前置 (Market)**：`tcp://180.168.146.187:10211`
- **特点**：电信网络不通时的优选备用通道。

---

## 3. 在 Quant-Desktop 中的配置方法

打开 Quant-Desktop **【Connections】** 页面，新增 **CTP 国内期货与期权 (`ctp`)**，填入以下配置：

```json
{
  "id": "ctp_simnow_telecom",
  "gatewayId": "ctp",
  "name": "SimNow 7x24 电信环境",
  "config": {
    "broker_id": "9999",
    "user_id": "YOUR_SIMNOW_ID",
    "password": "YOUR_SIMNOW_PASSWORD",
    "td_address": "tcp://180.168.146.187:10130",
    "md_address": "tcp://180.168.146.187:10131",
    "app_id": "simnow_client_test",
    "auth_code": "0000000000000000"
  }
}
```

---

## 4. 常见问题排错 (FAQ)

### Q1: 新注册的 SimNow 账号无法登录？
- **解答**：新注册账号通常需要登录一次 SimNow 官方网站修改初始密码后方可激活。

### Q2: 为什么工作日傍晚 16:00 无法连接？
- **解答**：SimNow 每天在 15:30 - 17:00 之间会有例行日终结算与系统维护，避开此时间段即可正常连接。

---

## 5. 相关资源与官方链接

- **SimNow 官网**：[http://www.simnow.com.cn/](http://www.simnow.com.cn/)
- **vn.py 官方 CTP 驱动**：[https://github.com/vnpy/vnpy_ctp](https://github.com/vnpy/vnpy_ctp)

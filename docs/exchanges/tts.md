# VeighNa 官方 TTS 仿真测试环境接入指南

**TTS (Tick-by-Tick Trading Simulator)** 是开源量化社区 VeighNa 与 OpenCTP 联合维护的 7x24 全天候期货测试仿真服务，主要用于在非交易时段或 SimNow 维护期间为开发者提供无缝的 CTP 仿真撮合与测试服务。

---

## 1. 平台基本信息

| 属性 | 规格说明 |
| :--- | :--- |
| **网关驱动 ID** | `tts` |
| **开源接口包** | [`vnpy_tts`](https://github.com/vnpy/vnpy_tts) |
| **官方文档** | [https://www.vnpy.com/docs/cn/community/info/gateway.html#tts](https://www.vnpy.com/docs/cn/community/info/gateway.html#tts) |
| **支持品种** | 国内六大期货交易所全部期货及期权合约 |
| **默认 BrokerID** | `9999` |
| **默认 AppID / AuthCode** | `tts_client` / `0000000000000000` |

---

## 2. 前置服务器配置

- **交易前置 (Trade)**：`tcp://121.37.80.177:20002`
- **行情前置 (Market)**：`tcp://121.37.80.177:20004`

---

## 3. 在 Quant-Desktop 中的配置方法

在 **【Connections】** 页面配置：

```json
{
  "id": "tts_testnet",
  "gatewayId": "tts",
  "name": "VeighNa 官方 TTS 仿真",
  "config": {
    "broker_id": "9999",
    "user_id": "YOUR_TTS_ACCOUNT",
    "password": "YOUR_TTS_PASSWORD",
    "td_address": "tcp://121.37.80.177:20002",
    "md_address": "tcp://121.37.80.177:20004",
    "app_id": "tts_client",
    "auth_code": "0000000000000000"
  }
}
```

---

## 4. 相关资源与官方链接

- **vn.py 官方 TTS 驱动**：[https://github.com/vnpy/vnpy_tts](https://github.com/vnpy/vnpy_tts)
- **OpenCTP 开源平台**：[http://openctp.cn/](http://openctp.cn/)

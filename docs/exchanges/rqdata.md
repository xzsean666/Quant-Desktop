# 米筐 RQData 金融数据服务接入指南

**RQData** 是由米筐科技 (Ricequant) 提供的专业级跨市场金融数据服务，涵盖中国 A 股、国内期货、期权、基金、债券等全市场的高频 Tick、分钟 K 线及日线历史数据。

---

## 1. 服务基本信息

| 属性 | 规格说明 |
| :--- | :--- |
| **网关驱动 ID** | `rqdata` |
| **开源接口包** | [`vnpy_rqdata`](https://github.com/vnpy/vnpy_rqdata) |
| **官方网站** | [https://www.ricequant.com/](https://www.ricequant.com/) |
| **官方文档** | [https://doc.ricequant.com/](https://doc.ricequant.com/) |
| **数据覆盖范围** | 股票、期货、期权、基金、债券、黄金延期及宏观财务因子 |

---

## 2. 账号获取与开通
1. 访问 [Ricequant 官网](https://www.ricequant.com/) 申请机构试用或购买正式 License。
2. 获得专属的 RQData `username` 与 `password`（或 Token）。

---

## 3. 在 Quant-Desktop 中的配置方法

在 Quant-Desktop 的 **【Connections】** 页面配置：

```json
{
  "id": "rqdata_cloud_feed",
  "gatewayId": "rqdata",
  "name": "RQData 米筐云端数据源",
  "config": {
    "username": "YOUR_RQDATA_USERNAME",
    "password": "YOUR_RQDATA_PASSWORD"
  }
}
```

---

## 4. 常见问题排错 (FAQ)

### Q1: 连接报错 `License expired or unauthorized`
- **解答**：检查账号有效期以及开通的市场权限（如期货基础版无法下载 A 股分钟级数据）。

---

## 5. 相关资源与官方链接

- **米筐官网**：[https://www.ricequant.com/](https://www.ricequant.com/)
- **vn.py 官方 RQData 驱动**：[https://github.com/vnpy/vnpy_rqdata](https://github.com/vnpy/vnpy_rqdata)

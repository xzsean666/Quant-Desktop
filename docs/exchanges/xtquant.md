# 迅投 QMT / XtQuant 极速行情与交易接入指南

**XtQuant** 是迅投 ThinkTrader 针对 MiniQmt 终端推出的轻量级 Python SDK 与数据服务，支持直接从券商本地交易端高速拉取行情缓存及执行交易指令。

---

## 1. 服务基本信息

| 属性 | 规格说明 |
| :--- | :--- |
| **网关驱动 ID** | `xt` |
| **开源接口包** | [`vnpy_xt`](https://github.com/vnpy/vnpy_xt) |
| **官方知识库** | [https://dict.thinktrader.net/](https://dict.thinktrader.net/) |
| **支持市场** | A股股票、沪深ETF、可转债、股指与商品期货、场内期权 |
| **运行模式** | 本地 MiniQmt 极简后台服务模式 |

---

## 2. 准备工作与账号获取
1. 联系支持 QMT 的券商（如国金证券、银河证券、华泰证券、国信证券等）开通 QMT 程序化交易权限。
2. 下载并安装券商版 QMT 客户端，登录界面勾选 **“独立交易模式 / 极简模式”**，启动 MiniQmt。

---

## 3. 在 Quant-Desktop 中的配置方法

在 Quant-Desktop 的 **【Connections】** 页面配置：

```json
{
  "id": "xtquant_local_gateway",
  "gatewayId": "xt",
  "name": "迅投 MiniQmt 本地直连",
  "config": {
    "token": "YOUR_XT_TOKEN",
    "path": "C:\\国金证券QMT交易端\\userdata_mini",
    "account_id": "YOUR_STOCK_ACCOUNT"
  }
}
```

---

## 4. 常见问题排错 (FAQ)

### Q1: 提示无法连接到 MiniQmt 本地路径？
- **解答**：确认 MiniQmt 客户端已启动且未退出；确认 `path` 路径指向了包含 `userdata_mini` 的有效安装目录。

---

## 5. 相关资源与官方链接

- **迅投官方知识库**：[https://dict.thinktrader.net/](https://dict.thinktrader.net/)
- **vn.py 官方 XtQuant 驱动**：[https://github.com/vnpy/vnpy_xt](https://github.com/vnpy/vnpy_xt)

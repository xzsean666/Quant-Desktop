# vn.py RPC 跨进程分布式集群服务接入指南

**RPC 服务网关 (`rpc`)** 允许 Quant-Desktop 将交易界面与远程服务器上的交易柜台解耦，实现多客户端同时连接单个柜台节点或分布式集群部署。

---

## 1. 服务架构

```mermaid
flowchart TD
    subgraph Client ["Quant-Desktop 桌面端 (客户端)"]
        UI["桌面操作台 / 策略管理"]
        RPC_Client["RPC Client 驱动"]
    end

    subgraph Host ["机房托管服务器 (服务端)"]
        RPC_Server["RPC Server 路由中心"]
        CTP_Engine["CTP / XTP 交易专线"]
    end

    RPC_Client -->|REQ: tcp://ip:20101 (主动请求: 下单/撤单/查询)| RPC_Server
    RPC_Server -->|SUB: tcp://ip:20102 (被动广播: 行情推送/委托回报)| RPC_Client
    RPC_Server <--> CTP_Engine
```

---

## 2. 服务基本信息

| 属性 | 规格说明 |
| :--- | :--- |
| **网关驱动 ID** | `rpc` |
| **开源接口包** | [`vnpy_rpcservice`](https://github.com/vnpy/vnpy_rpcservice) |
| **官方文档** | [https://www.vnpy.com/docs/cn/community/app/rpc_service.html](https://www.vnpy.com/docs/cn/community/app/rpc_service.html) |
| **默认请求端口** | `20101` (REQ 通道) |
| **默认广播端口** | `20102` (SUB 通道) |

---

## 3. 在 Quant-Desktop 中的配置方法

在 Quant-Desktop 的 **【Connections】** 页面配置：

```json
{
  "id": "rpc_cluster_node",
  "gatewayId": "rpc",
  "name": "机房托管 RPC 交易服务",
  "config": {
    "req_address": "tcp://192.168.1.100:20101",
    "sub_address": "tcp://192.168.1.100:20102"
  }
}
```

---

## 4. 相关资源与官方链接

- **vn.py 官方 RPC 模块**：[https://github.com/vnpy/vnpy_rpcservice](https://github.com/vnpy/vnpy_rpcservice)

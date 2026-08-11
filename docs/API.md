# Quant License Server API Contract

版本：v1
状态：MVP 契约草案

所有请求和响应使用 `application/json`，时间使用 UTC ISO-8601。每个响应都应包含或可追踪 `request_id`。

## 1. 错误格式

```json
{
  "error": {
    "code": "LICENSE_EXPIRED",
    "message": "License is expired",
    "request_id": "req_01J...",
    "details": {}
  }
}
```

`message` 面向调用方，不得包含 stack trace、数据库 SQL、secret、原始 key 或 fingerprint。

## 2. Desktop License API

### POST `/api/v1/license/activate`

Request：

```json
{
  "license_key": "QT-PRO-XXXX",
  "machine_fingerprint": "client-generated-value",
  "machine_name": "Trading PC",
  "platform": "win32",
  "app_version": "1.0.0"
}
```

成功 200：

```json
{
  "data": {
    "license_id": "LIC_xxx",
    "machine_id": "MAC_xxx",
    "product": "QUANT_DESKTOP",
    "plan": "PRO",
    "features": ["FEATURE_BACKTEST", "FEATURE_DATA_DOWNLOAD"],
    "signed_license": "eyJ...",
    "expires_at": "2027-08-11T00:00:00Z"
  },
  "request_id": "req_xxx"
}
```

失败：`401 INVALID_LICENSE_KEY`、`403 LICENSE_INACTIVE`、`409 MACHINE_LIMIT_REACHED`、`429 RATE_LIMITED`。

### POST `/api/v1/license/refresh`

Request：`license_key`、`machine_id`、`machine_fingerprint`、`app_version`。成功响应结构与 activate 相同，但不创建新机器。

### POST `/api/v1/license/heartbeat`

Request：`license_key`、`machine_id`、`machine_fingerprint`、`platform`、`app_version`。

成功 200：`{ data: { status, server_time, next_heartbeat_at }, request_id }`。Heartbeat 不返回签名许可证，也不因短暂故障吊销本地许可证。

### GET `/api/v1/license/status`

请求头：`X-License-Key`、`X-Machine-Id`、`X-Machine-Fingerprint`。不要把许可证 key 或 fingerprint 放入 URL query。返回当前 server 状态、过期时间、机器信息和 Feature 列表；绝不返回原始 key。

### POST `/api/v1/license/deactivate`

Request：`license_key`、`machine_id`、`machine_fingerprint`。只解绑当前机器。成功返回 `204 No Content`，失败使用统一错误格式。

## 3. Dataset API

### GET `/api/v1/datasets`

请求头：`X-License-Key`、`X-Machine-Id`、`X-Machine-Fingerprint`。只返回 `PUBLISHED` Dataset Version 的公开元数据，不返回 bucket credential。

### GET `/api/v1/datasets/:id`

请求头同上。返回 Dataset 及其可下载版本的 `id`、version、size、checksum、时间范围和状态。

### POST `/api/v1/data/download`

Request：

```json
{
  "license_key": "QT-PRO-XXXX",
  "machine_id": "MAC_xxx",
  "machine_fingerprint": "client-generated-value",
  "dataset_id": "DS_xxx",
  "version": "v3"
}
```

成功 200：

```json
{
  "data": {
    "download_id": "DL_xxx",
    "dataset_id": "DS_xxx",
    "version": "v3",
    "download_url": "https://temporary-url",
    "expires_in": 1800,
    "checksum_sha256": "..."
  },
  "request_id": "req_xxx"
}
```

失败：`401 INVALID_LICENSE_KEY`、`403 FEATURE_NOT_ENTITLED`、`404 DATASET_VERSION_NOT_FOUND`、`409 DATASET_VERSION_NOT_PUBLISHED`、`429 RATE_LIMITED`、`503 STORAGE_UNAVAILABLE`。

## 4. Software API

### GET `/api/v1/software/latest`

Query：`platform`、`architecture`、`current_version`。返回最高已发布版本：`version`、`mandatory`、`download_url`、`sha256`、`published_at`。

### GET `/api/v1/software/releases`

返回按发布时间倒序的已发布版本列表。管理后台使用独立 Admin API 管理 release。

## 5. Admin API 约定

管理 API 使用 `/api/v1/admin/*`，需要 server-side session cookie 和 RBAC。资源端点最少包括：

```text
POST   /api/v1/admin/auth/login
POST   /api/v1/admin/auth/logout
GET    /api/v1/admin/me
CRUD   /api/v1/admin/users
CRUD   /api/v1/admin/products
CRUD   /api/v1/admin/plans
CRUD   /api/v1/admin/features
CRUD   /api/v1/admin/licenses
POST   /api/v1/admin/licenses/:id/revoke
POST   /api/v1/admin/licenses/:id/suspend
POST   /api/v1/admin/licenses/:id/extend
POST   /api/v1/admin/licenses/:id/reset-machine
CRUD   /api/v1/admin/datasets
CRUD   /api/v1/admin/datasets/:id/versions
GET    /api/v1/admin/downloads
CRUD   /api/v1/admin/software/releases
```

实际字段和分页参数必须在对应任务实现前补充到本文件并配合 Zod schema 测试；没有契约不得先写 UI。

## 6. API 兼容规则

- v1 只增加可选字段，不删除或改变字段语义。
- 破坏性修改创建 v2 路径，不在 v1 中静默改变。
- 未知字段默认拒绝写请求，读取响应允许客户端忽略未知字段。
- 任何 mutation 的幂等语义和冲突条件必须在测试中覆盖。

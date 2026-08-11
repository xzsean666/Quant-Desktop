# Architecture Decision Records

## ADR-001：Server 只做 Control Plane

日期：2026-08-11

决策：Server 负责用户、授权、机器、目录、数据下载授权和软件版本；策略、回测、行情、订单和 PnL 留在 Desktop。

原因：降低服务端计算和交易风险，允许 Desktop 离线运行，并保持两个仓库独立。

替代方案：把回测/交易搬到 Server。放弃原因是成本高、边界模糊且会破坏 Desktop-first 设计。

## ADR-002：先使用模块化单体

日期：2026-08-11

决策：Next.js Web/API 与明确的 packages 组成一个部署单元，通过 ports/adapters 保持边界。

原因：空仓库和早期产品不需要微服务运维；模块边界足够清晰，未来仍可拆分。

替代方案：一开始拆成 License、Storage、Admin 多个服务。放弃原因是部署、鉴权和一致性复杂度过早增加。

## ADR-003：Plan 通过 Feature 关系授权

日期：2026-08-11

决策：使用 `plans`、`features`、`plan_features`，业务只检查 Feature code。

原因：套餐可配置，新增套餐不需要改代码，适合商业化演进。

替代方案：在代码中写 `if plan === PRO`。放弃原因是硬编码、难测且容易产生权限遗漏。

## ADR-004：Ed25519 JWS 支持离线许可证

日期：2026-08-11

决策：Server 使用 Ed25519 private key 签发 compact JWS；Desktop 只内置 public key。

原因：非对称密钥使 Desktop 可以本地验证而不能伪造许可证，payload 可包含机器和 Feature 快照。

替代方案：共享 HMAC secret。放弃原因是 secret 必须进入 Desktop，逆向后可伪造许可证。

## ADR-005：License key 和 machine fingerprint 只保存 hash

日期：2026-08-11

决策：License key 使用随机高熵值并用 server-side pepper 的 HMAC-SHA-256 保存；fingerprint 同样 server-side hash，数据库只保存 hash/prefix。可读 prefix 仅用于展示，不参与授权。

原因：数据库泄露时降低凭证和硬件信息暴露；不保存不必要原始硬件数据。

替代方案：加密保存原文。放弃原因是仍需密钥管理和读取面，key 验证并不需要原文。

## ADR-006：S3 只通过短时 presigned URL 暴露对象

日期：2026-08-11

决策：Server 验证授权后用 server-only AWS SDK 生成 <=1800 秒 GET URL；Desktop 直接下载。

原因：Server 不成为带宽代理，Desktop 不接触长期 AWS credential。

替代方案：Server 代理文件流或给 STS credential。放弃原因是代理成本高，临时 credential 权限面更大。

## ADR-007：Dataset Version 发布后不可变

日期：2026-08-11

决策：Dataset Version 的 object key、checksum、大小和时间范围发布后不可修改；修订创建新版本。

原因：回测需要可复现，审计可以精确指出使用的数据。

替代方案：覆盖同一版本对象。放弃原因是历史回测无法复现。

## ADR-008：管理员使用可撤销的服务端会话

日期：2026-08-11

决策：登录后使用随机 opaque token，数据库保存 token hash 和过期/撤销状态，浏览器使用 HttpOnly、Secure、SameSite cookie。

原因：管理员会话可以立即撤销和审计，不把长期 JWT 放入浏览器。

替代方案：无状态 JWT。放弃原因是撤销和轮换更复杂。

## ADR-009：Redis 限流作为后期可插拔能力

日期：2026-08-11

决策：代码通过 RateLimit port；本地可用受限的 development adapter，生产多实例必须使用 Redis adapter。

原因：不让早期开发阻塞在 Redis 运维，同时保留生产所需的一致限流边界。

替代方案：永久使用进程内 Map。放弃原因是多实例下可绕过且内存不可控。

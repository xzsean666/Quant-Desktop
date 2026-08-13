# Windows 发布与人工验收清单

这份清单用于人工验收低级模型的结果。所有项目都要记录实际命令、机器信息、构建 commit、runtime manifest 和结果；不能用“本地看起来能启动”替代。

## 1. 构建可追踪性

- [ ] app version、git commit、Electron/Next/Node 版本已记录。
- [ ] Python、vn.py、gateway package、engine protocol 和 VC++ policy 已记录。
- [ ] runtime manifest 含架构和文件 SHA-256；构建输出没有构建机绝对路径。
- [ ] wheel、native DLL、Qt/plugin 和第三方许可证清单可追溯。
- [ ] unsigned/internal build 与 release signed build 有明确标记。

## 2. Clean Windows VM

- [ ] Windows 11 x64，普通用户权限，记录系统版本和架构。
- [ ] 删除或隔离全局 Python、Node.js、pnpm、Git、Visual Studio 和仓库目录，但保留安装包内置 Python/vn.py runtime。
- [ ] 断网安装启动 `DEMO_VNPY`，确认 vn.py engine、`vnpy_paperaccount` 和 `LocalFixtureGateway` 可运行；不要求 TTS/SimNow 网络账号。
- [ ] 安装路径包含空格和非 ASCII 字符时仍能启动。
- [ ] 用户数据写入 `%LOCALAPPDATA%/QuantDesktop`，安装目录不产生可变数据库或 secret。
- [ ] 卸载不会误删用户明确保留的数据；行为有提示并记录。

## 3. vn.py Demo offline

- [ ] `DEMO_VNPY` 启动内置 vn.py engine、官方 `vnpy_paperaccount` 和明确的 `LocalFixtureGateway`，不读取 Live Credential Manager secret、不发起网络连接。
- [ ] 同一个 vn.py strategy artifact 在 Demo 中可运行，订单/成交、PnL 和动作日志来自 vn.py 事件且可重复。
- [ ] Demo 数据带 `mode=DEMO`，不会出现在 Live 查询和导出中。
- [ ] Demo reset 不影响 Live store。
- [ ] Python/vn.py runtime 缺失或 hash 错误时显示明确不可用，不降级到 TypeScript 撮合或策略执行。

## 4. vn.py 回测

- [ ] `BACKTEST_VNPY` 使用内置 `vnpy_ctabacktester`/回测引擎和同一策略 artifact。
- [ ] 回测数据源、交易所/合约 metadata、手续费、滑点、乘数、时区和 mapping 版本可追踪。
- [ ] 交易明细、统计指标、PnL 和导出由 vn.py engine 返回；UI 不重复计算或修改权威结果。
- [ ] 相同 runtime、策略 hash、数据集 hash 和参数可复现同一结果。

## 5. Runtime health

- [ ] 启动 health 返回 runtime_id、Python/vn.py/gateway 版本、协议版本和 capability。
- [ ] 从两个不同安装路径启动 engine，均不依赖构建机路径。
- [ ] 缺 `.pyd/.dll`、VC++ runtime、架构或文件时显示组件、错误码、修复建议。
- [ ] runtime/native files 位于 ASAR 外且安装目录只读。
- [ ] engine stdout/stderr 和 crash report 不含 secret、完整账号、token 或命令行原文。

## 6. vn.py Live mock/仿真 gateway（非离线 Demo）

- [ ] Live 二次确认包含 mode、connection name、vn.py gateway、environment、endpoint 和风险说明。
- [ ] gateway manifest 来源于 vn.py engine 探测；字段与实际 `connect()` 签名一致，不是 UI 猜测。
- [ ] `DEMO_VNPY`/`BACKTEST_VNPY`/`LIVE_VNPY` 的 gateway 配置、endpoint、symbol mapping、exchange、合约乘数和 secret_ref 相互隔离；所有柜台连接均由 vn.py gateway 驱动。
- [ ] `DEMO_VNPY/PAPER_LOCAL` 断网可运行；`DEMO_VNPY/GATEWAY_SIM` 只有在实际 vn.py 仿真 gateway、仿真账号和 endpoint 已验证时才标记可用。
- [ ] connect、四个子通道状态、subscribe、account、order/cancel、trade event、disconnect 通过。
- [ ] `client_request_id` 重复提交不产生第二个真实/模拟订单。
- [ ] 断线后禁止新下单；重启默认 `DISCONNECTED`，不会自动恢复下单。
- [ ] 策略启动前有 AST/risk validator 结果、strategy_id/run_id 和参数 hash。
- [ ] 未验证 gateway 显示 `UNVERIFIED`，不能被 UI 误标为 supported。

## 7. Installer、签名、升级

- [ ] NSIS `.exe` 在 clean VM 安装并创建快捷方式/卸载项。
- [ ] 缺 VC++ runtime 时按既定策略修复或给明确错误；架构匹配。
- [ ] setup、app、engine 和更新 manifest 的签名/校验结果可验证。
- [ ] 升级前下载到临时目录，校验后原子切换，不覆盖 userData。
- [ ] 新版本 health/readiness 或 Demo smoke 失败时自动回滚上一版本。
- [ ] 断网、篡改包、协议不兼容、磁盘空间不足都有可恢复错误。

## 8. 安全审计

- [ ] grep/自动扫描日志、snapshot、环境转储、命令行和 crash artifacts。
- [ ] 不出现 API key、secret、密码、证书内容、session token、机器 fingerprint、完整账户号和 presigned URL。
- [ ] renderer 没有任意 IPC channel、Node integration 或 shell 执行能力。
- [ ] engine 不监听公网地址；若使用 named pipe，有随机 token 和 ACL。
- [ ] 策略路径不能穿越；安装目录和 runtime 不能被用户策略覆盖。

## 9. 发布门禁

- [ ] `pnpm lint`、`pnpm typecheck`、相关 unit/integration/e2e 实际通过。
- [ ] Windows-only installer/native/clean VM 测试实际通过或明确阻断发布。
- [ ] 失败项、未验证项、支持范围和回滚步骤写入 release report。
- [ ] `docs/NEXT_SESSION.md` 更新了完成任务、下一任务、风险和未知问题。

# Windows Desktop Packaging Upgrade

版本：0.1
日期：2026-08-12
状态：实施前设计文档；本次交付只新增文档，不修改代码

## 目标

把当前 Quant Desktop 的 Next.js/React 交易工作区升级为 Windows 安装包。用户安装一个签名的 `.exe` 后，可以：

- 在没有全局 Python、pnpm 或开发工具的电脑上启动 UI。
- 进入由内置 Python/vn.py engine 驱动的 `DEMO_VNPY`，使用官方 `vnpy_paperaccount` 和 `LocalFixtureGateway` 在无网络环境运行策略。
- 使用同一个 vn.py engine 运行回测；回测数据、策略生命周期、订单语义、成交和 PnL 口径不在 TypeScript 中另实现一份。
- 在明确的 Live 流程中，由同一个本地 Python/vn.py engine 加载策略并连接已验证的真实 gateway。
- 查看运行时、gateway、策略和安装包诊断信息，而不是看到一个无原因的启动失败。
- 在升级失败时回到上一份可启动版本；用户数据、secret 和运行时资源互相隔离。

## 结论摘要

推荐第一阶段采用：

```text
Electron 主进程
  -> 启动 Next.js standalone 本地服务
  -> 创建 BrowserWindow + 最小 preload IPC
  -> 启动 Python/vn.py engine sidecar
  -> 通过版本化 JSONL stdio IPC 传递命令和事件

NSIS 安装包
  -> Electron/Next 资源
  -> resources/python-runtime-win-x64/（不进入 ASAR）
  -> resources/engine/（不进入 ASAR）
  -> VC++ 运行库前置检查或安装
```

Electron 是本仓库的低迁移风险方案：现有 UI、Node 工具链和 Next.js 服务端能力可以继续使用。Tauri 作为后续评估选项记录在 [05-RESEARCH.md](./05-RESEARCH.md)，不进入本阶段实现。无论桌面壳选择什么，vn.py engine 都是唯一的交易、策略和回测执行内核。

## 当前仓库基线

以实际文件和现有 `docs/desktop-upgrade` 为实现基线，当前观察到：

| 项目 | 当前状态 | 对本升级的含义 |
| --- | --- | --- |
| UI | `apps/web`，Next.js 15、React 19、TypeScript | 需要本地生产 server + Electron host；不能直接假设静态导出 |
| 工作区 | 已有 connections、market、trade、strategies、account、pnl、logs 页面 | 迁移时保持路由和状态展示；交易语义改由 vn.py engine 事件驱动 |
| 交易层 | `packages/trading` 已有 domain、ports、Demo adapter 和 CTP adapter | 这些是迁移适配边界；最终交易语义必须由内置 vn.py engine 提供 |
| 策略 | 已有 AST 校验、参数提取和生成；现有 TS Demo/回测属于迁移前实现 | 所有 Demo、回测和 Live 策略都必须进入 vn.py engine；AST 校验是安全门，不是第二个执行引擎 |
| Python | 仓库未发现可发布的 Python runtime、wheelhouse 或 vn.py 安装清单 | 必须新增可复现的 Windows runtime 构建流水线 |
| 桌面壳 | 未发现 Electron/Tauri 配置或 installer target | 必须先建立 host、资源布局和 Windows 构建入口 |
| 安装升级 | 未发现 Windows installer、签名和回滚流程 | 必须把安装、升级、卸载、诊断和恢复作为验收内容 |

`Agent.md` 中“仓库没有既有代码”的起点描述与实际仓库不一致。本目录不删除或重置现有代码；实现模型必须以实际源文件、现有测试和 `docs/desktop-upgrade` 为准，并保留 License Server 边界。

## 阅读顺序

1. [01-UPGRADE-SPEC.md](./01-UPGRADE-SPEC.md)：目标、边界、架构、运行时和验收标准。
2. [02-TASK-BREAKDOWN.md](./02-TASK-BREAKDOWN.md)：交给低级模型的一次一任务清单。
3. [../desktop-upgrade/06-GEMINI-FLASH-3.6-PROMPT.md](../desktop-upgrade/06-GEMINI-FLASH-3.6-PROMPT.md)：唯一的 Gemini Flash 3.6 执行提示词模板。本目录不再维护第二份 prompt。
4. [04-RELEASE-CHECKLIST.md](./04-RELEASE-CHECKLIST.md)：人工验收、Windows clean VM 和发布门禁。
5. [05-RESEARCH.md](./05-RESEARCH.md)：官方来源、方案比较、风险和未决问题。

## 明确不在本阶段

- 不把 License Server 改成交易执行服务。
- 不把 API key、账户密码、订单、成交、持仓、策略参数或 PnL 上传到 License Server。
- 不同时支持多个 active gateway；MVP 仍是一个 active connection。
- 不把所有 gateway 宣称为已支持；每个 gateway 必须有版本、字段和真实/仿真验收记录。
- 不允许为每个 gateway 在 UI 中手写一套互不一致的配置表单；配置必须由 vn.py gateway manifest/schema 驱动。
- 不允许 TypeScript、Electron 或 Next.js 自己撮合订单、计算策略交易语义或执行回测；它们只能转发 vn.py 命令并展示 vn.py 事件。
- “唯一引擎”是硬约束：CTP、TTS、XTP、IB 等只能作为 vn.py gateway，由 vn.py engine 调用；vn.py datafeed/database 只能提供行情或历史数据。不得引入 Backtrader、Zipline、QuantConnect、自研撮合器或任何其他外部交易/回测执行引擎。
- 不把 Python runtime、策略文件或 secret 写入 Electron ASAR、前端 bundle、普通日志或崩溃报告。
- 不在没有 Windows runner 或 clean VM 证据时宣称“Windows 安装包可用”。

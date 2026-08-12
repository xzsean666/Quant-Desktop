# Quant Desktop 交易终端升级文档

版本：0.1（产品与实现基线）  
日期：2026-08-12  
状态：待产品确认，未修改代码

## 目的

这组文档描述 Quant Desktop 从现有前端原型升级为本地优先的量化交易客户端：

- 增加完全隔离的 Demo 模式，供前端调试、策略联调和交易流程演示。
- 以 vn.py gateway 为交易所/柜台适配边界，统一连接页和交易工作区。
- MVP 每个客户端只允许一个已配置交易账户/交易所连接，后续再扩展多账户。
- 展示行情、K 线、账户、订单、成交、策略 PnL 和动作日志。
- API 凭据只保存在用户本机，客户端不把凭据上传到 Quant License Server。

## 阅读顺序

1. [01-UPGRADE-SPEC.md](./01-UPGRADE-SPEC.md)：产品范围、模式、数据边界和验收标准。
2. [02-UI-SPEC.md](./02-UI-SPEC.md)：页面信息架构、交互和视觉约束。
3. [03-INTEGRATION-MATRIX.md](./03-INTEGRATION-MATRIX.md)：vn.py gateway、能力矩阵和连接字段。
4. [04-DATA-PNL-LOGS.md](./04-DATA-PNL-LOGS.md)：行情、账户、PnL、事件日志的数据方案。
5. [05-TASKS.md](./05-TASKS.md)：给低级模型执行的细粒度任务清单。
6. [06-GEMINI-FLASH-3.6-PROMPT.md](./06-GEMINI-FLASH-3.6-PROMPT.md)：交给 Gemini Flash 3.6 的任务 prompt。
7. [07-RESEARCH.md](./07-RESEARCH.md)：外部调研、来源和未决问题。

## 与现有仓库的边界

当前仓库已有文档和代码属于 Quant License Server。仓库规则明确 Server 不执行策略、回测、行情处理、订单、交易账户或 PnL。本目录只定义 Desktop 客户端升级，不改变该边界，也不修改现有代码、API 或迁移。

实现时，Desktop 只使用现有 License API 做授权和软件更新；交易连接、行情、订单、账户和策略运行都在本地 Desktop/vn.py 进程内完成。任何需要修改 License Server 的需求必须另开 ADR 和任务。

## 来源约束

- vn.py 支持列表以官方仓库在实现开始前的版本和实际安装包为准；当前基线见 `07-RESEARCH.md`。
- Stitch 设计稿作为视觉参考，不作为业务需求的唯一来源；当前抓取环境无法读取其具体画面，因此不可凭链接臆测组件或字段。
- TradingView Account Manager、Sierra Chart 等成熟产品只用于提取可验证的交互模式，不复制其品牌、代码或视觉资产。


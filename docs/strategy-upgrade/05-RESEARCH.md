# 策略模块调研与来源

调研日期：2026-08-12  
用途：为策略导入、Python 验证、回测、Demo 和可视化生成器提供可复核的技术依据。外部版本和支持列表在实现前必须重新核对。

## 1. Python 官方能力

### 1.1 AST 解析

Python 官方 `ast` 文档说明，`ast.parse`/`PyCF_ONLY_AST` 可以把源代码转换为抽象语法树，树节点可用于处理语法结构。它适合做无执行的语法、类、函数、装饰器和 import 摘要；它不是安全执行环境，也不能判断运行时动态行为。

来源：[Python `ast` 官方文档](https://docs.python.org/3/library/ast.html)

结论：PREVIEW 使用 AST；不能为生成/导入策略直接调用 `compile(...); exec(...)`。

### 1.2 importlib

官方 `importlib` 文档提供 `find_spec`、`spec_from_file_location`、`module_from_spec` 和 `exec_module` 等导入机制，也明确提示从文件路径导入只是近似 import，重载会重新执行模块顶层代码，且不适合把用户模块当作无副作用读取。

来源：[Python `importlib` 官方文档](https://docs.python.org/3/library/importlib.html)

结论：import probe 必须放到一次性子进程；PREVIEW 不能通过 importlib 获取元数据。

### 1.3 subprocess 与超时

官方 `subprocess.run` 文档支持参数数组、`shell=False`、明确 `cwd/env`、捕获 stdout/stderr 和 `timeout`。超时时 Python 会杀死并等待子进程，再抛出 `TimeoutExpired`；进程创建本身在部分平台不能被 timeout 立即打断。

来源：[Python `subprocess` 官方文档](https://docs.python.org/3/library/subprocess.html)

结论：runner 要设置 wall timeout，并管理进程组/子孙进程；不能把 timeout 当成全部隔离。

### 1.4 资源限制

官方 `resource` 文档提供 Unix 上的 `setrlimit`，可限制 CPU、地址空间、文件大小、进程数、文件描述符等；模块标注为 Unix 能力，不适用于所有平台。

来源：[Python `resource` 官方文档](https://docs.python.org/3/library/resource.html)

结论：Unix 可将 rlimit 作为一层；Windows 和不支持平台必须使用 OS sandbox 或阻断，不可假设跨平台一致。

### 1.5 虚拟环境

Python 文档说明 `venv` 可为不同应用创建隔离环境，但激活环境不会清除 `PYTHONPATH`，官方建议显式清理。因此 runner 必须固定 `env`、import root 和依赖集，不能只创建 venv 就声称隔离。

来源：[Python 虚拟环境文档](https://docs.python.org/3/tutorial/venv.html)

结论：每个策略 run 使用审核依赖环境，关闭用户全局 site-packages 和 pytest 插件自动加载。

## 2. pytest 测试发现

pytest 官方文档说明：默认递归发现 `test_*.py` 或 `*_test.py`，收集 `test` 前缀函数/方法及 `Test` 类；可以用 `--collect-only` 查看收集树、`--ignore`/`--deselect` 控制范围，配置 `testpaths`、`python_files`、`python_classes`、`python_functions`。

来源：[pytest 官方首页](https://docs.pytest.org/en/stable/)、[测试发现规则](https://docs.pytest.org/en/stable/explanation/goodpractices.html)、[收集配置](https://docs.pytest.org/en/stable/example/pythoncollection.html)

结论：策略验证先收集再运行；测试文件必须在隔离工作区，plugin 自动加载关闭，结果区分未发现测试、跳过、失败和超时。

## 3. vn.py / VeighNa 策略能力

### 3.1 CTA 策略模块

VeighNa 官方 CTA 文档说明，策略文件放在运行目录的 strategies 中；策略类通常继承 `CtaTemplate`，通过 `author`、`parameters`、`variables` 暴露参数和运行变量；UI 使用参数的名称和默认类型，支持 `str/int/float/bool` 等基础类型。文档示例包含 Bollinger、CCI、ATR 等参数和生命周期。

来源：[VeighNa CtaStrategy 官方文档](https://www.vnpy.com/docs/cn/community/app/cta_strategy.html)

结论：生成器首版应对齐 `parameters`/`variables` 和基础类型，不把任意复杂对象放进 UI 参数；参数 schema 需要补充范围、依赖和风险，因为框架原生文档主要描述类型而非生产风险。

### 3.2 官方模块边界

VeighNa 官方仓库区分 `cta_strategy`、`cta_backtester`、`portfolio_strategy`、`algo_trading`、RQData/XtQuant 等模块。策略引擎、回测、数据服务和交易 gateway 不是同一能力，不能在 UI 中用一个“策略导入”开关代替 capability 检查。

来源：[vn.py 官方仓库说明](https://github.com/vnpy/vnpy)、[vnpy_ctastrategy 仓库](https://github.com/vnpy/vnpy_ctastrategy)

结论：策略 adapter、backtest datafeed 和 gateway adapter 分层；每个版本和 gateway 在实现前做 probe。

### 3.3 指标参数来源

VeighNa 指标文档列出了 SMA、EMA、KAMA、WMA、APO、CMO、MOM、PPO、ROC 等常见函数及 period/matype 参数；官方 CTA 示例还使用 `boll_window`、`boll_dev`、`cci_window`、`atr_window`、`sl_multiplier`、`fixed_size`。

来源：[VeighNa 指标函数文档](https://www.vnpy.com/docs/cn/elite/strategy/elite_function.html)、[CtaStrategy 参数说明](https://www.vnpy.com/docs/cn/community/app/cta_strategy.html)

结论：参数目录优先选可解释、可测试、常见的窗口/倍数/仓位/成本字段，不从互联网随意拼出“最佳参数”。

## 4. 参数与策略设计原则

以下为工程推论，不是任何平台对收益的保证：

1. `fast_window < slow_window`、`atr_window <= warmup_bars`、数量满足 instrument tick/min volume 等跨字段约束必须由 schema 强制，而不是仅靠 UI slider。
2. Donchian/Dual Thrust 计算必须排除当前未确认 bar，信号与执行时点要写进结果，避免 look-ahead bias。
3. 回测结果必须绑定 Dataset Version、checksum、timezone、复权、手续费、滑点、乘数、初始资金和 engine version；换任一项即是新的实验。
4. 生成器只允许白名单模板和 JSON 参数，使用确定性 renderer；参数变化生成新源码 hash，而不是在已有 Live 实例中热修改。
5. 网格和无止损策略的尾部风险、跳空、断线、撤单竞态高于普通趋势模板，默认不允许直接 Live。
6. 回测最优不等于生产稳健；需要样本外/走步验证、成本敏感性、回撤/频率/连续亏损门禁和 Demo smoke。

## 5. 未决问题（实现前必须确认）

- 锁定支持的 Python 版本、vn.py/vnpy_ctastrategy 版本和可安装依赖清单。
- Windows 的 OS sandbox 选型（受限作业、容器、AppContainer 或企业安全产品）和最低能力探测。
- Desktop 是否允许用户安装第三方策略依赖；默认只允许审核清单，不在线 pip install。
- 生产策略的最大回撤、单笔风险、日亏损、订单频率和账户权限阈值。
- 现货、期货、期权的持仓、保证金、开平、今昨仓和交易日历适配范围。
- 多文件策略包、参数自动优化、云端同步和断线恢复是否进入后续版本；本文档默认不在 MVP。

## 6. 不能得出的结论

- AST 或静态扫描不能证明任意 Python 安全。
- venv 不能阻止网络、文件系统或资源滥用。
- pytest 通过不能证明交易策略无未来函数、无过拟合或适合 Live。
- vn.py 文档中的示例参数不是本产品或任何品种的最佳参数。
- 回测收益、Sharpe、胜率不能构成投资建议或实盘承诺。

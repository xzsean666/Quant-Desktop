import { ValidationIssue } from './strategy-contracts';

export interface StaticRiskRule {
  code: string;
  name: string;
  severity: 'BLOCK' | 'WARNING' | 'ERROR' | 'INFO';
  description: string;
  pattern: RegExp;
  remediation: string;
}

export const STATIC_RISK_RULES: StaticRiskRule[] = [
  {
    code: 'RISK_EVAL_EXEC',
    name: '动态代码执行',
    severity: 'BLOCK',
    description: '禁止使用 eval(), exec(), compile() 等动态执行任意 Python 代码的函数',
    pattern: /\b(eval|exec|compile)\s*\(/,
    remediation: '移除动态执行代码逻辑，改用确定性的静态算法实现',
  },
  {
    code: 'RISK_SHELL_SUBPROCESS',
    name: 'Shell与子进程调用',
    severity: 'BLOCK',
    description: '禁止调用 os.system, subprocess, posix_spawn, pty, commands 等系统进程与 Shell 命令',
    pattern: /\b(subprocess\.|os\.system|os\.popen|os\.spawn|pty\.|commands\.)/,
    remediation: '策略所有计算均应在内存或通过标准交易 Context 接口完成，禁止调用外部子进程',
  },
  {
    code: 'RISK_DYNAMIC_IMPORT',
    name: '动态模块导入',
    severity: 'BLOCK',
    description: '禁止使用 importlib, __import__ 或动态路径加载未经审核的第三方模块',
    pattern: /\b(__import__|importlib\.|pkgutil\.)/,
    remediation: '在策略文件头部使用显式的静态 import 声明审核通过的依赖包',
  },
  {
    code: 'RISK_SERIALIZATION',
    name: '不安全序列化',
    severity: 'BLOCK',
    description: '禁止使用 pickle, marshal, shelve 反序列化任意对象（存在任意代码执行漏洞风险）',
    pattern: /\b(pickle\.|marshal\.|shelve\.)/,
    remediation: '使用标准 JSON 或纯数据结构保存与传递参数',
  },
  {
    code: 'RISK_NETWORK_ACCESS',
    name: '非授权网络连接',
    severity: 'BLOCK',
    description: '禁止策略直接调用 socket, urllib, requests, aiohttp, httpx, ftplib 发起网络请求',
    pattern: /\b(socket\.|urllib\.|requests\.|aiohttp\.|httpx\.|ftplib\.|http\.client)/,
    remediation: '行情与委托必须由 Quant Desktop 撮合引擎或官方 Gateway 分发，策略本身必须处于无网络隔离沙箱',
  },
  {
    code: 'RISK_SECRET_ENV',
    name: '读取系统敏感环境变量',
    severity: 'BLOCK',
    description: '禁止策略直接读取 os.environ, os.getenv 或 .env 文件中的系统/密钥环境变量',
    pattern: /\b(os\.environ|os\.getenv|dotenv)/,
    remediation: '所需参数必须通过 StrategyRun.params 或策略参数面板配置注入，禁止窃取系统敏感凭证',
  },
  {
    code: 'RISK_FILE_ESCAPE',
    name: '工作区外文件写入或系统文件删除',
    severity: 'BLOCK',
    description: '禁止写绝对路径根目录文件、删除系统文件 (os.remove, shutil.rmtree, open("/etc", "w"))',
    pattern: /\b(os\.remove|shutil\.rmtree|os\.rmdir|open\s*\(\s*['"]\/(?:etc|bin|usr|var|root|Windows|Program Files))/i,
    remediation: '策略仅能读取分配的临时 Dataset 只读副本，禁止写入系统敏感目录',
  },
  {
    code: 'RISK_NATIVE_CTYPES',
    name: '原生 C/C++ 内存绑定',
    severity: 'BLOCK',
    description: '禁止调用 ctypes, cffi 等操作原生指针和宿主内存的模块',
    pattern: /\b(ctypes|cffi)\b/,
    remediation: '仅使用标准 Python 语法或纯数据计算库',
  },
  {
    code: 'RISK_INFINITE_LOOP',
    name: '无退出条件的死循环隐患',
    severity: 'WARNING',
    description: '检测到 `while True:` 且未显式包含 sleep 或 break，可能导致 runner CPU 跑满并被超时强杀',
    pattern: /while\s+True\s*:/,
    remediation: 'CTA 策略应由 on_bar / on_tick 事件驱动，避免在事件回调中编写阻塞性 while 循环',
  },
  {
    code: 'RISK_NO_STOP',
    name: '缺少止损风控逻辑',
    severity: 'WARNING',
    description: '策略参数或代码中未发现 stop_loss / atr_stop / trailing_stop 相关保护',
    pattern: /(?:stop_mode\s*=\s*['"]NONE['"]|stop_loss_percent\s*=\s*0|stop_multiplier\s*=\s*0)/,
    remediation: '建议配置保护性止损（如 ATR 止损或固定百分比止损），以防极端行情单笔亏损过大',
  },
  {
    code: 'RISK_NO_WARMUP',
    name: '缺少数据预热 (warmup) 校验',
    severity: 'WARNING',
    description: '未在 on_bar / on_init 中发现对 warmup_bars 或 self.trading 状态的检查，早期 bar 计算可能出现 NaN 假信号',
    pattern: /def\s+on_bar\s*\([^)]*\):(?![^]*?(?:trading|warmup_bars|inited))/,
    remediation: '在 on_bar 开头加入 `if not self.trading: return` 或预热 bar 数量计数器',
  },
];

export function runStaticRiskAnalysis(sourceText: string): ValidationIssue[] {
  const issues: ValidationIssue[] = [];
  const lines = sourceText.split('\n');

  // Check per-line for line-specific rules
  lines.forEach((line, idx) => {
    const lineNum = idx + 1;
    // Skip full line comments
    if (line.trim().startsWith('#')) return;

    for (const rule of STATIC_RISK_RULES) {
      if (['RISK_NO_STOP', 'RISK_NO_WARMUP'].includes(rule.code)) continue; // Multiline / semantic
      if (rule.pattern.test(line)) {
        issues.push({
          code: rule.code,
          severity: rule.severity,
          location: { line: lineNum },
          message: `${rule.name}: ${rule.description}`,
          remediation: rule.remediation,
        });
      }
    }
  });

  // Check whole-file semantic rules
  for (const rule of STATIC_RISK_RULES) {
    if (['RISK_NO_STOP', 'RISK_NO_WARMUP'].includes(rule.code)) {
      if (rule.pattern.test(sourceText)) {
        issues.push({
          code: rule.code,
          severity: rule.severity,
          message: `${rule.name}: ${rule.description}`,
          remediation: rule.remediation,
        });
      }
    }
  }

  return issues;
}

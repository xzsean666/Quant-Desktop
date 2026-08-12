import { ValidationIssue } from './strategy-contracts';

export type ParameterGroup = 'signal' | 'filter' | 'risk' | 'execution' | 'data' | 'backtest';

export interface ParameterDef {
  key: string;
  name_cn: string;
  group: ParameterGroup;
  type: 'int' | 'float' | 'string' | 'boolean' | 'enum';
  default_value: unknown;
  options?: Array<{ label: string; value: string }>;
  min?: number;
  max?: number;
  step?: number;
  unit?: string;
  description: string;
  source_indicator?: string;
  risk_level: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
}

export interface StrategyTemplateManifest {
  template_id: string;
  name: string;
  author: string;
  description: string;
  version: string;
  is_live_allowed_by_default: boolean;
  default_symbol: string;
  parameters: ParameterDef[];
}

export const COMMON_PARAMETERS: ParameterDef[] = [
  {
    key: 'symbol',
    name_cn: '交易标的代码',
    group: 'data',
    type: 'string',
    default_value: 'IF2406.CFFEX',
    description: '交易品种合约代码，需符合品种规范与交易网关支持列表',
    risk_level: 'MEDIUM',
  },
  {
    key: 'bar_interval',
    name_cn: 'K线信号周期',
    group: 'data',
    type: 'enum',
    default_value: '5m',
    options: [
      { label: '1 分钟 (1m)', value: '1m' },
      { label: '5 分钟 (5m)', value: '5m' },
      { label: '15 分钟 (15m)', value: '15m' },
      { label: '30 分钟 (30m)', value: '30m' },
      { label: '1 小时 (1h)', value: '1h' },
      { label: '日线 (1d)', value: '1d' },
    ],
    description: '策略指标与信号生成的行情聚合周期',
    risk_level: 'LOW',
  },
  {
    key: 'warmup_bars',
    name_cn: '历史预热 Bar 数',
    group: 'data',
    type: 'int',
    default_value: 100,
    min: 10,
    max: 5000,
    unit: '根',
    description: '策略初始化指标所需历史数据根数，必须 >= 最长均线/ATR 窗口',
    risk_level: 'MEDIUM',
  },
  {
    key: 'session_start',
    name_cn: '允许开仓起始时间',
    group: 'filter',
    type: 'string',
    default_value: '09:35',
    description: '本地市场允许新开仓的时刻 (HH:MM)，开盘前 5 分钟避开集合竞价波动',
    risk_level: 'LOW',
  },
  {
    key: 'session_end',
    name_cn: '禁止开仓截止时间',
    group: 'filter',
    type: 'string',
    default_value: '14:55',
    description: '本地市场停止新开仓的时刻 (HH:MM)，收盘前预留平仓和撤单时间',
    risk_level: 'LOW',
  },
  {
    key: 'enable_long',
    name_cn: '启用多头信号',
    group: 'signal',
    type: 'boolean',
    default_value: true,
    description: '是否允许生成买入做多信号',
    risk_level: 'LOW',
  },
  {
    key: 'enable_short',
    name_cn: '启用空头信号',
    group: 'signal',
    type: 'boolean',
    default_value: false,
    description: '是否允许生成卖出做空信号（现货/股票品种需保持关闭）',
    risk_level: 'HIGH',
  },
  {
    key: 'fixed_size',
    name_cn: '固定下单手数/数量',
    group: 'risk',
    type: 'int',
    default_value: 1,
    min: 1,
    max: 1000000,
    unit: '手/股',
    description: '每次触发开仓时的下单手数，必须满足品种最小下单单位',
    risk_level: 'MEDIUM',
  },
  {
    key: 'max_position',
    name_cn: '策略最大净持仓',
    group: 'risk',
    type: 'int',
    default_value: 5,
    min: 0,
    max: 1000000,
    unit: '手/股',
    description: '策略单向累计持仓硬上限，超过时禁止新开仓',
    risk_level: 'HIGH',
  },
  {
    key: 'slippage_ticks',
    name_cn: '模拟滑点 Tick 数',
    group: 'backtest',
    type: 'float',
    default_value: 1.0,
    min: 0.0,
    max: 100.0,
    step: 0.5,
    unit: 'Tick',
    description: '回测与模拟撮合时每笔成交劣后滑点',
    risk_level: 'LOW',
  },
  {
    key: 'commission_rate',
    name_cn: '手续费率',
    group: 'backtest',
    type: 'float',
    default_value: 0.0003,
    min: 0.0,
    max: 0.05,
    step: 0.0001,
    description: '成交金额比例手续费，例如 0.0003 即万分之三',
    risk_level: 'LOW',
  },
  {
    key: 'cancel_on_stop',
    name_cn: '停止策略时撤单',
    group: 'execution',
    type: 'boolean',
    default_value: true,
    description: '策略主动停止或异常退出时，是否自动撤销当前策略所有挂单',
    risk_level: 'CRITICAL',
  },
];

export const TEMPLATE_MANIFESTS: Record<string, StrategyTemplateManifest> = {
  dual_thrust_ema_atr: {
    template_id: 'dual_thrust_ema_atr',
    name: 'Dual Thrust 趋势突破 + EMA 过滤 + ATR 风控',
    author: 'Quant Desktop Master',
    description: '基于上一窗口价格区间构建非对称上下轨突破，结合 EMA 趋势过滤与 ATR 保护性止损',
    version: '1.0.0',
    is_live_allowed_by_default: true,
    default_symbol: 'IF2406.CFFEX',
    parameters: [
      ...COMMON_PARAMETERS,
      {
        key: 'lookback_window',
        name_cn: 'Dual Thrust 通道回溯长度',
        group: 'signal',
        type: 'int',
        default_value: 20,
        min: 2,
        max: 1000,
        unit: '根',
        description: '计算 Range = max(HH-LC, HC-LL) 的历史 Bar 数（严格排除当前未收盘 Bar）',
        source_indicator: 'Dual Thrust Channel',
        risk_level: 'MEDIUM',
      },
      {
        key: 'k1',
        name_cn: '上轨乘数 K1',
        group: 'signal',
        type: 'float',
        default_value: 0.5,
        min: 0.1,
        max: 2.0,
        step: 0.05,
        description: '上轨 Buy Line = Open + K1 * Range',
        risk_level: 'MEDIUM',
      },
      {
        key: 'k2',
        name_cn: '下轨乘数 K2',
        group: 'signal',
        type: 'float',
        default_value: 0.5,
        min: 0.1,
        max: 2.0,
        step: 0.05,
        description: '下轨 Sell Line = Open - K2 * Range',
        risk_level: 'MEDIUM',
      },
      {
        key: 'ema_window',
        name_cn: 'EMA 趋势过滤窗口',
        group: 'filter',
        type: 'int',
        default_value: 30,
        min: 2,
        max: 2000,
        unit: '根',
        description: '收盘价必须在 EMA 之上才允许多头开仓，低于 EMA 允许空头开仓',
        source_indicator: 'Exponential Moving Average',
        risk_level: 'LOW',
      },
      {
        key: 'atr_window',
        name_cn: 'ATR 波动率周期',
        group: 'risk',
        type: 'int',
        default_value: 14,
        min: 2,
        max: 500,
        unit: '根',
        description: '计算真实波幅均值周期，用于动态计算止损价差',
        source_indicator: 'Average True Range',
        risk_level: 'LOW',
      },
      {
        key: 'atr_stop_multiplier',
        name_cn: 'ATR 止损倍数',
        group: 'risk',
        type: 'float',
        default_value: 2.0,
        min: 0.5,
        max: 10.0,
        step: 0.1,
        description: '初始止损距离 = 开仓价 ± ATR * 倍数',
        risk_level: 'HIGH',
      },
      {
        key: 'take_profit_r',
        name_cn: '风险回报止盈倍数 (R)',
        group: 'risk',
        type: 'float',
        default_value: 2.0,
        min: 0.5,
        max: 10.0,
        step: 0.1,
        description: '以初始止损距离为 1R，达到 R * 设定倍数时止盈平仓',
        risk_level: 'MEDIUM',
      },
    ],
  },

  ma_cross_atr: {
    template_id: 'ma_cross_atr',
    name: '双均线交叉 (MA Cross) + 动量过滤 + ATR 跟踪止损',
    author: 'Quant Desktop Master',
    description: '快线均线上穿慢线做多，下穿做空，结合动量指标过滤震荡市，采用 ATR 跟踪止损锁住浮盈',
    version: '1.0.0',
    is_live_allowed_by_default: true,
    default_symbol: 'RB2410.SHFE',
    parameters: [
      ...COMMON_PARAMETERS,
      {
        key: 'ma_type',
        name_cn: '均线类型',
        group: 'signal',
        type: 'enum',
        default_value: 'EMA',
        options: [
          { label: '指数移动平均 (EMA)', value: 'EMA' },
          { label: '简单移动平均 (SMA)', value: 'SMA' },
        ],
        description: '均线平滑算法类型',
        risk_level: 'LOW',
      },
      {
        key: 'fast_window',
        name_cn: '快线周期 (Fast Window)',
        group: 'signal',
        type: 'int',
        default_value: 10,
        min: 2,
        max: 500,
        unit: '根',
        description: '快速响应价格变化的均线窗口（必须小于慢线周期）',
        risk_level: 'MEDIUM',
      },
      {
        key: 'slow_window',
        name_cn: '慢线周期 (Slow Window)',
        group: 'signal',
        type: 'int',
        default_value: 30,
        min: 3,
        max: 2000,
        unit: '根',
        description: '确认趋势基准的慢速均线窗口',
        risk_level: 'MEDIUM',
      },
      {
        key: 'momentum_window',
        name_cn: '动量 ROC 周期',
        group: 'filter',
        type: 'int',
        default_value: 20,
        min: 2,
        max: 500,
        unit: '根',
        description: '价格变动率动量过滤周期',
        source_indicator: 'Rate of Change',
        risk_level: 'LOW',
      },
      {
        key: 'atr_window',
        name_cn: 'ATR 波动率周期',
        group: 'risk',
        type: 'int',
        default_value: 14,
        min: 2,
        max: 500,
        unit: '根',
        description: '跟踪止损参考的 ATR 窗口',
        risk_level: 'LOW',
      },
      {
        key: 'trailing_atr_multiplier',
        name_cn: 'ATR 跟踪止损倍数',
        group: 'risk',
        type: 'float',
        default_value: 3.0,
        min: 0.5,
        max: 10.0,
        step: 0.2,
        description: '自持仓以来的最高价/最低价回调此 ATR 倍数时触发平仓',
        risk_level: 'HIGH',
      },
    ],
  },

  breakout_atr: {
    template_id: 'breakout_atr',
    name: '唐奇安通道突破 (Donchian / Turtle) + ATR 仓位管理',
    author: 'Quant Desktop Master',
    description: '海龟交易法则经典唐奇安通道，长周期突破入场，短周期反向突破离场，ATR 动态头寸规模',
    version: '1.0.0',
    is_live_allowed_by_default: true,
    default_symbol: 'SC2408.INE',
    parameters: [
      ...COMMON_PARAMETERS,
      {
        key: 'entry_window',
        name_cn: '入场突破窗口 (Donchian Entry)',
        group: 'signal',
        type: 'int',
        default_value: 20,
        min: 2,
        max: 1000,
        unit: '根',
        description: '突破过去 N 根 Bar 最高价开多，跌破最低价开空',
        risk_level: 'MEDIUM',
      },
      {
        key: 'exit_window',
        name_cn: '出场突破窗口 (Donchian Exit)',
        group: 'signal',
        type: 'int',
        default_value: 10,
        min: 1,
        max: 1000,
        unit: '根',
        description: '持有多头跌破过去 M 根 Bar 最低价平仓，持有空头突破最高价平仓',
        risk_level: 'MEDIUM',
      },
      {
        key: 'atr_window',
        name_cn: 'ATR 波动率周期',
        group: 'risk',
        type: 'int',
        default_value: 20,
        min: 2,
        max: 500,
        unit: '根',
        description: '海龟单位头寸 (N 值) 计算窗口',
        risk_level: 'LOW',
      },
      {
        key: 'atr_stop_multiplier',
        name_cn: 'ATR 止损倍数 (2N 止损)',
        group: 'risk',
        type: 'float',
        default_value: 2.0,
        min: 0.5,
        max: 10.0,
        step: 0.1,
        description: '海龟经典 2N 止损线',
        risk_level: 'HIGH',
      },
      {
        key: 'flatten_before_close_minutes',
        name_cn: '收盘前强平提前分钟数',
        group: 'execution',
        type: 'int',
        default_value: 5,
        min: 0,
        max: 240,
        unit: '分钟',
        description: '日内模式收盘前提前平仓清空库存的时间',
        risk_level: 'MEDIUM',
      },
    ],
  },

  bollinger_mean_reversion: {
    template_id: 'bollinger_mean_reversion',
    name: '布林带均值回归 (Bollinger Reversion) + 波动率过滤',
    author: 'Quant Desktop Master',
    description: '价格触及布林带外轨后寻找向中轨回归的交易机会，要求市场处于低/中波动区间',
    version: '1.0.0',
    is_live_allowed_by_default: true,
    default_symbol: '600519.SSE',
    parameters: [
      ...COMMON_PARAMETERS,
      {
        key: 'bollinger_window',
        name_cn: '布林带均线周期',
        group: 'signal',
        type: 'int',
        default_value: 20,
        min: 2,
        max: 500,
        unit: '根',
        description: '布林中轨 SMA 计算窗口',
        source_indicator: 'Bollinger Bands',
        risk_level: 'LOW',
      },
      {
        key: 'bollinger_stddev',
        name_cn: '布林带标准差倍数',
        group: 'signal',
        type: 'float',
        default_value: 2.0,
        min: 0.5,
        max: 5.0,
        step: 0.1,
        description: '上下轨标准差乘数 (Upper = Mid + Std * K)',
        risk_level: 'MEDIUM',
      },
      {
        key: 'atr_window',
        name_cn: 'ATR 波动率周期',
        group: 'filter',
        type: 'int',
        default_value: 14,
        min: 2,
        max: 500,
        unit: '根',
        description: '波动率过滤参考窗口',
        risk_level: 'LOW',
      },
      {
        key: 'stop_loss_percent',
        name_cn: '百分比硬止损比例',
        group: 'risk',
        type: 'float',
        default_value: 0.02,
        min: 0.005,
        max: 0.2,
        step: 0.005,
        unit: '%',
        description: '单笔亏损超过 2% 强制止损，防止单边单边趋势逆势扛单',
        risk_level: 'CRITICAL',
      },
    ],
  },

  grid_inventory: {
    template_id: 'grid_inventory',
    name: '库存约束网格交易 (Grid Inventory - 默认禁止实盘)',
    author: 'Quant Desktop Master',
    description: '围绕基准锚定价按固定步长挂出多层买卖网格，具有较高的单边行情被套与频繁挂撤单风险，实盘需二次安全确认',
    version: '1.0.0',
    is_live_allowed_by_default: false, // DEFAULT BLOCKED FOR LIVE
    default_symbol: 'LC2407.GFEX',
    parameters: [
      ...COMMON_PARAMETERS,
      {
        key: 'grid_step_ticks',
        name_cn: '网格间距 (Tick 数)',
        group: 'signal',
        type: 'int',
        default_value: 5,
        min: 1,
        max: 10000,
        unit: 'Tick',
        description: '相邻网格订单的价格间距',
        risk_level: 'HIGH',
      },
      {
        key: 'grid_levels',
        name_cn: '网格单侧层数',
        group: 'signal',
        type: 'int',
        default_value: 10,
        min: 1,
        max: 100,
        unit: '层',
        description: '锚定价上方挂卖单与下方挂买单的层数',
        risk_level: 'HIGH',
      },
      {
        key: 'anchor_mode',
        name_cn: '基准锚定价来源',
        group: 'signal',
        type: 'enum',
        default_value: 'SESSION_OPEN',
        options: [
          { label: '开盘第一根 Bar 开盘价 (SESSION_OPEN)', value: 'SESSION_OPEN' },
          { label: '最新中间价 (MID_PRICE)', value: 'MID_PRICE' },
        ],
        description: '确定网格中心价格的基准源',
        risk_level: 'HIGH',
      },
      {
        key: 'max_notional',
        name_cn: '名义资金占用上限',
        group: 'risk',
        type: 'float',
        default_value: 500000,
        min: 10000,
        max: 100000000,
        unit: '元',
        description: '网格持仓名义总金额上限，超出时禁止挂新开仓单',
        risk_level: 'CRITICAL',
      },
      {
        key: 'cancel_unfilled_after_seconds',
        name_cn: '未成交单超时撤单 (秒)',
        group: 'execution',
        type: 'int',
        default_value: 30,
        min: 5,
        max: 3600,
        unit: '秒',
        description: '偏离当前盘口过久的挂单自动撤回',
        risk_level: 'MEDIUM',
      },
      {
        key: 'max_orders_per_minute',
        name_cn: '每分钟最大报单频率',
        group: 'execution',
        type: 'int',
        default_value: 20,
        min: 1,
        max: 500,
        unit: '次/分',
        description: '硬性频率保护限制，防止网格触发高频订单风暴',
        risk_level: 'CRITICAL',
      },
    ],
  },
};

export function validateTemplateParameters(
  templateId: string,
  values: Record<string, unknown>
): { is_valid: boolean; issues: ValidationIssue[] } {
  const issues: ValidationIssue[] = [];
  const manifest = TEMPLATE_MANIFESTS[templateId];

  if (!manifest) {
    issues.push({
      code: 'TEMPLATE_UNKNOWN',
      severity: 'BLOCK',
      message: `未知的策略模板 ID: ${templateId}`,
      remediation: `支持的模板 ID 为: ${Object.keys(TEMPLATE_MANIFESTS).join(', ')}`,
    });
    return { is_valid: false, issues };
  }

  // Check each parameter against manifest
  for (const param of manifest.parameters) {
    const val = values[param.key] ?? param.default_value;

    if (val === undefined || val === null || val === '') {
      issues.push({
        code: `PARAM_REQUIRED_${param.key.toUpperCase()}`,
        severity: 'ERROR',
        message: `参数 "${param.name_cn}" (${param.key}) 不能为空`,
        remediation: `请提供有效的 ${param.type} 值，默认值为 ${param.default_value}`,
      });
      continue;
    }

    if (param.type === 'int' || param.type === 'float') {
      const num = Number(val);
      if (isNaN(num)) {
        issues.push({
          code: `PARAM_NAN_${param.key.toUpperCase()}`,
          severity: 'ERROR',
          message: `参数 "${param.name_cn}" (${param.key}) 必须为有效数字，收到: ${val}`,
          remediation: `请输入数字值`,
        });
      } else {
        if (param.min !== undefined && num < param.min) {
          issues.push({
            code: `PARAM_MIN_${param.key.toUpperCase()}`,
            severity: 'ERROR',
            message: `参数 "${param.name_cn}" (${param.key}) 不能小于最小值 ${param.min}`,
            remediation: `调整至 >= ${param.min}`,
          });
        }
        if (param.max !== undefined && num > param.max) {
          issues.push({
            code: `PARAM_MAX_${param.key.toUpperCase()}`,
            severity: 'ERROR',
            message: `参数 "${param.name_cn}" (${param.key}) 不能大于最大值 ${param.max}`,
            remediation: `调整至 <= ${param.max}`,
          });
        }
      }
    }
  }

  // Cross-parameter constraints
  const fastWindow = Number(values['fast_window']);
  const slowWindow = Number(values['slow_window']);
  if (!isNaN(fastWindow) && !isNaN(slowWindow) && fastWindow >= slowWindow) {
    issues.push({
      code: 'CONSTRAINT_FAST_GE_SLOW',
      severity: 'ERROR',
      message: `快线窗口 (${fastWindow}) 必须严格小于慢线窗口 (${slowWindow})`,
      remediation: '增大 slow_window 或减小 fast_window',
    });
  }

  const warmupBars = Number(values['warmup_bars'] ?? 100);
  const atrWindow = Number(values['atr_window']);
  if (!isNaN(atrWindow) && !isNaN(warmupBars) && atrWindow > warmupBars) {
    issues.push({
      code: 'CONSTRAINT_ATR_GT_WARMUP',
      severity: 'ERROR',
      message: `ATR 窗口 (${atrWindow}) 不能大于历史预热 Bar 数 (${warmupBars})，否则初始化期将产生 NaN`,
      remediation: '增大 warmup_bars 或缩小 atr_window',
    });
  }

  const lookbackWindow = Number(values['lookback_window']);
  if (!isNaN(lookbackWindow) && !isNaN(warmupBars) && lookbackWindow > warmupBars) {
    issues.push({
      code: 'CONSTRAINT_LOOKBACK_GT_WARMUP',
      severity: 'ERROR',
      message: `通道回溯窗口 (${lookbackWindow}) 不能大于历史预热 Bar 数 (${warmupBars})`,
      remediation: '增大 warmup_bars 或缩小 lookback_window',
    });
  }

  const sessionStart = String(values['session_start'] || '');
  const sessionEnd = String(values['session_end'] || '');
  if (sessionStart && sessionEnd && sessionStart >= sessionEnd) {
    issues.push({
      code: 'CONSTRAINT_SESSION_TIME_INVALID',
      severity: 'ERROR',
      message: `开仓起始时间 (${sessionStart}) 必须早于截止时间 (${sessionEnd})`,
      remediation: '确保 session_start < session_end',
    });
  }

  return {
    is_valid: issues.every((i) => i.severity !== 'BLOCK' && i.severity !== 'ERROR'),
    issues,
  };
}

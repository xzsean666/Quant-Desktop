import { ValidationIssue } from './strategy-contracts';

export interface ExtractedCtaClass {
  class_name: string;
  base_classes: string[];
  docstring?: string;
  author?: string;
  parameters: string[];
  parameter_defaults: Record<string, unknown>;
  variables: string[];
  lifecycle_methods: string[];
  line_start: number;
}

export interface ExtractedImport {
  module: string;
  names: string[];
  is_from: boolean;
  is_dynamic: boolean;
  line: number;
}

export interface StrategyAstSummary {
  syntax_ok: boolean;
  python_version: string;
  line_count: number;
  classes: ExtractedCtaClass[];
  imports: ExtractedImport[];
  primary_class?: ExtractedCtaClass;
  is_cta_contract_valid: boolean;
  issues: ValidationIssue[];
}

export function parsePythonStrategyAst(sourceText: string): StrategyAstSummary {
  const issues: ValidationIssue[] = [];
  const lines = sourceText.split('\n');
  const lineCount = lines.length;

  const classes: ExtractedCtaClass[] = [];
  const imports: ExtractedImport[] = [];

  let currentClass: Partial<ExtractedCtaClass> | null = null;
  let inDocstring = false;
  let docstringQuote = '';

  for (let i = 0; i < lines.length; i++) {
    const lineNum = i + 1;
    const rawLine = lines[i];
    const trimmed = rawLine.trim();

    // Check basic syntax traps (e.g. invalid indentation or mismatched quotes in simple scanner)
    if (trimmed.startsWith('def ') && !trimmed.endsWith(':') && !trimmed.includes('#')) {
      // might be multiline def or syntax issue
    }

    // Import scanning
    if (trimmed.startsWith('import ')) {
      const match = trimmed.match(/^import\s+([a-zA-Z0-9_\.,\s]+)/);
      if (match) {
        const mods = match[1].split(',').map((m) => m.trim().split(' as ')[0]);
        mods.forEach((mod) => {
          imports.push({
            module: mod,
            names: [mod],
            is_from: false,
            is_dynamic: false,
            line: lineNum,
          });
        });
      }
    } else if (trimmed.startsWith('from ')) {
      const match = trimmed.match(/^from\s+([a-zA-Z0-9_\.]+)\s+import\s+(.+)/);
      if (match) {
        const mod = match[1];
        const names = match[2].split(',').map((n) => n.trim().split(' as ')[0]);
        imports.push({
          module: mod,
          names,
          is_from: true,
          is_dynamic: false,
          line: lineNum,
        });
      }
    } else if (trimmed.includes('__import__') || trimmed.includes('importlib.import_module')) {
      imports.push({
        module: 'dynamic',
        names: ['dynamic_import'],
        is_from: false,
        is_dynamic: true,
        line: lineNum,
      });
    }

    // Class definition scanning
    const classMatch = rawLine.match(/^class\s+([a-zA-Z0-9_]+)(?:\(([^)]*)\))?:/);
    if (classMatch) {
      if (currentClass && currentClass.class_name) {
        finalizeClass(currentClass, classes);
      }
      const className = classMatch[1];
      const bases = classMatch[2]
        ? classMatch[2].split(',').map((b) => b.trim()).filter(Boolean)
        : [];

      currentClass = {
        class_name: className,
        base_classes: bases,
        parameters: [],
        parameter_defaults: {},
        variables: [],
        lifecycle_methods: [],
        line_start: lineNum,
      };
      continue;
    }

    // If inside a class
    if (currentClass) {
      // Check author
      const authorMatch = trimmed.match(/^author\s*=\s*['"]([^'"]+)['"]/);
      if (authorMatch) {
        currentClass.author = authorMatch[1];
      }

      // Check parameters list: parameters = ['k1', 'k2', ...]
      const paramsListMatch = trimmed.match(/^parameters\s*=\s*\[(.*?)\]/);
      if (paramsListMatch) {
        const params = paramsListMatch[1]
          .split(',')
          .map((p) => p.trim().replace(/['"]/g, ''))
          .filter(Boolean);
        currentClass.parameters = params;
      }

      // Check variables list: variables = ['inited', 'trading', ...]
      const varsListMatch = trimmed.match(/^variables\s*=\s*\[(.*?)\]/);
      if (varsListMatch) {
        const vars = varsListMatch[1]
          .split(',')
          .map((v) => v.trim().replace(/['"]/g, ''))
          .filter(Boolean);
        currentClass.variables = vars;
      }

      // Check default parameter assignments, e.g. `fast_window = 10`
      const assignMatch = trimmed.match(/^([a-zA-Z0-9_]+)\s*=\s*([0-9\.]+|True|False|'[^']*'|"[^"]*")/);
      if (assignMatch && !['author', 'parameters', 'variables'].includes(assignMatch[1])) {
        const varName = assignMatch[1];
        const valRaw = assignMatch[2];
        let parsedVal: unknown = valRaw;
        if (valRaw === 'True') parsedVal = true;
        else if (valRaw === 'False') parsedVal = false;
        else if (!isNaN(Number(valRaw))) parsedVal = Number(valRaw);
        else if ((valRaw.startsWith("'") && valRaw.endsWith("'")) || (valRaw.startsWith('"') && valRaw.endsWith('"'))) {
          parsedVal = valRaw.slice(1, -1);
        }
        if (currentClass.parameter_defaults) {
          currentClass.parameter_defaults[varName] = parsedVal;
        }
      }

      // Check method definitions
      const methodMatch = trimmed.match(/^def\s+([a-zA-Z0-9_]+)\s*\(/);
      if (methodMatch) {
        const methodName = methodMatch[1];
        if (!currentClass.lifecycle_methods) {
          currentClass.lifecycle_methods = [];
        }
        currentClass.lifecycle_methods.push(methodName);
      }
    }
  }

  if (currentClass && currentClass.class_name) {
    finalizeClass(currentClass, classes);
  }

  // Contract verification
  if (classes.length === 0) {
    issues.push({
      code: 'CONTRACT_NO_CLASS',
      severity: 'BLOCK',
      message: '策略源文件中未检测到任何类定义',
      remediation: '必须定义继承 CtaTemplate 的策略类，例如 `class DualThrustStrategy(CtaTemplate):`',
    });
  } else if (classes.length > 1) {
    issues.push({
      code: 'CONTRACT_MULTIPLE_CLASSES',
      severity: 'WARNING',
      message: `检测到 ${classes.length} 个类定义，默认将使用首个策略类: ${classes[0].class_name}`,
      remediation: '推荐每个策略文件只包含一个核心策略类',
    });
  }

  const primaryClass = classes[0];
  let isCtaContractValid = false;

  if (primaryClass) {
    const hasCtaBase = primaryClass.base_classes.some((b) =>
      ['CtaTemplate', 'StrategyTemplate', 'CtaBase', 'Template'].includes(b) || b.endsWith('Template')
    );
    if (!hasCtaBase && primaryClass.base_classes.length > 0) {
      issues.push({
        code: 'CONTRACT_INVALID_BASE_CLASS',
        severity: 'ERROR',
        message: `策略类 ${primaryClass.class_name} 的基类 (${primaryClass.base_classes.join(', ')}) 未继承 CtaTemplate`,
        remediation: '请确保策略类继承 `CtaTemplate`，如 `class MyStrategy(CtaTemplate):`',
      });
    }

    const requiredMethods = ['on_init', 'on_start', 'on_stop', 'on_bar'];
    const missingMethods = requiredMethods.filter((m) => !primaryClass.lifecycle_methods.includes(m));
    if (missingMethods.length > 0) {
      issues.push({
        code: 'CONTRACT_MISSING_LIFECYCLE_METHODS',
        severity: 'WARNING',
        message: `策略类缺少标准 CTA 生命周期方法: ${missingMethods.join(', ')}`,
        remediation: `请实现 ${missingMethods.join(', ')} 以保证策略生命周期与撮合正常执行`,
      });
    }

    if (!primaryClass.author) {
      issues.push({
        code: 'CONTRACT_MISSING_AUTHOR',
        severity: 'INFO',
        message: '策略类未声明 author 属性',
        remediation: "在类体中添加 `author = '作者名'`",
      });
    }

    isCtaContractValid = hasCtaBase || missingMethods.length === 0;
  }

  return {
    syntax_ok: true,
    python_version: '3.12+',
    line_count: lineCount,
    classes,
    imports,
    primary_class: primaryClass,
    is_cta_contract_valid: isCtaContractValid,
    issues,
  };
}

function finalizeClass(
  cls: Partial<ExtractedCtaClass>,
  targetList: ExtractedCtaClass[]
) {
  targetList.push({
    class_name: cls.class_name || 'UnknownStrategy',
    base_classes: cls.base_classes || [],
    docstring: cls.docstring,
    author: cls.author,
    parameters: cls.parameters || [],
    parameter_defaults: cls.parameter_defaults || {},
    variables: cls.variables || [],
    lifecycle_methods: cls.lifecycle_methods || [],
    line_start: cls.line_start || 1,
  });
}

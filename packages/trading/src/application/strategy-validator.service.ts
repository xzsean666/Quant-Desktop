import { generateId } from '@quant/shared';
import {
  ValidationReport,
  ValidationIssue,
  ValidationDecision,
} from '../domain/strategy-contracts';
import { inspectStrategySource } from '../domain/strategy-file';
import { parsePythonStrategyAst } from '../domain/strategy-ast';
import { runStaticRiskAnalysis } from '../domain/strategy-rules';
import { validateTemplateParameters } from '../domain/strategy-templates';
import { computeParameterHash } from '../domain/strategy-generator';

export interface StrategyValidationOptions {
  strategyId: string;
  sourceText: string;
  sourcePath?: string;
  templateId?: string;
  parameterValues?: Record<string, unknown>;
}

export class StrategyValidatorService {
  public validateStrategy(options: StrategyValidationOptions): ValidationReport {
    const {
      strategyId,
      sourceText,
      sourcePath = 'strategy.py',
      templateId,
      parameterValues = {},
    } = options;

    const allIssues: ValidationIssue[] = [];

    // 1. Inspect File Boundary & Encoding
    const fileInspect = inspectStrategySource(sourceText, sourcePath);
    allIssues.push(...fileInspect.issues);

    // 2. Parse AST & Check CTA Contract
    const astSummary = parsePythonStrategyAst(sourceText);
    allIssues.push(...astSummary.issues);

    // 3. Run Static Risk Analysis Rules
    const staticRiskIssues = runStaticRiskAnalysis(sourceText);
    allIssues.push(...staticRiskIssues);

    // 4. Validate Template Parameters if applicable
    if (templateId) {
      const templateValidation = validateTemplateParameters(templateId, parameterValues);
      allIssues.push(...templateValidation.issues);
    }

    // 5. Calculate Parameter Hash
    const parameterHash = templateId
      ? computeParameterHash(templateId, parameterValues)
      : fileInspect.sha256.slice(0, 16);

    // 6. Aggregate Imports
    const declaredImports: string[] = [];
    const resolvedImports: string[] = [];
    const blockedImports: string[] = [];
    const dynamicImports: string[] = [];

    astSummary.imports.forEach((imp) => {
      declaredImports.push(imp.module);
      if (imp.is_dynamic) {
        dynamicImports.push(imp.module);
        blockedImports.push(imp.module);
      } else if (
        ['os', 'sys', 'subprocess', 'socket', 'urllib', 'requests', 'pickle', 'ctypes'].includes(
          imp.module
        )
      ) {
        blockedImports.push(imp.module);
      } else {
        resolvedImports.push(imp.module);
      }
    });

    // 7. Decide Overall Decision
    let decision: ValidationDecision = 'PASS';
    const hasBlock = allIssues.some((i) => i.severity === 'BLOCK');
    const hasError = allIssues.some((i) => i.severity === 'ERROR');
    const hasWarning = allIssues.some((i) => i.severity === 'WARNING');

    if (hasBlock) {
      decision = 'BLOCKED';
    } else if (hasError) {
      decision = 'FAIL';
    } else if (hasWarning) {
      decision = 'PASS_WITH_WARNINGS';
    } else {
      decision = 'PASS';
    }

    const primaryClass = astSummary.primary_class;

    const report: ValidationReport = {
      validation_id: generateId('val'),
      strategy_id: strategyId,
      source_sha256: fileInspect.sha256,
      parameter_hash: parameterHash,
      parser: {
        syntax_ok: astSummary.syntax_ok && !hasBlock,
        python_version: '3.12+',
        line_count: fileInspect.line_count,
        class_name: primaryClass?.class_name,
      },
      contract: {
        adapter: 'vnpy.app.cta_strategy.CtaTemplate',
        class_name: primaryClass?.class_name,
        lifecycle_methods: primaryClass?.lifecycle_methods || [],
        parameters: primaryClass?.parameters || [],
        variables: primaryClass?.variables || [],
        is_valid: astSummary.is_cta_contract_valid && !hasError && !hasBlock,
      },
      imports: {
        declared: Array.from(new Set(declaredImports)),
        resolved: Array.from(new Set(resolvedImports)),
        blocked: Array.from(new Set(blockedImports)),
        dynamic: Array.from(new Set(dynamicImports)),
      },
      static_findings: allIssues,
      decision,
      timestamp: new Date().toISOString(),
    };

    return report;
  }
}

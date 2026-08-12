import { createHash } from 'crypto';
import * as path from 'path';
import { ValidationIssue } from './strategy-contracts';

export const MAX_STRATEGY_FILE_BYTES = 1024 * 1024; // 1 MiB
export const MAX_STRATEGY_LINE_COUNT = 20000;

export interface StrategyFileInspectionResult {
  is_valid: boolean;
  sha256: string;
  line_count: number;
  byte_size: number;
  issues: ValidationIssue[];
}

export function computeSha256(content: string | Buffer): string {
  return createHash('sha256').update(content).digest('hex');
}

export function validateStrategyPath(
  relativePath: string,
  workspaceRoot: string = '/workspace'
): { is_valid: boolean; issue?: ValidationIssue; normalized_relative_path: string } {
  // Reject absolute paths that don't start with workspace
  if (path.isAbsolute(relativePath)) {
    const normalized = path.normalize(relativePath);
    if (!normalized.startsWith(workspaceRoot)) {
      return {
        is_valid: false,
        normalized_relative_path: relativePath,
        issue: {
          code: 'FILE_PATH_ESCAPE',
          severity: 'BLOCK',
          message: `策略文件路径必须位于策略工作区内，禁止绝对路径越界: ${relativePath}`,
          remediation: '请使用相对于策略工作区目录的相对路径，如 strategies/my_strategy.py',
        },
      };
    }
  }

  // Reject path traversal
  const normalized = path.normalize(relativePath).replace(/^(\.\.[\/\\])+/, '');
  if (relativePath.includes('..') || path.isAbsolute(relativePath) && !path.normalize(relativePath).startsWith(workspaceRoot)) {
    return {
      is_valid: false,
      normalized_relative_path: normalized,
      issue: {
        code: 'FILE_PATH_ESCAPE',
        severity: 'BLOCK',
        message: `策略文件路径包含越界字符 (..)，禁止目录穿越: ${relativePath}`,
        remediation: '移除路径中的上级目录引用 (..)',
      },
    };
  }

  // Check extension
  if (!relativePath.endsWith('.py')) {
    return {
      is_valid: false,
      normalized_relative_path: relativePath,
      issue: {
        code: 'FILE_INVALID_EXTENSION',
        severity: 'BLOCK',
        message: `策略文件必须为 .py 扩展名，收到: ${relativePath}`,
        remediation: '请提供以 .py 结尾的单个 Python 策略源文件',
      },
    };
  }

  return { is_valid: true, normalized_relative_path: relativePath };
}

export function inspectStrategySource(
  sourceText: string,
  filePath: string = 'strategy.py'
): StrategyFileInspectionResult {
  const issues: ValidationIssue[] = [];
  const byteSize = Buffer.byteLength(sourceText, 'utf-8');
  const sha256 = computeSha256(sourceText);

  // Path check
  const pathCheck = validateStrategyPath(filePath);
  if (!pathCheck.is_valid && pathCheck.issue) {
    issues.push(pathCheck.issue);
  }

  // Empty check
  if (!sourceText || sourceText.trim().length === 0) {
    issues.push({
      code: 'FILE_EMPTY',
      severity: 'BLOCK',
      message: '策略源文件内容为空',
      remediation: '请提供有效的策略代码',
    });
  }

  // Size limit check
  if (byteSize > MAX_STRATEGY_FILE_BYTES) {
    issues.push({
      code: 'FILE_TOO_LARGE',
      severity: 'BLOCK',
      message: `策略文件大小 (${(byteSize / 1024).toFixed(1)} KB) 超过单文件上限 (1 MiB)`,
      remediation: '精简策略代码或将非核心数据抽离到外部 Dataset',
    });
  }

  // Line count check
  const lines = sourceText.split('\n');
  const lineCount = lines.length;
  if (lineCount > MAX_STRATEGY_LINE_COUNT) {
    issues.push({
      code: 'FILE_TOO_MANY_LINES',
      severity: 'BLOCK',
      message: `策略文件行数 (${lineCount}) 超过上限 (${MAX_STRATEGY_LINE_COUNT} 行)`,
      remediation: '精简策略代码至 20,000 行以内',
    });
  }

  // UTF-8 null-byte or invalid binary check
  if (sourceText.includes('\0')) {
    issues.push({
      code: 'FILE_ENCODING_ERROR',
      severity: 'BLOCK',
      message: '检测到二进制空字符 (\\0)，不是合法的 UTF-8 Python 文本',
      remediation: '请确保文件为标准的 UTF-8 编码 Python 文本文件',
    });
  }

  return {
    is_valid: issues.every((i) => i.severity !== 'BLOCK' && i.severity !== 'ERROR'),
    sha256,
    line_count: lineCount,
    byte_size: byteSize,
    issues,
  };
}

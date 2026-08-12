import { ActionEvent } from '../domain/contracts';
import { maskSecretValue } from '../ports/secret-vault.port';

const SENSITIVE_KEYS = new Set([
  'password',
  'auth_code',
  'software_key',
  'token',
  'secret',
  'api_key',
  'session_secret',
  'private_key',
  'user_id',
  'account_id',
]);

export class LogRedactionService {
  /**
   * Deeply scrubs any sensitive keys in an object or array.
   */
  public static redactDeep(obj: unknown): unknown {
    if (obj === null || obj === undefined) return obj;

    if (Array.isArray(obj)) {
      return obj.map((item) => LogRedactionService.redactDeep(item));
    }

    if (typeof obj === 'object') {
      const sanitized: Record<string, unknown> = {};
      for (const [k, v] of Object.entries(obj as Record<string, unknown>)) {
        const lowerKey = k.toLowerCase();
        if (SENSITIVE_KEYS.has(lowerKey) || lowerKey.includes('password') || lowerKey.includes('secret') || lowerKey.includes('auth_code')) {
          sanitized[k] = typeof v === 'string' ? maskSecretValue(v) : '********';
        } else if (typeof v === 'object') {
          sanitized[k] = LogRedactionService.redactDeep(v);
        } else {
          sanitized[k] = v;
        }
      }
      return sanitized;
    }

    return obj;
  }

  /**
   * Sanitizes an ActionEvent before UI display, JSON copy, or export.
   */
  public static sanitizeEvent(event: ActionEvent): ActionEvent {
    return {
      ...event,
      metadata: event.metadata ? (LogRedactionService.redactDeep(event.metadata) as Record<string, unknown>) : undefined,
    };
  }

  /**
   * Generates a safe CSV string for a list of sanitized events.
   */
  public static formatEventsToCsv(events: ActionEvent[]): string {
    const headers = ['event_id', 'occurred_at', 'mode', 'connection_id', 'severity', 'actor', 'action_type', 'result', 'message'];
    const rows = events.map((e) => {
      const sanitized = LogRedactionService.sanitizeEvent(e);
      return [
        sanitized.event_id,
        sanitized.occurred_at,
        sanitized.mode,
        sanitized.connection_id,
        sanitized.severity,
        sanitized.actor,
        sanitized.action_type,
        sanitized.result,
        `"${sanitized.message.replace(/"/g, '""')}"`,
      ].join(',');
    });

    return [headers.join(','), ...rows].join('\n');
  }
}

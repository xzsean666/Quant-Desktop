const SENSITIVE_KEYS = new Set([
  'password',
  'license_key',
  'machine_fingerprint',
  'session_secret',
  'pepper',
  'token',
  'signed_license',
  'download_url',
  'secret',
  'private_key',
  'authorization',
  'cookie',
]);

export function sanitizeMetadata(data: unknown): unknown {
  if (!data || typeof data !== 'object') return data;
  if (Array.isArray(data)) {
    return data.map(sanitizeMetadata);
  }

  const sanitized: Record<string, unknown> = {};
  for (const [key, val] of Object.entries(data as Record<string, unknown>)) {
    if (SENSITIVE_KEYS.has(key.toLowerCase()) || key.toLowerCase().includes('key') || key.toLowerCase().includes('secret')) {
      sanitized[key] = '[REDACTED]';
    } else if (typeof val === 'object' && val !== null) {
      sanitized[key] = sanitizeMetadata(val);
    } else {
      sanitized[key] = val;
    }
  }
  return sanitized;
}

export function logInfo(message: string, meta?: Record<string, unknown>): void {
  const payload = {
    level: 'INFO',
    timestamp: new Date().toISOString(),
    message,
    ...(meta ? { meta: sanitizeMetadata(meta) } : {}),
  };
  console.log(JSON.stringify(payload));
}

export function logWarn(message: string, meta?: Record<string, unknown>): void {
  const payload = {
    level: 'WARN',
    timestamp: new Date().toISOString(),
    message,
    ...(meta ? { meta: sanitizeMetadata(meta) } : {}),
  };
  console.warn(JSON.stringify(payload));
}

export function logError(message: string, meta?: Record<string, unknown>): void {
  const payload = {
    level: 'ERROR',
    timestamp: new Date().toISOString(),
    message,
    ...(meta ? { meta: sanitizeMetadata(meta) } : {}),
  };
  console.error(JSON.stringify(payload));
}

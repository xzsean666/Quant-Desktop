import crypto from 'node:crypto';

export interface GeneratedLicenseKey {
  rawKey: string;
  prefix: string;
}

export function generateRandomLicenseKey(prefix = 'QT'): GeneratedLicenseKey {
  // Generates key formatted like: QT-XXXX-XXXX-XXXX-XXXX
  const cleanPrefix = prefix.trim().toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 8) || 'QT';
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // Base32-like without ambiguous 0/O, 1/I
  const randomBytes = crypto.randomBytes(16);
  
  const segments: string[] = [];
  for (let s = 0; s < 4; s++) {
    let seg = '';
    for (let i = 0; i < 4; i++) {
      const byte = randomBytes[s * 4 + i];
      seg += chars[byte % chars.length];
    }
    segments.push(seg);
  }

  const rawKey = `${cleanPrefix}-${segments.join('-')}`;
  return {
    rawKey,
    prefix: cleanPrefix,
  };
}

export function hashLicenseKey(rawKey: string, pepper: string): string {
  const normalized = rawKey.trim().toUpperCase();
  return crypto.createHmac('sha256', pepper).update(normalized).digest('hex');
}

export function verifyLicenseKey(rawKey: string, expectedHash: string, pepper: string): boolean {
  const computedHash = hashLicenseKey(rawKey, pepper);
  const bufA = Buffer.from(computedHash, 'hex');
  const bufB = Buffer.from(expectedHash, 'hex');
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

export function hashMachineFingerprint(rawFingerprint: string, secret: string): string {
  const normalized = rawFingerprint.trim();
  return crypto.createHmac('sha256', secret).update(normalized).digest('hex');
}

export function hashIpAndUserAgent(
  ip: string,
  userAgent: string,
  secret: string
): { ipHash: string; userAgentHash: string } {
  const ipHash = crypto.createHmac('sha256', secret).update(ip || 'unknown').digest('hex');
  const userAgentHash = crypto.createHmac('sha256', secret).update(userAgent || 'unknown').digest('hex');
  return { ipHash, userAgentHash };
}

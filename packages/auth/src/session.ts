import crypto from 'node:crypto';
import type { DatabasePort, AdminSessionRecord, UserRecord } from '@quant/database';
import type { Clock } from '@quant/shared';
import { generateId, SystemClock } from '@quant/shared';

export function generateSessionToken(): string {
  return crypto.randomBytes(32).toString('hex');
}

export function hashSessionToken(token: string, secret: string): string {
  return crypto.createHmac('sha256', secret).update(token).digest('hex');
}

export async function createSession(
  db: DatabasePort,
  userId: string,
  sessionSecret: string,
  ttlSeconds: number = 86400 * 7, // 7 days default
  clock: Clock = new SystemClock()
): Promise<{ token: string; session: AdminSessionRecord }> {
  const token = generateSessionToken();
  const tokenHash = hashSessionToken(token, sessionSecret);
  const now = clock.now();
  const expiresAt = new Date(now.getTime() + ttlSeconds * 1000);

  const session = await db.sessions.createSession({
    id: generateId('SES'),
    userId,
    tokenHash,
    expiresAt,
    revokedAt: null,
  });

  return { token, session };
}

export async function validateSession(
  db: DatabasePort,
  token: string,
  sessionSecret: string,
  clock: Clock = new SystemClock()
): Promise<{ session: AdminSessionRecord; user: UserRecord } | null> {
  if (!token) return null;
  const tokenHash = hashSessionToken(token, sessionSecret);
  const now = clock.now();
  const result = await db.sessions.findValidSessionByTokenHash(tokenHash, now);
  if (!result) return null;

  // Touch lastSeenAt asynchronously
  await db.sessions.updateLastSeen(result.id, now);

  return {
    session: result,
    user: result.user,
  };
}

export async function revokeSession(
  db: DatabasePort,
  sessionId: string,
  clock: Clock = new SystemClock()
): Promise<void> {
  await db.sessions.revokeSession(sessionId, clock.now());
}

export async function revokeAllUserSessions(
  db: DatabasePort,
  userId: string,
  clock: Clock = new SystemClock()
): Promise<void> {
  await db.sessions.revokeAllUserSessions(userId, clock.now());
}

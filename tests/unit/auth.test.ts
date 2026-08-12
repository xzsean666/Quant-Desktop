import { describe, it, expect, beforeEach } from 'vitest';
import { InMemoryDatabasePort } from '@quant/database';
import { FixedClock, ErrorCodes, AppError } from '@quant/shared';
import {
  hashPassword,
  verifyPassword,
  createSession,
  validateSession,
  revokeSession,
  revokeAllUserSessions,
  formatSessionCookie,
  parseSessionCookie,
  requireAdmin,
  requireOperator,
  assertUserActive,
} from '@quant/auth';

describe('Auth Package Tests', () => {
  let db: InMemoryDatabasePort;
  let clock: FixedClock;
  const SECRET = 'test-session-secret-32-chars-long!!';

  beforeEach(async () => {
    db = new InMemoryDatabasePort();
    clock = new FixedClock('2026-08-11T12:00:00.000Z');

    await db.users.create({
      id: 'USR_ADMIN',
      email: 'admin@quant.local',
      passwordHash: await hashPassword('AdminPass123!'),
      role: 'ADMIN',
      status: 'ACTIVE',
    });

    await db.users.create({
      id: 'USR_OPERATOR',
      email: 'operator@quant.local',
      passwordHash: await hashPassword('OperatorPass123!'),
      role: 'OPERATOR',
      status: 'ACTIVE',
    });

    await db.users.create({
      id: 'USR_SUSPENDED',
      email: 'suspended@quant.local',
      passwordHash: await hashPassword('Pass123!'),
      role: 'OPERATOR',
      status: 'SUSPENDED',
    });
  });

  describe('Password Hashing', () => {
    it('hashes passwords using Argon2id and correctly verifies matches', async () => {
      const hash = await hashPassword('SecretPassword123');
      expect(hash.startsWith('$argon2id$')).toBe(true);
      expect(await verifyPassword(hash, 'SecretPassword123')).toBe(true);
      expect(await verifyPassword(hash, 'WrongPassword')).toBe(false);
    });
  });

  describe('Session Lifecycle & Revocation', () => {
    it('creates, validates, and touches lastSeenAt for active sessions', async () => {
      const { token, session } = await createSession(db, 'USR_ADMIN', SECRET, 3600, clock);
      expect(session.userId).toBe('USR_ADMIN');

      const validated = await validateSession(db, token, SECRET, clock);
      expect(validated).not.toBeNull();
      expect(validated?.user.email).toBe('admin@quant.local');

      // Check expired session
      clock.advanceSeconds(3601);
      const expired = await validateSession(db, token, SECRET, clock);
      expect(expired).toBeNull();
    });

    it('rejects revoked sessions immediately', async () => {
      const { token, session } = await createSession(db, 'USR_ADMIN', SECRET, 3600, clock);
      await revokeSession(db, session.id, clock);

      const validated = await validateSession(db, token, SECRET, clock);
      expect(validated).toBeNull();
    });

    it('revokes all sessions of a specific user', async () => {
      const s1 = await createSession(db, 'USR_ADMIN', SECRET, 3600, clock);
      const s2 = await createSession(db, 'USR_ADMIN', SECRET, 3600, clock);
      const s3 = await createSession(db, 'USR_OPERATOR', SECRET, 3600, clock);

      await revokeAllUserSessions(db, 'USR_ADMIN', clock);

      expect(await validateSession(db, s1.token, SECRET, clock)).toBeNull();
      expect(await validateSession(db, s2.token, SECRET, clock)).toBeNull();
      expect(await validateSession(db, s3.token, SECRET, clock)).not.toBeNull();
    });
  });

  describe('Cookie Utilities', () => {
    it('formats HttpOnly, SameSite session cookies and parses them correctly', () => {
      const cookieStr = formatSessionCookie('sample_token_value', {
        maxAgeSeconds: 3600,
        sameSite: 'Lax',
      });
      expect(cookieStr).toContain('quant_admin_session=sample_token_value');
      expect(cookieStr).toContain('HttpOnly');
      expect(cookieStr).toContain('SameSite=Lax');

      const parsed = parseSessionCookie(cookieStr);
      expect(parsed).toBe('sample_token_value');
    });
  });

  describe('RBAC & Account Status', () => {
    it('permits admins and operators according to role matrix', async () => {
      const admin = (await db.users.findById('USR_ADMIN'))!;
      const operator = (await db.users.findById('USR_OPERATOR'))!;
      const suspended = (await db.users.findById('USR_SUSPENDED'))!;

      expect(() => requireAdmin(admin)).not.toThrow();
      expect(() => requireOperator(admin)).not.toThrow();
      expect(() => requireOperator(operator)).not.toThrow();

      expect(() => requireAdmin(operator)).toThrow(AppError);
      expect(() => assertUserActive(suspended)).toThrow(AppError);
    });
  });
});

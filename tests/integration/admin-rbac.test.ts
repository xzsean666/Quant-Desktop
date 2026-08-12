import { describe, it, expect, beforeEach } from 'vitest';
import { InMemoryDatabasePort, seedDatabase } from '@quant/database';
import { hashPassword, createSession, validateSession, requireAdmin, requireOperator } from '@quant/auth';
import { AppError } from '@quant/shared';

describe('Integration: Admin RBAC & Session Management', () => {
  let db: InMemoryDatabasePort;
  const SECRET = 'session-secret-32-characters-minimum!';

  beforeEach(async () => {
    db = new InMemoryDatabasePort();
    await seedDatabase(db, {
      adminEmail: 'admin@quant.local',
      adminPasswordHash: await hashPassword('AdminPass123!'),
    });

    await db.users.create({
      id: 'USR_OPERATOR',
      email: 'operator@quant.local',
      passwordHash: await hashPassword('OperatorPass123!'),
      role: 'OPERATOR',
      status: 'ACTIVE',
    });
  });

  it('validates role capabilities and session lifecycle for Admin and Operator', async () => {
    const adminUser = (await db.users.findByEmail('admin@quant.local'))!;
    const operatorUser = (await db.users.findByEmail('operator@quant.local'))!;

    const adminSession = await createSession(db, adminUser.id, SECRET);
    const operatorSession = await createSession(db, operatorUser.id, SECRET);

    const validAdmin = await validateSession(db, adminSession.token, SECRET);
    const validOperator = await validateSession(db, operatorSession.token, SECRET);

    expect(validAdmin?.user.role).toBe('ADMIN');
    expect(validOperator?.user.role).toBe('OPERATOR');

    // Operator cannot do ADMIN actions
    expect(() => requireAdmin(validOperator!.user)).toThrow(AppError);

    // Operator CAN do OPERATOR actions
    expect(() => requireOperator(validOperator!.user)).not.toThrow();

    // Admin CAN do both ADMIN and OPERATOR actions
    expect(() => requireAdmin(validAdmin!.user)).not.toThrow();
    expect(() => requireOperator(validAdmin!.user)).not.toThrow();
  });
});

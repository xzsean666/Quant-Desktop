import type { UserRecord } from '@quant/database';
import { AppError, ErrorCodes } from '@quant/shared';

export function assertUserActive(user: UserRecord): void {
  if (user.status !== 'ACTIVE') {
    throw new AppError(
      ErrorCodes.FORBIDDEN,
      `User account is ${user.status.toLowerCase()}`,
      { status: user.status }
    );
  }
}

export function requireAdmin(user: UserRecord): void {
  assertUserActive(user);
  if (user.role !== 'ADMIN') {
    throw new AppError(
      ErrorCodes.INSUFFICIENT_PERMISSIONS,
      'Admin role required for this operation',
      { required_role: 'ADMIN', current_role: user.role }
    );
  }
}

export function requireOperator(user: UserRecord): void {
  assertUserActive(user);
  if (user.role !== 'ADMIN' && user.role !== 'OPERATOR') {
    throw new AppError(
      ErrorCodes.INSUFFICIENT_PERMISSIONS,
      'Operator or Admin role required',
      { required_role: 'OPERATOR', current_role: user.role }
    );
  }
}

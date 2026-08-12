import {
  parseSessionCookie,
  validateSession,
  requireAdmin,
  requireOperator,
} from '@quant/auth';
import type { UserRecord, AdminSessionRecord } from '@quant/database';
import { AppError, ErrorCodes } from '@quant/shared';
import { getDatabase, getServerConfig, getClock } from './container';

export interface AuthenticatedAdminContext {
  user: UserRecord;
  session: AdminSessionRecord;
}

export async function authenticateAdmin(
  req: Request,
  requiredRole: 'ADMIN' | 'OPERATOR' = 'OPERATOR'
): Promise<AuthenticatedAdminContext> {
  const cookieHeader = req.headers.get('cookie');
  const token = parseSessionCookie(cookieHeader);

  if (!token) {
    throw new AppError(
      ErrorCodes.UNAUTHORIZED,
      'Authentication required: admin session cookie is missing'
    );
  }

  const db = getDatabase();
  const config = getServerConfig();
  const clock = getClock();

  const authResult = await validateSession(db, token, config.SESSION_SECRET, clock);
  if (!authResult) {
    throw new AppError(
      ErrorCodes.SESSION_EXPIRED,
      'Admin session is invalid or expired'
    );
  }

  if (requiredRole === 'ADMIN') {
    requireAdmin(authResult.user);
  } else {
    requireOperator(authResult.user);
  }

  return {
    user: authResult.user,
    session: authResult.session,
  };
}

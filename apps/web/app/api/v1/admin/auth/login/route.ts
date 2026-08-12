import { NextResponse } from 'next/server';
import { handleApiRoute } from '@/lib/composition/http-adapter';
import { getDatabase, getServerConfig, getClock } from '@/lib/composition/container';
import { AdminLoginRequestSchema, AppError, ErrorCodes } from '@quant/shared';
import { verifyPassword, createSession, formatSessionCookie } from '@quant/auth';

export async function POST(req: Request) {
  return handleApiRoute(req, async () => {
    const rawBody = await req.json();
    const input = AdminLoginRequestSchema.parse(rawBody);

    const db = getDatabase();
    const config = getServerConfig();
    const clock = getClock();

    const user = await db.users.findByEmail(input.email);
    if (!user) {
      throw new AppError(ErrorCodes.INVALID_CREDENTIALS, 'Invalid email or password');
    }

    if (user.status !== 'ACTIVE') {
      throw new AppError(ErrorCodes.FORBIDDEN, `Account is ${user.status.toLowerCase()}`);
    }

    const isValid = await verifyPassword(user.passwordHash, input.password);
    if (!isValid) {
      throw new AppError(ErrorCodes.INVALID_CREDENTIALS, 'Invalid email or password');
    }

    const { token, session } = await createSession(
      db,
      user.id,
      config.SESSION_SECRET,
      86400 * 7,
      clock
    );

    const cookieStr = formatSessionCookie(token, {
      maxAgeSeconds: 86400 * 7,
      secure: config.NODE_ENV === 'production',
    });

    const response = NextResponse.json({
      data: {
        user: {
          id: user.id,
          email: user.email,
          role: user.role,
        },
        session_id: session.id,
      },
    });

    response.headers.set('Set-Cookie', cookieStr);
    return response;
  });
}

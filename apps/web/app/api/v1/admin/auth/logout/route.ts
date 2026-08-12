import { NextResponse } from 'next/server';
import { handleApiRoute } from '@/lib/composition/http-adapter';
import { getDatabase, getClock } from '@/lib/composition/container';
import { authenticateAdmin } from '@/lib/composition/admin-guard';
import { revokeSession, formatClearSessionCookie } from '@quant/auth';

export async function POST(req: Request) {
  return handleApiRoute(req, async () => {
    const auth = await authenticateAdmin(req, 'OPERATOR');
    const db = getDatabase();
    const clock = getClock();

    await revokeSession(db, auth.session.id, clock);

    const response = NextResponse.json({
      data: { message: 'Logged out successfully' },
    });
    response.headers.set('Set-Cookie', formatClearSessionCookie());
    return response;
  });
}

import { handleApiRoute } from '@/lib/composition/http-adapter';
import { authenticateAdmin } from '@/lib/composition/admin-guard';

export async function GET(req: Request) {
  return handleApiRoute(req, async () => {
    const auth = await authenticateAdmin(req, 'OPERATOR');
    return {
      id: auth.user.id,
      email: auth.user.email,
      role: auth.user.role,
      status: auth.user.status,
    };
  });
}

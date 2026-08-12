import { handleApiRoute } from '@/lib/composition/http-adapter';
import { getDatabase } from '@/lib/composition/container';
import { authenticateAdmin } from '@/lib/composition/admin-guard';

export async function GET(req: Request) {
  return handleApiRoute(req, async () => {
    await authenticateAdmin(req, 'ADMIN');
    const db = getDatabase();
    const users = await db.users.list();
    return users.map((u) => ({
      id: u.id,
      email: u.email,
      role: u.role,
      status: u.status,
      created_at: u.createdAt.toISOString(),
    }));
  });
}

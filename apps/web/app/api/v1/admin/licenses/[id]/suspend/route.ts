import { handleApiRoute } from '@/lib/composition/http-adapter';
import { getDatabase } from '@/lib/composition/container';
import { authenticateAdmin } from '@/lib/composition/admin-guard';
import { suspendLicense } from '@/lib/application/license';

export async function POST(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  return handleApiRoute(req, async () => {
    await authenticateAdmin(req, 'ADMIN');
    const db = getDatabase();
    return suspendLicense(db, id);
  });
}

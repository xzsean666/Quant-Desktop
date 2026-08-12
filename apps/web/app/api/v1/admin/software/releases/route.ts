import { handleApiRoute } from '@/lib/composition/http-adapter';
import { getDatabase } from '@/lib/composition/container';
import { authenticateAdmin } from '@/lib/composition/admin-guard';
import { CreateSoftwareReleaseRequestSchema } from '@quant/shared';
import { listAllReleases, createSoftwareRelease } from '@/lib/application/software';

export async function GET(req: Request) {
  return handleApiRoute(req, async () => {
    await authenticateAdmin(req, 'OPERATOR');
    const db = getDatabase();
    return listAllReleases(db);
  });
}

export async function POST(req: Request) {
  return handleApiRoute(req, async () => {
    await authenticateAdmin(req, 'ADMIN');
    const rawBody = await req.json();
    const input = CreateSoftwareReleaseRequestSchema.parse(rawBody);
    const db = getDatabase();
    return createSoftwareRelease(db, input);
  });
}

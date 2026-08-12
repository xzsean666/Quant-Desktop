import { handleApiRoute } from '@/lib/composition/http-adapter';
import { getDatabase } from '@/lib/composition/container';
import { authenticateAdmin } from '@/lib/composition/admin-guard';
import { CreateDatasetVersionRequestSchema } from '@quant/shared';
import { createDatasetVersion, getDatasetDetail } from '@/lib/application/dataset';

export async function GET(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  return handleApiRoute(req, async () => {
    await authenticateAdmin(req, 'OPERATOR');
    const db = getDatabase();
    const result = await getDatasetDetail(db, id);
    return result.versions;
  });
}

export async function POST(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  return handleApiRoute(req, async () => {
    await authenticateAdmin(req, 'ADMIN');
    const rawBody = await req.json();
    const input = CreateDatasetVersionRequestSchema.parse(rawBody);
    const db = getDatabase();
    return createDatasetVersion(db, id, input);
  });
}

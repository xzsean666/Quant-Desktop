import { handleApiRoute } from '@/lib/composition/http-adapter';
import { getDatabase } from '@/lib/composition/container';
import { authenticateAdmin } from '@/lib/composition/admin-guard';
import { UpdateDatasetRequestSchema } from '@quant/shared';
import { updateDataset, getDatasetDetail } from '@/lib/application/dataset';

export async function GET(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  return handleApiRoute(req, async () => {
    await authenticateAdmin(req, 'OPERATOR');
    const db = getDatabase();
    return getDatasetDetail(db, id);
  });
}

export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  return handleApiRoute(req, async () => {
    await authenticateAdmin(req, 'ADMIN');
    const rawBody = await req.json();
    const input = UpdateDatasetRequestSchema.parse(rawBody);
    const db = getDatabase();
    return updateDataset(db, id, input);
  });
}

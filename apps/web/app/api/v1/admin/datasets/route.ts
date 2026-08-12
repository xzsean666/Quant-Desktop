import { handleApiRoute } from '@/lib/composition/http-adapter';
import { getDatabase } from '@/lib/composition/container';
import { authenticateAdmin } from '@/lib/composition/admin-guard';
import { CreateDatasetRequestSchema } from '@quant/shared';
import { listDatasets, createDataset } from '@/lib/application/dataset';

export async function GET(req: Request) {
  return handleApiRoute(req, async () => {
    await authenticateAdmin(req, 'OPERATOR');
    const db = getDatabase();
    return listDatasets(db, false);
  });
}

export async function POST(req: Request) {
  return handleApiRoute(req, async () => {
    await authenticateAdmin(req, 'ADMIN');
    const rawBody = await req.json();
    const input = CreateDatasetRequestSchema.parse(rawBody);
    const db = getDatabase();
    return createDataset(db, input);
  });
}

import { handleApiRoute } from '@/lib/composition/http-adapter';
import { getDatabase } from '@/lib/composition/container';
import { authenticateAdmin } from '@/lib/composition/admin-guard';
import { CreateFeatureRequestSchema } from '@quant/shared';
import { listFeatures, createFeature } from '@/lib/application/catalog';

export async function GET(req: Request) {
  return handleApiRoute(req, async () => {
    await authenticateAdmin(req, 'OPERATOR');
    const db = getDatabase();
    return listFeatures(db);
  });
}

export async function POST(req: Request) {
  return handleApiRoute(req, async () => {
    await authenticateAdmin(req, 'ADMIN');
    const rawBody = await req.json();
    const input = CreateFeatureRequestSchema.parse(rawBody);
    const db = getDatabase();
    return createFeature(db, input);
  });
}

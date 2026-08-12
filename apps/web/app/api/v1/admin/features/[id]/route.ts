import { handleApiRoute } from '@/lib/composition/http-adapter';
import { getDatabase } from '@/lib/composition/container';
import { authenticateAdmin } from '@/lib/composition/admin-guard';
import { UpdateFeatureRequestSchema } from '@quant/shared';
import { updateFeature } from '@/lib/application/catalog';

export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  return handleApiRoute(req, async () => {
    await authenticateAdmin(req, 'ADMIN');
    const rawBody = await req.json();
    const input = UpdateFeatureRequestSchema.parse(rawBody);
    const db = getDatabase();
    return updateFeature(db, id, input);
  });
}

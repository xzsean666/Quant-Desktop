import { handleApiRoute } from '@/lib/composition/http-adapter';
import { getDatabase } from '@/lib/composition/container';
import { authenticateAdmin } from '@/lib/composition/admin-guard';
import { UpdatePlanRequestSchema } from '@quant/shared';
import { updatePlan } from '@/lib/application/catalog';

export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  return handleApiRoute(req, async () => {
    await authenticateAdmin(req, 'ADMIN');
    const rawBody = await req.json();
    const input = UpdatePlanRequestSchema.parse(rawBody);
    const db = getDatabase();
    return updatePlan(db, id, input);
  });
}

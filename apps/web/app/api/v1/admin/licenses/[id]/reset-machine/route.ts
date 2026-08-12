import { handleApiRoute } from '@/lib/composition/http-adapter';
import { getDatabase } from '@/lib/composition/container';
import { authenticateAdmin } from '@/lib/composition/admin-guard';
import { AppError, ErrorCodes } from '@quant/shared';
import { resetMachine } from '@/lib/application/license';

export async function POST(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  return handleApiRoute(req, async () => {
    await authenticateAdmin(req, 'ADMIN');
    const rawBody = await req.json();
    const machineId = rawBody?.machine_id;

    if (!machineId || typeof machineId !== 'string') {
      throw new AppError(ErrorCodes.VALIDATION_ERROR, 'machine_id is required');
    }

    const db = getDatabase();
    await resetMachine(db, id, machineId);
    return { message: 'Machine unbonded successfully' };
  });
}

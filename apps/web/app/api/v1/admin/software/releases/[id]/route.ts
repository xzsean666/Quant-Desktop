import { handleApiRoute } from '@/lib/composition/http-adapter';
import { getDatabase } from '@/lib/composition/container';
import { authenticateAdmin } from '@/lib/composition/admin-guard';
import { AppError, ErrorCodes } from '@quant/shared';
import { updateSoftwareReleaseStatus } from '@/lib/application/software';

export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  return handleApiRoute(req, async () => {
    await authenticateAdmin(req, 'ADMIN');
    const rawBody = await req.json();
    const status = rawBody?.status;

    if (!status || !['PUBLISHED', 'DRAFT', 'DEPRECATED'].includes(status)) {
      throw new AppError(
        ErrorCodes.VALIDATION_ERROR,
        'status must be one of: PUBLISHED, DRAFT, DEPRECATED'
      );
    }

    const db = getDatabase();
    return updateSoftwareReleaseStatus(db, id, status);
  });
}

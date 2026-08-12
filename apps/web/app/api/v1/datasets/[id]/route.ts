import { handleApiRoute } from '@/lib/composition/http-adapter';
import { getDatabase } from '@/lib/composition/container';
import { getDatasetDetail } from '@/lib/application/dataset';

export async function GET(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  return handleApiRoute(req, async () => {
    const db = getDatabase();
    const result = await getDatasetDetail(db, id);
    // Desktop only sees PUBLISHED versions
    return {
      ...result.dataset,
      versions: result.versions.filter((v) => v.status === 'PUBLISHED'),
    };
  });
}

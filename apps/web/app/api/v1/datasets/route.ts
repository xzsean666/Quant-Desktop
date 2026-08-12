import { handleApiRoute } from '@/lib/composition/http-adapter';
import { getDatabase } from '@/lib/composition/container';
import { listDatasets } from '@/lib/application/dataset';

export async function GET(req: Request) {
  return handleApiRoute(req, async () => {
    const db = getDatabase();
    return listDatasets(db, true);
  });
}

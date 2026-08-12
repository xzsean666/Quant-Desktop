import { handleApiRoute } from '@/lib/composition/http-adapter';
import { getDatabase } from '@/lib/composition/container';
import { listPublishedReleases } from '@/lib/application/software';

export async function GET(req: Request) {
  return handleApiRoute(req, async () => {
    const db = getDatabase();
    return listPublishedReleases(db);
  });
}

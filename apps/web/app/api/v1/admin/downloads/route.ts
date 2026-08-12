import { handleApiRoute } from '@/lib/composition/http-adapter';
import { getDatabase } from '@/lib/composition/container';
import { authenticateAdmin } from '@/lib/composition/admin-guard';

export async function GET(req: Request) {
  return handleApiRoute(req, async () => {
    await authenticateAdmin(req, 'OPERATOR');
    const { searchParams } = new URL(req.url);
    const licenseId = searchParams.get('license_id') || undefined;
    const datasetId = searchParams.get('dataset_id') || undefined;
    const status = searchParams.get('status') || undefined;
    const limit = searchParams.get('limit') ? parseInt(searchParams.get('limit')!, 10) : 50;

    const db = getDatabase();
    const logs = await db.downloadLogs.list({
      licenseId,
      datasetId,
      status,
      limit,
    });

    return logs.map((l) => ({
      id: l.id,
      license_id: l.licenseId,
      machine_id: l.machineId,
      dataset_id: l.datasetId,
      dataset_version_id: l.datasetVersionId,
      requested_at: l.requestedAt.toISOString(),
      expires_at: l.expiresAt.toISOString(),
      status: l.status,
    }));
  });
}

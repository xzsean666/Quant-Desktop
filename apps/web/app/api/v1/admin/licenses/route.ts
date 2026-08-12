import { handleApiRoute } from '@/lib/composition/http-adapter';
import { getDatabase, getServerConfig } from '@/lib/composition/container';
import { authenticateAdmin } from '@/lib/composition/admin-guard';
import { CreateLicenseRequestSchema } from '@quant/shared';
import { listLicenses, createLicense } from '@/lib/application/license';

export async function GET(req: Request) {
  return handleApiRoute(req, async () => {
    await authenticateAdmin(req, 'OPERATOR');
    const { searchParams } = new URL(req.url);
    const productId = searchParams.get('product_id') || undefined;
    const planId = searchParams.get('plan_id') || undefined;
    const status = searchParams.get('status') || undefined;

    const db = getDatabase();
    return listLicenses(db, { productId, planId, status });
  });
}

export async function POST(req: Request) {
  return handleApiRoute(req, async () => {
    await authenticateAdmin(req, 'ADMIN');
    const rawBody = await req.json();
    const input = CreateLicenseRequestSchema.parse(rawBody);

    const db = getDatabase();
    const config = getServerConfig();

    return createLicense(db, input, config.LICENSE_KEY_PEPPER);
  });
}

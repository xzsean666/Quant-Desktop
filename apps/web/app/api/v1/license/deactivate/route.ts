import { handleApiRoute } from '@/lib/composition/http-adapter';
import { getDatabase, getServerConfig } from '@/lib/composition/container';
import { DeactivateLicenseRequestSchema } from '@quant/shared';
import { deactivateLicense } from '@/lib/application/license';

export async function POST(req: Request) {
  return handleApiRoute(req, async () => {
    const rawBody = await req.json();
    const input = DeactivateLicenseRequestSchema.parse(rawBody);

    const db = getDatabase();
    const config = getServerConfig();

    await deactivateLicense(db, input, {
      licenseKeyPepper: config.LICENSE_KEY_PEPPER,
      machineHashSecret: config.MACHINE_HASH_SECRET,
      signingPrivateKey: config.LICENSE_SIGNING_PRIVATE_KEY,
      signingKeyId: config.LICENSE_SIGNING_KEY_ID,
    });

    return new Response(null, { status: 204 });
  });
}

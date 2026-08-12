import { handleApiRoute } from '@/lib/composition/http-adapter';
import { getDatabase, getServerConfig, getClock, getRateLimiter } from '@/lib/composition/container';
import { RefreshLicenseRequestSchema, AppError, ErrorCodes } from '@quant/shared';
import { refreshLicense } from '@/lib/application/license';

export async function POST(req: Request) {
  return handleApiRoute(req, async (ctx) => {
    const rawBody = await req.json();
    const input = RefreshLicenseRequestSchema.parse(rawBody);

    const rateLimiter = getRateLimiter();
    const rateCheck = await rateLimiter.checkRateLimit(`refresh:${input.machine_id}`, 30, 60);
    if (!rateCheck.allowed) {
      throw new AppError(ErrorCodes.RATE_LIMITED, 'Too many refresh requests. Please slow down.');
    }

    const db = getDatabase();
    const config = getServerConfig();
    const clock = getClock();

    return refreshLicense(
      db,
      input,
      {
        licenseKeyPepper: config.LICENSE_KEY_PEPPER,
        machineHashSecret: config.MACHINE_HASH_SECRET,
        signingPrivateKey: config.LICENSE_SIGNING_PRIVATE_KEY,
        signingKeyId: config.LICENSE_SIGNING_KEY_ID,
      },
      clock
    );
  });
}

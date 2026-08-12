import { handleApiRoute } from '@/lib/composition/http-adapter';
import { getDatabase, getServerConfig, getClock, getRateLimiter } from '@/lib/composition/container';
import { ActivateLicenseRequestSchema, AppError, ErrorCodes } from '@quant/shared';
import { activateLicense } from '@/lib/application/license';

export async function POST(req: Request) {
  return handleApiRoute(req, async (ctx) => {
    const rawBody = await req.json();
    const input = ActivateLicenseRequestSchema.parse(rawBody);

    // Rate limiting by client IP
    const rateLimiter = getRateLimiter();
    const rateCheck = await rateLimiter.checkRateLimit(`activate:${ctx.clientIp}`, 10, 60);
    if (!rateCheck.allowed) {
      throw new AppError(ErrorCodes.RATE_LIMITED, 'Too many activation attempts. Please try again later.');
    }

    const db = getDatabase();
    const config = getServerConfig();
    const clock = getClock();

    return activateLicense(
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

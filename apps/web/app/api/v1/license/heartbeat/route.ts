import { handleApiRoute } from '@/lib/composition/http-adapter';
import { getDatabase, getServerConfig, getClock, getRateLimiter } from '@/lib/composition/container';
import { HeartbeatLicenseRequestSchema, AppError, ErrorCodes } from '@quant/shared';
import { heartbeatLicense } from '@/lib/application/license';

export async function POST(req: Request) {
  return handleApiRoute(req, async () => {
    const rawBody = await req.json();
    const input = HeartbeatLicenseRequestSchema.parse(rawBody);

    const rateLimiter = getRateLimiter();
    const rateCheck = await rateLimiter.checkRateLimit(`heartbeat:${input.machine_id}`, 60, 60);
    if (!rateCheck.allowed) {
      throw new AppError(ErrorCodes.RATE_LIMITED, 'Too many heartbeat requests.');
    }

    const db = getDatabase();
    const config = getServerConfig();
    const clock = getClock();

    return heartbeatLicense(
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

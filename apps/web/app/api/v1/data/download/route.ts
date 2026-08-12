import { handleApiRoute } from '@/lib/composition/http-adapter';
import {
  getDatabase,
  getStorage,
  getServerConfig,
  getClock,
  getRateLimiter,
} from '@/lib/composition/container';
import { DownloadDataRequestSchema, AppError, ErrorCodes } from '@quant/shared';
import { authorizeDownload } from '@/lib/application/download';

export async function POST(req: Request) {
  return handleApiRoute(req, async (ctx) => {
    const rawBody = await req.json();
    const input = DownloadDataRequestSchema.parse(rawBody);

    const rateLimiter = getRateLimiter();
    const rateCheck = await rateLimiter.checkRateLimit(`download:${input.machine_id}`, 20, 60);
    if (!rateCheck.allowed) {
      throw new AppError(ErrorCodes.RATE_LIMITED, 'Too many download requests. Please slow down.');
    }

    const db = getDatabase();
    const storage = getStorage();
    const config = getServerConfig();
    const clock = getClock();

    return authorizeDownload(
      db,
      storage,
      input,
      {
        licenseKeyPepper: config.LICENSE_KEY_PEPPER,
        machineHashSecret: config.MACHINE_HASH_SECRET,
        presignTtlSeconds: config.S3_PRESIGN_TTL_SECONDS,
      },
      {
        ip: ctx.clientIp,
        userAgent: ctx.userAgent,
      },
      clock
    );
  });
}

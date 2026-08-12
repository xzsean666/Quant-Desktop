import { handleApiRoute } from '@/lib/composition/http-adapter';
import { getDatabase, getServerConfig, getClock } from '@/lib/composition/container';
import { AppError, ErrorCodes } from '@quant/shared';
import { getLicenseStatus } from '@/lib/application/license';

export async function GET(req: Request) {
  return handleApiRoute(req, async () => {
    const key = req.headers.get('x-license-key');
    const machineId = req.headers.get('x-machine-id');
    const fingerprint = req.headers.get('x-machine-fingerprint');

    if (!key || !machineId || !fingerprint) {
      throw new AppError(
        ErrorCodes.VALIDATION_ERROR,
        'Headers X-License-Key, X-Machine-Id, and X-Machine-Fingerprint are required'
      );
    }

    const db = getDatabase();
    const config = getServerConfig();
    const clock = getClock();

    return getLicenseStatus(
      db,
      key,
      machineId,
      fingerprint,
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

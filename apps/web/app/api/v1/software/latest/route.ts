import { handleApiRoute } from '@/lib/composition/http-adapter';
import { getDatabase } from '@/lib/composition/container';
import { AppError, ErrorCodes } from '@quant/shared';
import { getLatestSoftwareRelease } from '@/lib/application/software';

export async function GET(req: Request) {
  return handleApiRoute(req, async () => {
    const { searchParams } = new URL(req.url);
    const platform = searchParams.get('platform');
    const architecture = searchParams.get('architecture');

    if (!platform || !architecture) {
      throw new AppError(
        ErrorCodes.VALIDATION_ERROR,
        'Query parameters "platform" and "architecture" are required'
      );
    }

    const db = getDatabase();
    const release = await getLatestSoftwareRelease(db, platform, architecture);
    if (!release) {
      throw new AppError(
        ErrorCodes.NOT_FOUND,
        `No published release found for platform='${platform}', arch='${architecture}'`
      );
    }

    return {
      version: release.version,
      platform: release.platform,
      architecture: release.architecture,
      download_url: release.downloadUrl,
      sha256: release.sha256,
      mandatory: release.mandatory,
      published_at: release.publishedAt?.toISOString(),
    };
  });
}

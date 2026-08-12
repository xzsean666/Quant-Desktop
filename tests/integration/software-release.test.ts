import { describe, it, expect, beforeEach } from 'vitest';
import { InMemoryDatabasePort } from '@quant/database';
import {
  createSoftwareRelease,
  getLatestSoftwareRelease,
  updateSoftwareReleaseStatus,
} from '../../apps/web/lib/application/software';

describe('Integration: Software Releases', () => {
  let db: InMemoryDatabasePort;

  beforeEach(() => {
    db = new InMemoryDatabasePort();
  });

  it('manages releases and resolves latest published version matching platform and architecture', async () => {
    // 1. Create Linux x64 release v1.0.0
    await createSoftwareRelease(db, {
      version: '1.0.0',
      platform: 'linux',
      architecture: 'x64',
      download_url: 'https://downloads.quant.local/releases/quant-1.0.0.AppImage',
      sha256: 'a'.repeat(64),
      mandatory: false,
    });

    // 2. Create Linux x64 release v1.1.0
    const rel11 = await createSoftwareRelease(db, {
      version: '1.1.0',
      platform: 'linux',
      architecture: 'x64',
      download_url: 'https://downloads.quant.local/releases/quant-1.1.0.AppImage',
      sha256: 'b'.repeat(64),
      mandatory: true,
    });

    // 3. Create Windows x64 release v1.0.0
    await createSoftwareRelease(db, {
      version: '1.0.0',
      platform: 'win32',
      architecture: 'x64',
      download_url: 'https://downloads.quant.local/releases/quant-1.0.0.exe',
      sha256: 'c'.repeat(64),
      mandatory: false,
    });

    // 4. Query latest Linux x64 -> should be v1.1.0
    const latestLinux = await getLatestSoftwareRelease(db, 'linux', 'x64');
    expect(latestLinux?.version).toBe('1.1.0');
    expect(latestLinux?.mandatory).toBe(true);

    // 5. Query latest Win32 x64 -> should be v1.0.0
    const latestWin = await getLatestSoftwareRelease(db, 'win32', 'x64');
    expect(latestWin?.version).toBe('1.0.0');

    // 6. Deprecate v1.1.0 Linux -> Query latest should fall back to v1.0.0
    await updateSoftwareReleaseStatus(db, rel11.id, 'DEPRECATED');
    const fallbackLinux = await getLatestSoftwareRelease(db, 'linux', 'x64');
    expect(fallbackLinux?.version).toBe('1.0.0');
  });
});

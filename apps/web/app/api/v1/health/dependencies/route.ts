import { NextResponse } from 'next/server';
import { getDatabase, getStorage } from '@/lib/composition/container';

export async function GET() {
  const db = getDatabase();
  const storage = getStorage();

  let dbStatus = 'HEALTHY';
  let storageStatus = 'HEALTHY';

  try {
    await db.products.findAll();
  } catch {
    dbStatus = 'UNHEALTHY';
  }

  try {
    await storage.checkObjectExists('health-check-probe-non-existent');
  } catch {
    storageStatus = 'UNHEALTHY';
  }

  const allHealthy = dbStatus === 'HEALTHY' && storageStatus === 'HEALTHY';

  return NextResponse.json(
    {
      status: allHealthy ? 'HEALTHY' : 'DEGRADED',
      timestamp: new Date().toISOString(),
      dependencies: {
        database: dbStatus,
        storage: storageStatus,
      },
    },
    { status: allHealthy ? 200 : 503 }
  );
}

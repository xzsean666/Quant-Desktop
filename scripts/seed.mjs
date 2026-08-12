import { PrismaClient } from '@prisma/client';
import { PrismaDatabasePort, seedDatabase } from '../packages/database/dist/index.js';
import { hashPassword } from '../packages/auth/dist/index.js';

async function main() {
  console.log('Seeding Quant License Server database...');
  const prisma = new PrismaClient();
  const db = new PrismaDatabasePort(prisma);

  const adminPassword = process.env.ADMIN_INITIAL_PASSWORD || 'AdminPassword123!';
  const passwordHash = await hashPassword(adminPassword);

  await seedDatabase(db, {
    adminEmail: process.env.ADMIN_INITIAL_EMAIL || 'admin@quant.local',
    adminPasswordHash: passwordHash,
  });

  console.log('Database seeded successfully!');
  await prisma.$disconnect();
}

main().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});

import { seedDatabase } from '../lib/seed';
import { prisma } from '../lib/db';

async function main() {
  await seedDatabase();
}

main()
  .catch((e) => {
    console.error('Error seeding database:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

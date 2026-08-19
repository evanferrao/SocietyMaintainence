import { PrismaClient } from '@prisma/client';
import { Role } from '../lib/types';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  const adminEmail = process.env.ADMIN_EMAIL || 'admin@example.com';
  const adminPassword = process.env.ADMIN_PASSWORD || 'admin123';
  const hashedPassword = await bcrypt.hash(adminPassword, 10);

  console.log(`Seeding admin account: ${adminEmail}`);

  const admin = await prisma.user.upsert({
    where: { email: adminEmail },
    update: {
      password: hashedPassword,
      role: Role.ADMIN,
    },
    create: {
      name: 'Society Admin',
      email: adminEmail,
      password: hashedPassword,
      role: Role.ADMIN,
    },
  });

  console.log(`Admin account ready: ${admin.email} (Role: ${admin.role})`);

  // Also create a sample resident for easy placement grading/testing
  const residentEmail = 'resident@example.com';
  const residentPassword = await bcrypt.hash('resident123', 10);

  const resident = await prisma.user.upsert({
    where: { email: residentEmail },
    update: {
      password: residentPassword,
      role: Role.RESIDENT,
    },
    create: {
      name: 'John Doe (Flat 402)',
      email: residentEmail,
      password: residentPassword,
      role: Role.RESIDENT,
    },
  });

  console.log(`Sample resident ready: ${resident.email} (Role: ${resident.role})`);
}

main()
  .catch((e) => {
    console.error('Error seeding database:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

import { PrismaClient } from '@prisma/client';
import { Role, Status, Priority } from '../lib/types';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient({
  datasources: process.env.DATABASE_URL
    ? {
        db: {
          url: process.env.DATABASE_URL,
        },
      }
    : undefined,
});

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
      name: 'Society Admin (Management)',
      email: adminEmail,
      password: hashedPassword,
      role: Role.ADMIN,
    },
  });

  console.log(`Admin account ready: ${admin.email} (Role: ${admin.role})`);

  // Sample resident 1
  const residentEmail = 'resident@example.com';
  const residentPassword = await bcrypt.hash('resident123', 10);

  const resident1 = await prisma.user.upsert({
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

  // Sample resident 2
  const resident2Email = 'alice@example.com';
  const resident2Password = await bcrypt.hash('resident123', 10);

  const resident2 = await prisma.user.upsert({
    where: { email: resident2Email },
    update: {
      password: resident2Password,
      role: Role.RESIDENT,
    },
    create: {
      name: 'Alice Smith (Flat 205)',
      email: resident2Email,
      password: resident2Password,
      role: Role.RESIDENT,
    },
  });

  console.log(`Sample residents ready: ${resident1.email}, ${resident2.email}`);

  // Seed Notices
  const existingNotices = await prisma.notice.count();
  if (existingNotices === 0) {
    console.log('Seeding initial notices...');
    await prisma.notice.createMany({
      data: [
        {
          title: '⚠️ Scheduled Water Tank Cleaning & Supply Interruption',
          content: 'The overhead water tanks for Wings A, B, and C will undergo annual deep cleaning on Saturday between 9:00 AM and 2:00 PM. Please store adequate water for morning usage.',
          isImportant: true,
          authorId: admin.id,
          createdAt: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000),
        },
        {
          title: 'Annual General Body Meeting (AGM) Notice',
          content: 'The Annual General Body Meeting for all society flat owners is scheduled for next Sunday at 6:30 PM in the Clubhouse. Agenda points include fire audit review and clubhouse painting.',
          isImportant: false,
          authorId: admin.id,
          createdAt: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000),
        },
      ],
    });
  }

  // Seed sample Complaints if none exist
  const existingComplaints = await prisma.complaint.count();
  if (existingComplaints === 0) {
    console.log('Seeding sample complaints with full lifecycle history...');

    // 1. Overdue Complaint (> 4 days old, status OPEN)
    const overdueComplaint = await prisma.complaint.create({
      data: {
        residentId: resident1.id,
        category: 'Plumbing',
        description: 'Main water inlet valve is leaking continuously near the basement pump room. Water is pooling around the electrical panel.',
        priority: Priority.HIGH,
        status: Status.OPEN,
        createdAt: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000),
        history: {
          create: [
            {
              oldStatus: Status.OPEN,
              newStatus: Status.OPEN,
              note: 'Complaint registered by resident with High urgency',
              changedBy: 'John Doe (Resident)',
              createdAt: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000),
            },
          ],
        },
      },
    });

    // 2. In-Progress Complaint with multi-step timeline
    const inProgressComplaint = await prisma.complaint.create({
      data: {
        residentId: resident2.id,
        category: 'Electrical',
        description: 'Common corridor lights and emergency exit signs on 2nd floor are flickering and tripping the MCB.',
        priority: Priority.MEDIUM,
        status: Status.IN_PROGRESS,
        createdAt: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000),
        history: {
          create: [
            {
              oldStatus: Status.OPEN,
              newStatus: Status.OPEN,
              note: 'Complaint logged',
              changedBy: 'Alice Smith (Resident)',
              createdAt: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000),
            },
            {
              oldStatus: Status.OPEN,
              newStatus: Status.IN_PROGRESS,
              note: 'Technician Rajesh assigned. Replacement MCB ordered.',
              changedBy: 'Society Admin (Management)',
              createdAt: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000),
            },
          ],
        },
      },
    });

    // 3. Resolved Complaint with full resolution details
    const resolvedComplaint = await prisma.complaint.create({
      data: {
        residentId: resident1.id,
        category: 'Cleaning',
        description: 'Garbage disposal chute blocked on 4th floor landing. Causing foul odor.',
        priority: Priority.LOW,
        status: Status.RESOLVED,
        createdAt: new Date(Date.now() - 4 * 24 * 60 * 60 * 1000),
        resolvedAt: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000),
        history: {
          create: [
            {
              oldStatus: Status.OPEN,
              newStatus: Status.OPEN,
              note: 'Complaint registered',
              changedBy: 'John Doe (Resident)',
              createdAt: new Date(Date.now() - 4 * 24 * 60 * 60 * 1000),
            },
            {
              oldStatus: Status.OPEN,
              newStatus: Status.IN_PROGRESS,
              note: 'Sanitation staff dispatched to unblock chute.',
              changedBy: 'Society Admin (Management)',
              createdAt: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000),
            },
            {
              oldStatus: Status.IN_PROGRESS,
              newStatus: Status.RESOLVED,
              note: 'Chute blockage cleared, area washed and disinfected.',
              changedBy: 'Society Admin (Management)',
              createdAt: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000),
            },
          ],
        },
      },
    });

    // 4. Fresh Open Complaint
    await prisma.complaint.create({
      data: {
        residentId: resident2.id,
        category: 'Security',
        description: 'Visitor boom barrier sensor is not detecting vehicles reliably at Gate 2.',
        priority: Priority.MEDIUM,
        status: Status.OPEN,
        createdAt: new Date(Date.now() - 2 * 60 * 60 * 1000), // 2 hours ago
        history: {
          create: [
            {
              oldStatus: Status.OPEN,
              newStatus: Status.OPEN,
              note: 'Complaint logged',
              changedBy: 'Alice Smith (Resident)',
              createdAt: new Date(Date.now() - 2 * 60 * 60 * 1000),
            },
          ],
        },
      },
    });

    console.log('Sample complaints & timeline histories seeded successfully!');
  }

  console.log('All seeding tasks completed.');
}

main()
  .catch((e) => {
    console.error('Error seeding database:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

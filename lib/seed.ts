import { prisma } from '@/lib/db';
import { Role, Status, Priority } from '@/lib/types';
import bcrypt from 'bcryptjs';
import { execSync } from 'node:child_process';

export async function ensureDatabaseSchema() {
  console.log('[Seed] Ensuring database schema and tables exist...');

  // Attempt 1: Use Prisma CLI db push
  try {
    execSync('npx prisma db push --accept-data-loss --skip-generate', {
      stdio: 'pipe',
      env: { ...process.env },
    });
    console.log('[Seed] Schema verified via prisma db push');
    return;
  } catch (cliErr) {
    console.warn('[Seed] prisma db push CLI failed or restricted, falling back to direct DDL...', cliErr);
  }

  // Attempt 2: Direct DDL execution via prisma.$executeRawUnsafe
  try {
    const dbUrl = (process.env.DATABASE_URL || '').toLowerCase();
    const isPostgres = dbUrl.startsWith('postgres') || process.env.DATABASE_TYPE === 'postgresql';

    if (isPostgres) {
      await prisma.$executeRawUnsafe(`
        CREATE TABLE IF NOT EXISTS "User" (
          "id" TEXT NOT NULL PRIMARY KEY,
          "name" TEXT NOT NULL,
          "email" TEXT NOT NULL,
          "password" TEXT NOT NULL,
          "role" TEXT NOT NULL DEFAULT 'RESIDENT',
          "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
          "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
        );
        CREATE UNIQUE INDEX IF NOT EXISTS "User_email_key" ON "User"("email");

        CREATE TABLE IF NOT EXISTS "Complaint" (
          "id" TEXT NOT NULL PRIMARY KEY,
          "residentId" TEXT NOT NULL,
          "category" TEXT NOT NULL,
          "description" TEXT NOT NULL,
          "photoUrl" TEXT,
          "priority" TEXT NOT NULL DEFAULT 'LOW',
          "status" TEXT NOT NULL DEFAULT 'OPEN',
          "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
          "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
          "resolvedAt" TIMESTAMP(3),
          CONSTRAINT "Complaint_residentId_fkey" FOREIGN KEY ("residentId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE
        );

        CREATE TABLE IF NOT EXISTS "ComplaintHistory" (
          "id" TEXT NOT NULL PRIMARY KEY,
          "complaintId" TEXT NOT NULL,
          "oldStatus" TEXT NOT NULL,
          "newStatus" TEXT NOT NULL,
          "note" TEXT,
          "changedBy" TEXT NOT NULL,
          "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
          CONSTRAINT "ComplaintHistory_complaintId_fkey" FOREIGN KEY ("complaintId") REFERENCES "Complaint"("id") ON DELETE CASCADE ON UPDATE CASCADE
        );

        CREATE TABLE IF NOT EXISTS "Notice" (
          "id" TEXT NOT NULL PRIMARY KEY,
          "title" TEXT NOT NULL,
          "content" TEXT NOT NULL,
          "isImportant" BOOLEAN NOT NULL DEFAULT false,
          "authorId" TEXT NOT NULL,
          "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
          "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
          CONSTRAINT "Notice_authorId_fkey" FOREIGN KEY ("authorId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE
        );
      `);
    } else {
      // SQLite
      await prisma.$executeRawUnsafe(`
        CREATE TABLE IF NOT EXISTS "User" (
          "id" TEXT NOT NULL PRIMARY KEY,
          "name" TEXT NOT NULL,
          "email" TEXT NOT NULL,
          "password" TEXT NOT NULL,
          "role" TEXT NOT NULL DEFAULT 'RESIDENT',
          "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
          "updatedAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
        );
      `);
      await prisma.$executeRawUnsafe(`
        CREATE UNIQUE INDEX IF NOT EXISTS "User_email_key" ON "User"("email");
      `);
      await prisma.$executeRawUnsafe(`
        CREATE TABLE IF NOT EXISTS "Complaint" (
          "id" TEXT NOT NULL PRIMARY KEY,
          "residentId" TEXT NOT NULL,
          "category" TEXT NOT NULL,
          "description" TEXT NOT NULL,
          "photoUrl" TEXT,
          "priority" TEXT NOT NULL DEFAULT 'LOW',
          "status" TEXT NOT NULL DEFAULT 'OPEN',
          "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
          "updatedAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
          "resolvedAt" DATETIME,
          CONSTRAINT "Complaint_residentId_fkey" FOREIGN KEY ("residentId") REFERENCES "User" ("id") ON DELETE CASCADE ON UPDATE CASCADE
        );
      `);
      await prisma.$executeRawUnsafe(`
        CREATE TABLE IF NOT EXISTS "ComplaintHistory" (
          "id" TEXT NOT NULL PRIMARY KEY,
          "complaintId" TEXT NOT NULL,
          "oldStatus" TEXT NOT NULL,
          "newStatus" TEXT NOT NULL,
          "note" TEXT,
          "changedBy" TEXT NOT NULL,
          "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
          CONSTRAINT "ComplaintHistory_complaintId_fkey" FOREIGN KEY ("complaintId") REFERENCES "Complaint" ("id") ON DELETE CASCADE ON UPDATE CASCADE
        );
      `);
      await prisma.$executeRawUnsafe(`
        CREATE TABLE IF NOT EXISTS "Notice" (
          "id" TEXT NOT NULL PRIMARY KEY,
          "title" TEXT NOT NULL,
          "content" TEXT NOT NULL,
          "isImportant" BOOLEAN NOT NULL DEFAULT 0,
          "authorId" TEXT NOT NULL,
          "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
          "updatedAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
          CONSTRAINT "Notice_authorId_fkey" FOREIGN KEY ("authorId") REFERENCES "User" ("id") ON DELETE CASCADE ON UPDATE CASCADE
        );
      `);
    }
    console.log('[Seed] Schema created via direct DDL execution');
  } catch (ddlErr) {
    console.error('[Seed] Direct DDL failed:', ddlErr);
  }
}

export async function seedDatabase() {
  await ensureDatabaseSchema();

  console.log('[Seed] Starting database seed with Indian demo dataset...');

  // 1. Seed Admin User
  const adminEmail = process.env.ADMIN_EMAIL || 'admin@example.com';
  const adminPassword = process.env.ADMIN_PASSWORD || 'admin123';
  const hashedAdminPassword = await bcrypt.hash(adminPassword, 10);

  const admin = await prisma.user.upsert({
    where: { email: adminEmail },
    update: {
      name: 'Evan Ferrao',
      password: hashedAdminPassword,
      role: Role.ADMIN,
    },
    create: {
      name: 'Evan Ferrao',
      email: adminEmail,
      password: hashedAdminPassword,
      role: Role.ADMIN,
    },
  });

  console.log(`[Seed] Admin account ready: ${admin.name} (${admin.email})`);

  // 2. Seed 15 Normal Resident Users (Indian names)
  const defaultResidentPassword = await bcrypt.hash('resident123', 10);

  const residentDefinitions = [
    { name: 'Aarav Sharma (Flat 101)', email: 'resident@example.com' }, // Primary demo login
    { name: 'Priya Patel (Flat 104)', email: 'priya.patel@example.com' },
    { name: 'Rohan Verma (Flat 202)', email: 'rohan.verma@example.com' },
    { name: 'Ananya Iyer (Flat 205)', email: 'ananya.iyer@example.com' },
    { name: 'Vikram Malhotra (Flat 301)', email: 'vikram.malhotra@example.com' },
    { name: 'Sneha Kulkarni (Flat 304)', email: 'sneha.kulkarni@example.com' },
    { name: 'Rajesh Gupta (Flat 402)', email: 'rajesh.gupta@example.com' },
    { name: 'Kavita Reddy (Flat 405)', email: 'kavita.reddy@example.com' },
    { name: 'Amitabh Das (Flat 502)', email: 'amitabh.das@example.com' },
    { name: 'Pooja Nair (Flat 505)', email: 'pooja.nair@example.com' },
    { name: 'Karan Mehta (Flat 601)', email: 'karan.mehta@example.com' },
    { name: 'Deepika Joshi (Flat 604)', email: 'deepika.joshi@example.com' },
    { name: 'Suresh Rao (Flat 702)', email: 'suresh.rao@example.com' },
    { name: 'Neha Choudhury (Flat 801)', email: 'neha.choudhury@example.com' },
    { name: 'Manoj Tiwari (Flat 903)', email: 'manoj.tiwari@example.com' },
  ];

  const seededResidents: Record<string, { id: string; name: string; email: string }> = {};

  for (const resDef of residentDefinitions) {
    const user = await prisma.user.upsert({
      where: { email: resDef.email },
      update: {
        name: resDef.name,
        password: defaultResidentPassword,
        role: Role.RESIDENT,
      },
      create: {
        name: resDef.name,
        email: resDef.email,
        password: defaultResidentPassword,
        role: Role.RESIDENT,
      },
    });
    seededResidents[resDef.email] = user;
  }

  console.log(`[Seed] 15 Resident accounts ready (Password: resident123)`);

  // 3. Clear existing complaints & notices for clean demo state
  await prisma.complaintHistory.deleteMany();
  await prisma.complaint.deleteMany();
  await prisma.notice.deleteMany();

  // 4. Seed Random / Realistic Notices
  console.log('[Seed] Seeding society notices...');
  await prisma.notice.createMany({
    data: [
      {
        title: 'Mandatory Annual Fire Safety Drill and Equipment Audit',
        content: 'Dear Residents, the Municipal Fire Department will conduct a comprehensive fire safety audit and mock evacuation drill on Sunday at 10:30 AM. Elevators will be grounded during the 30-minute exercise. Please cooperate with the volunteer marshals.',
        isImportant: true,
        authorId: admin.id,
        createdAt: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000), // 1 day ago
      },
      {
        title: 'Overhead Water Tank Deep Cleaning Schedule (Towers A and B)',
        content: 'Annual chemical and UV deep cleaning of the overhead domestic and drinking water storage tanks is scheduled for this Saturday between 8:00 AM and 2:00 PM. Water supply will remain paused during this window. Residents are requested to store adequate water.',
        isImportant: true,
        authorId: admin.id,
        createdAt: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000), // 3 days ago
      },
      {
        title: 'Society Diwali Celebration and Cultural Evening - Registration Open',
        content: 'The Cultural Committee is thrilled to announce the Annual Diwali Grand Celebration on Friday evening at the Central Amphitheatre. Stalls for traditional sweets, handicrafts, and children games are open for booking. Cultural performance registrations close this Wednesday.',
        isImportant: false,
        authorId: admin.id,
        createdAt: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000), // 5 days ago
      },
      {
        title: 'Resident RFID Fast-Track Stickers and Visitor Parking Protocol',
        content: 'To prevent unauthorized parking in resident bays, security will strictly enforce designated visitor slots V1-V20. Residents whose vehicles do not yet have RFID fast-track stickers can collect them from the Management Office between 6:00 PM and 9:00 PM on weekdays.',
        isImportant: false,
        authorId: admin.id,
        createdAt: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000), // 7 days ago
      },
      {
        title: 'Waste Segregation and Recycling Guidelines (Wet, Dry, and Hazardous)',
        content: 'Residents are reminded that dry recyclables and wet kitchen compost must be kept in separate color-coded bins. Housekeeping will refuse unsegregated trash as per Municipal Solid Waste bylaws.',
        isImportant: false,
        authorId: admin.id,
        createdAt: new Date(Date.now() - 9 * 24 * 60 * 60 * 1000), // 9 days ago
      },
      {
        title: 'Clubhouse Swimming Pool Tile Maintenance Notice',
        content: 'The society swimming pool and gymnasium will be closed for quarterly tile regrouting and filter medium replacement this coming Monday.',
        isImportant: false,
        authorId: admin.id,
        createdAt: new Date(Date.now() - 12 * 24 * 60 * 60 * 1000), // 12 days ago
      },
      {
        title: 'Backup Generator Load Test (15-Minute Drill)',
        content: 'Routine monthly diesel generator load testing will be conducted on Thursday at 4:00 PM. Expect momentary power switchover flickers.',
        isImportant: false,
        authorId: admin.id,
        createdAt: new Date(Date.now() - 15 * 24 * 60 * 60 * 1000), // 15 days ago
      },
    ],
  });
  console.log(`[Seed] 7 Society notices seeded`);

  // 5. Seed Realistic Complaints across some of the users
  console.log('[Seed] Seeding sample complaints with lifecycle audit timelines...');

  // Complaint 1: Aarav Sharma (Overdue High-Priority Plumbing)
  await prisma.complaint.create({
    data: {
      residentId: seededResidents['resident@example.com'].id,
      category: 'Plumbing',
      description: 'Main water inlet valve near Basement Pump 2 is leaking continuously. Water is pooling around the electrical meter panel.',
      priority: Priority.HIGH,
      status: Status.OPEN,
      createdAt: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000), // 5 days ago (> 3 days -> Overdue)
      history: {
        create: [
          {
            oldStatus: Status.OPEN,
            newStatus: Status.OPEN,
            note: 'High-urgency complaint registered by resident regarding basement leakage.',
            changedBy: 'Aarav Sharma (Flat 101)',
            createdAt: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000),
          },
        ],
      },
    },
  });

  // Complaint 2: Priya Patel (In-Progress Medium-Priority Electrical)
  await prisma.complaint.create({
    data: {
      residentId: seededResidents['priya.patel@example.com'].id,
      category: 'Electrical',
      description: 'Corridor light fixture outside Flat 104 is short-circuiting and tripping the floor MCB breaker.',
      priority: Priority.MEDIUM,
      status: Status.IN_PROGRESS,
      createdAt: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000), // 2 days ago
      history: {
        create: [
          {
            oldStatus: Status.OPEN,
            newStatus: Status.OPEN,
            note: 'Complaint logged by resident.',
            changedBy: 'Priya Patel (Flat 104)',
            createdAt: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000),
          },
          {
            oldStatus: Status.OPEN,
            newStatus: Status.IN_PROGRESS,
            note: 'Electrician Suresh assigned. Replacement MCB and insulated wiring ordered.',
            changedBy: 'Evan Ferrao',
            createdAt: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000),
          },
        ],
      },
    },
  });

  // Complaint 3: Vikram Malhotra (In-Progress High-Priority Water Supply)
  await prisma.complaint.create({
    data: {
      residentId: seededResidents['vikram.malhotra@example.com'].id,
      category: 'Water',
      description: 'Low water pressure in kitchen and utility washroom during peak morning supply hours (7:00 AM - 9:00 AM).',
      priority: Priority.HIGH,
      status: Status.IN_PROGRESS,
      createdAt: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000), // 1 day ago
      history: {
        create: [
          {
            oldStatus: Status.OPEN,
            newStatus: Status.OPEN,
            note: 'Complaint registered by resident.',
            changedBy: 'Vikram Malhotra (Flat 301)',
            createdAt: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000),
          },
          {
            oldStatus: Status.OPEN,
            newStatus: Status.IN_PROGRESS,
            note: 'Plumbing contractor inspecting overhead booster pump pressure regulator switch.',
            changedBy: 'Evan Ferrao',
            createdAt: new Date(Date.now() - 16 * 60 * 60 * 1000),
          },
        ],
      },
    },
  });

  // Complaint 4: Sneha Kulkarni (Resolved Low-Priority Cleaning)
  await prisma.complaint.create({
    data: {
      residentId: seededResidents['sneha.kulkarni@example.com'].id,
      category: 'Cleaning',
      description: 'Garbage disposal chute blocked on 3rd floor landing causing foul odor in common lobby.',
      priority: Priority.LOW,
      status: Status.RESOLVED,
      createdAt: new Date(Date.now() - 4 * 24 * 60 * 60 * 1000),
      resolvedAt: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000),
      history: {
        create: [
          {
            oldStatus: Status.OPEN,
            newStatus: Status.OPEN,
            note: 'Complaint registered by resident.',
            changedBy: 'Sneha Kulkarni (Flat 304)',
            createdAt: new Date(Date.now() - 4 * 24 * 60 * 60 * 1000),
          },
          {
            oldStatus: Status.OPEN,
            newStatus: Status.IN_PROGRESS,
            note: 'Housekeeping crew dispatched to clear chute blockage.',
            changedBy: 'Evan Ferrao',
            createdAt: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000),
          },
          {
            oldStatus: Status.IN_PROGRESS,
            newStatus: Status.RESOLVED,
            note: 'Chute blockage cleared, area power-washed and disinfected.',
            changedBy: 'Evan Ferrao',
            createdAt: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000),
          },
        ],
      },
    },
  });

  // Complaint 5: Rajesh Gupta (Resolved Medium-Priority Parking)
  await prisma.complaint.create({
    data: {
      residentId: seededResidents['rajesh.gupta@example.com'].id,
      category: 'Parking',
      description: 'Unauthorized silver sedan parked in allocated resident slot B-24 without visitor sticker.',
      priority: Priority.MEDIUM,
      status: Status.RESOLVED,
      createdAt: new Date(Date.now() - 6 * 24 * 60 * 60 * 1000),
      resolvedAt: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000),
      history: {
        create: [
          {
            oldStatus: Status.OPEN,
            newStatus: Status.OPEN,
            note: 'Complaint registered.',
            changedBy: 'Rajesh Gupta (Flat 402)',
            createdAt: new Date(Date.now() - 6 * 24 * 60 * 60 * 1000),
          },
          {
            oldStatus: Status.OPEN,
            newStatus: Status.IN_PROGRESS,
            note: 'Main gate security checking visitor register for car license plate.',
            changedBy: 'Evan Ferrao',
            createdAt: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000),
          },
          {
            oldStatus: Status.IN_PROGRESS,
            newStatus: Status.RESOLVED,
            note: 'Guest identified and vehicle relocated to Visitor Bay V-14.',
            changedBy: 'Evan Ferrao',
            createdAt: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000),
          },
        ],
      },
    },
  });

  // Complaint 6: Amitabh Das (Overdue High-Priority Security)
  await prisma.complaint.create({
    data: {
      residentId: seededResidents['amitabh.das@example.com'].id,
      category: 'Security',
      description: 'CCTV camera 4 covering Tower A rear emergency staircase is offline on the security console.',
      priority: Priority.HIGH,
      status: Status.OPEN,
      createdAt: new Date(Date.now() - 4 * 24 * 60 * 60 * 1000), // 4 days ago (> 3 days -> Overdue)
      history: {
        create: [
          {
            oldStatus: Status.OPEN,
            newStatus: Status.OPEN,
            note: 'Urgent security concern logged by resident.',
            changedBy: 'Amitabh Das (Flat 502)',
            createdAt: new Date(Date.now() - 4 * 24 * 60 * 60 * 1000),
          },
        ],
      },
    },
  });

  // Complaint 7: Pooja Nair (Fresh Open Low-Priority Clubhouse/Other)
  await prisma.complaint.create({
    data: {
      residentId: seededResidents['pooja.nair@example.com'].id,
      category: 'Other',
      description: 'Clubhouse gym treadmill #2 belt slips when running above speed 8.',
      priority: Priority.LOW,
      status: Status.OPEN,
      createdAt: new Date(Date.now() - 4 * 60 * 60 * 1000), // 4 hours ago
      history: {
        create: [
          {
            oldStatus: Status.OPEN,
            newStatus: Status.OPEN,
            note: 'Complaint registered by resident.',
            changedBy: 'Pooja Nair (Flat 505)',
            createdAt: new Date(Date.now() - 4 * 60 * 60 * 1000),
          },
        ],
      },
    },
  });

  // Complaint 8: Deepika Joshi (In-Progress Medium-Priority Cleaning)
  await prisma.complaint.create({
    data: {
      residentId: seededResidents['deepika.joshi@example.com'].id,
      category: 'Cleaning',
      description: 'Fallen leaves and rainwater stagnation near the children sand pit and swings area.',
      priority: Priority.MEDIUM,
      status: Status.IN_PROGRESS,
      createdAt: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000), // 1 day ago
      history: {
        create: [
          {
            oldStatus: Status.OPEN,
            newStatus: Status.OPEN,
            note: 'Complaint registered.',
            changedBy: 'Deepika Joshi (Flat 604)',
            createdAt: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000),
          },
          {
            oldStatus: Status.OPEN,
            newStatus: Status.IN_PROGRESS,
            note: 'Garden maintenance team scheduled for morning drain clearing.',
            changedBy: 'Evan Ferrao',
            createdAt: new Date(Date.now() - 14 * 60 * 60 * 1000),
          },
        ],
      },
    },
  });

  // Complaint 9: Suresh Rao (Fresh Open Medium-Priority Electrical)
  await prisma.complaint.create({
    data: {
      residentId: seededResidents['suresh.rao@example.com'].id,
      category: 'Electrical',
      description: 'Intercom receiver unit in living room not ringing when security calls from the main gate.',
      priority: Priority.MEDIUM,
      status: Status.OPEN,
      createdAt: new Date(Date.now() - 6 * 60 * 60 * 1000), // 6 hours ago
      history: {
        create: [
          {
            oldStatus: Status.OPEN,
            newStatus: Status.OPEN,
            note: 'Complaint logged.',
            changedBy: 'Suresh Rao (Flat 702)',
            createdAt: new Date(Date.now() - 6 * 60 * 60 * 1000),
          },
        ],
      },
    },
  });

  console.log(`[Seed] 9 Diverse complaints seeded with audit timelines`);
  console.log('[Seed] Database demo seeding completed successfully.');

  return {
    success: true,
    message: 'Demo dataset seeded successfully',
    admin: { name: admin.name, email: admin.email },
    residentsCount: residentDefinitions.length,
    noticesCount: 7,
    complaintsCount: 9,
  };
}

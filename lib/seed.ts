import { prisma } from '@/lib/db';
import { Role, Status, Priority } from '@/lib/types';
import bcrypt from 'bcryptjs';
import { execSync } from 'node:child_process';

if (!process.env.DATABASE_URL) {
  process.env.DATABASE_URL = 'file:./dev.db';
}

/**
 * Check if current configured database provider is SQLite.
 */
export function isSqliteDatabase(): boolean {
  const dbType = (process.env.DATABASE_TYPE || '').trim().toLowerCase();
  const dbUrl = (process.env.DATABASE_URL || '').trim().toLowerCase();

  if (dbType === 'sqlite') return true;
  if (dbType === 'postgresql' || dbType === 'postgres' || dbType === 'pg') return false;
  if (dbUrl.startsWith('postgres://') || dbUrl.startsWith('postgresql://')) return false;
  if (dbUrl.startsWith('file:') || dbUrl.includes('.db') || dbUrl === '') return true;

  return true;
}

/**
 * Check if current configured database provider is PostgreSQL.
 */
export function isPostgresDatabase(): boolean {
  return !isSqliteDatabase();
}

/**
 * Calculates a Date object offset from current execution time by days, hours, and minutes.
 */
export function getRelativeDate(options: {
  days?: number;
  hours?: number;
  minutes?: number;
  setTime?: { hour: number; minute: number };
}): Date {
  const date = new Date();
  if (options.days !== undefined) {
    date.setDate(date.getDate() + options.days);
  }
  if (options.hours !== undefined) {
    date.setHours(date.getHours() + options.hours);
  }
  if (options.minutes !== undefined) {
    date.setMinutes(date.getMinutes() + options.minutes);
  }
  if (options.setTime) {
    date.setHours(options.setTime.hour, options.setTime.minute, 0, 0);
  }
  return date;
}

/**
 * Formats a Date or day offset into a human-friendly string for notice titles/descriptions,
 * e.g., "Sunday, 23 Aug", "this Wednesday, 26 Aug"
 */
export function formatUpcomingDay(daysAhead: number): string {
  const d = getRelativeDate({ days: daysAhead });
  const dayNames = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  return `${dayNames[d.getDay()]}, ${d.getDate()} ${monthNames[d.getMonth()]}`;
}

export async function ensureDatabaseSchema() {
  console.log('[Seed] Ensuring database schema and tables exist...');

  // Primary: Direct DDL execution via prisma.$executeRawUnsafe (fast & robust in all environments)
  try {
    const isPostgres = isPostgresDatabase();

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
    console.log('[Seed] Schema verified via direct DDL execution');
    return;
  } catch (ddlErr) {
    console.warn('[Seed] Direct DDL notice, falling back to CLI push...', ddlErr);
  }

  // Fallback: Use Prisma CLI db push
  try {
    execSync('npx prisma db push --accept-data-loss --skip-generate', {
      stdio: 'pipe',
      env: { ...process.env },
    });
    console.log('[Seed] Schema verified via prisma db push');
  } catch (cliErr) {
    console.warn('[Seed] CLI push fallback notice:', cliErr);
  }
}

/**
 * Automatically seeds the database if SQLite is detected.
 * Strictly skips if running on PostgreSQL.
 */
export async function autoSeedIfSqlite(options?: { force?: boolean }) {
  if (!isSqliteDatabase()) {
    console.log('[AutoSeed] PostgreSQL detected. Auto-seeding is skipped (production safety guard).');
    return { seeded: false, reason: 'postgresql_skipped' };
  }

  try {
    if (!options?.force) {
      const userCount = await prisma.user.count().catch(() => 0);
      if (userCount > 0) {
        console.log(`[AutoSeed] SQLite database already populated (${userCount} users found).`);
        return { seeded: false, reason: 'already_populated', userCount };
      }
    }

    console.log('[AutoSeed] SQLite database initialized. Seeding demo dataset with dynamic current dates...');
    const result = await seedDatabase();
    return { seeded: true, result };
  } catch (error) {
    console.error('[AutoSeed] Error during auto-seeding SQLite database:', error);
    return { seeded: false, error: error instanceof Error ? error.message : 'Unknown seed error' };
  }
}

export async function seedDatabase() {
  await ensureDatabaseSchema();

  console.log('[Seed] Starting database seed with dynamic current dates...');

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

  // 4. Seed Random / Realistic Notices with Dynamic Dates
  console.log('[Seed] Seeding society notices with dynamic calendar dates...');
  await prisma.notice.createMany({
    data: [
      {
        title: 'Mandatory Annual Fire Safety Drill and Equipment Audit',
        content: `Dear Residents, the Municipal Fire Department will conduct a comprehensive fire safety audit and mock evacuation drill on upcoming ${formatUpcomingDay(3)} at 10:30 AM. Elevators will be grounded during the 30-minute exercise. Please cooperate with the volunteer marshals.`,
        isImportant: true,
        authorId: admin.id,
        createdAt: getRelativeDate({ days: -1, setTime: { hour: 9, minute: 30 } }), // 1 day ago
      },
      {
        title: 'Overhead Water Tank Deep Cleaning Schedule (Towers A and B)',
        content: `Annual chemical and UV deep cleaning of the overhead domestic and drinking water storage tanks is scheduled for this ${formatUpcomingDay(2)} between 8:00 AM and 2:00 PM. Water supply will remain paused during this window. Residents are requested to store adequate water.`,
        isImportant: true,
        authorId: admin.id,
        createdAt: getRelativeDate({ days: -3, setTime: { hour: 11, minute: 0 } }), // 3 days ago
      },
      {
        title: 'Society Community Cultural Evening - Registration Open',
        content: `The Cultural Committee is thrilled to announce the Annual Community Cultural Evening & Gathering on ${formatUpcomingDay(5)} at the Central Amphitheatre. Stalls for traditional food, handicrafts, and children games are open for booking. Cultural performance registrations close this ${formatUpcomingDay(2)}.`,
        isImportant: false,
        authorId: admin.id,
        createdAt: getRelativeDate({ days: -5, setTime: { hour: 14, minute: 15 } }), // 5 days ago
      },
      {
        title: 'Resident RFID Fast-Track Stickers and Visitor Parking Protocol',
        content: `To prevent unauthorized parking in resident bays, security will strictly enforce designated visitor slots V1-V20 starting ${formatUpcomingDay(1)}. Residents whose vehicles do not yet have RFID fast-track stickers can collect them from the Management Office between 6:00 PM and 9:00 PM on weekdays.`,
        isImportant: false,
        authorId: admin.id,
        createdAt: getRelativeDate({ days: -7, setTime: { hour: 16, minute: 45 } }), // 7 days ago
      },
      {
        title: 'Waste Segregation and Recycling Guidelines (Wet, Dry, and Hazardous)',
        content: 'Residents are reminded that dry recyclables and wet kitchen compost must be kept in separate color-coded bins. Housekeeping will refuse unsegregated trash as per Municipal Solid Waste bylaws effective immediately.',
        isImportant: false,
        authorId: admin.id,
        createdAt: getRelativeDate({ days: -9, setTime: { hour: 10, minute: 0 } }), // 9 days ago
      },
      {
        title: 'Clubhouse Swimming Pool & Gym Quarterly Maintenance',
        content: `The society swimming pool and gymnasium will be closed for quarterly tile regrouting and filter medium replacement on ${formatUpcomingDay(4)}.`,
        isImportant: false,
        authorId: admin.id,
        createdAt: getRelativeDate({ days: -12, setTime: { hour: 12, minute: 30 } }), // 12 days ago
      },
      {
        title: 'Backup Generator Load Test (15-Minute Drill)',
        content: `Routine monthly diesel generator load testing will be conducted on ${formatUpcomingDay(6)} at 4:00 PM. Expect momentary power switchover flickers.`,
        isImportant: false,
        authorId: admin.id,
        createdAt: getRelativeDate({ days: -15, setTime: { hour: 15, minute: 0 } }), // 15 days ago
      },
    ],
  });
  console.log(`[Seed] 7 Society notices seeded with dynamic dates`);

  // 5. Seed Realistic Complaints with Dynamic Lifecycles
  console.log('[Seed] Seeding sample complaints with dynamic lifecycle audit timelines...');

  // Complaint 1: Aarav Sharma (Overdue High-Priority Plumbing)
  const c1Date = getRelativeDate({ days: -5, setTime: { hour: 11, minute: 15 } }); // 5 days ago (> 3 days -> Overdue)
  await prisma.complaint.create({
    data: {
      residentId: seededResidents['resident@example.com'].id,
      category: 'Plumbing',
      description: 'Main water inlet valve near Basement Pump 2 is leaking continuously. Water is pooling around the electrical meter panel.',
      priority: Priority.HIGH,
      status: Status.OPEN,
      createdAt: c1Date,
      history: {
        create: [
          {
            oldStatus: Status.OPEN,
            newStatus: Status.OPEN,
            note: 'High-urgency complaint registered by resident regarding basement leakage.',
            changedBy: 'Aarav Sharma (Flat 101)',
            createdAt: c1Date,
          },
        ],
      },
    },
  });

  // Complaint 2: Priya Patel (In-Progress Medium-Priority Electrical)
  const c2Created = getRelativeDate({ days: -2, setTime: { hour: 14, minute: 30 } });
  const c2Assigned = getRelativeDate({ days: -1, setTime: { hour: 10, minute: 0 } });
  await prisma.complaint.create({
    data: {
      residentId: seededResidents['priya.patel@example.com'].id,
      category: 'Electrical',
      description: 'Corridor light fixture outside Flat 104 is short-circuiting and tripping the floor MCB breaker.',
      priority: Priority.MEDIUM,
      status: Status.IN_PROGRESS,
      createdAt: c2Created,
      history: {
        create: [
          {
            oldStatus: Status.OPEN,
            newStatus: Status.OPEN,
            note: 'Complaint logged by resident.',
            changedBy: 'Priya Patel (Flat 104)',
            createdAt: c2Created,
          },
          {
            oldStatus: Status.OPEN,
            newStatus: Status.IN_PROGRESS,
            note: 'Electrician Suresh assigned. Replacement MCB and insulated wiring ordered.',
            changedBy: 'Evan Ferrao',
            createdAt: c2Assigned,
          },
        ],
      },
    },
  });

  // Complaint 3: Vikram Malhotra (In-Progress High-Priority Water Supply)
  const c3Created = getRelativeDate({ days: -1, setTime: { hour: 8, minute: 30 } });
  const c3Assigned = getRelativeDate({ hours: -16 });
  await prisma.complaint.create({
    data: {
      residentId: seededResidents['vikram.malhotra@example.com'].id,
      category: 'Water',
      description: 'Low water pressure in kitchen and utility washroom during peak morning supply hours (7:00 AM - 9:00 AM).',
      priority: Priority.HIGH,
      status: Status.IN_PROGRESS,
      createdAt: c3Created,
      history: {
        create: [
          {
            oldStatus: Status.OPEN,
            newStatus: Status.OPEN,
            note: 'Complaint registered by resident.',
            changedBy: 'Vikram Malhotra (Flat 301)',
            createdAt: c3Created,
          },
          {
            oldStatus: Status.OPEN,
            newStatus: Status.IN_PROGRESS,
            note: 'Plumbing contractor inspecting overhead booster pump pressure regulator switch.',
            changedBy: 'Evan Ferrao',
            createdAt: c3Assigned,
          },
        ],
      },
    },
  });

  // Complaint 4: Sneha Kulkarni (Resolved Low-Priority Cleaning)
  const c4Created = getRelativeDate({ days: -4, setTime: { hour: 9, minute: 15 } });
  const c4Progress = getRelativeDate({ days: -3, setTime: { hour: 11, minute: 30 } });
  const c4Resolved = getRelativeDate({ days: -1, setTime: { hour: 16, minute: 45 } });
  await prisma.complaint.create({
    data: {
      residentId: seededResidents['sneha.kulkarni@example.com'].id,
      category: 'Cleaning',
      description: 'Garbage disposal chute blocked on 3rd floor landing causing foul odor in common lobby.',
      priority: Priority.LOW,
      status: Status.RESOLVED,
      createdAt: c4Created,
      resolvedAt: c4Resolved,
      history: {
        create: [
          {
            oldStatus: Status.OPEN,
            newStatus: Status.OPEN,
            note: 'Complaint registered by resident.',
            changedBy: 'Sneha Kulkarni (Flat 304)',
            createdAt: c4Created,
          },
          {
            oldStatus: Status.OPEN,
            newStatus: Status.IN_PROGRESS,
            note: 'Housekeeping crew dispatched to clear chute blockage.',
            changedBy: 'Evan Ferrao',
            createdAt: c4Progress,
          },
          {
            oldStatus: Status.IN_PROGRESS,
            newStatus: Status.RESOLVED,
            note: 'Chute blockage cleared, area power-washed and disinfected.',
            changedBy: 'Evan Ferrao',
            createdAt: c4Resolved,
          },
        ],
      },
    },
  });

  // Complaint 5: Rajesh Gupta (Resolved Medium-Priority Parking)
  const c5Created = getRelativeDate({ days: -6, setTime: { hour: 18, minute: 0 } });
  const c5Progress = getRelativeDate({ days: -5, setTime: { hour: 9, minute: 0 } });
  const c5Resolved = getRelativeDate({ days: -2, setTime: { hour: 15, minute: 30 } });
  await prisma.complaint.create({
    data: {
      residentId: seededResidents['rajesh.gupta@example.com'].id,
      category: 'Parking',
      description: 'Unauthorized silver sedan parked in allocated resident slot B-24 without visitor sticker.',
      priority: Priority.MEDIUM,
      status: Status.RESOLVED,
      createdAt: c5Created,
      resolvedAt: c5Resolved,
      history: {
        create: [
          {
            oldStatus: Status.OPEN,
            newStatus: Status.OPEN,
            note: 'Complaint registered.',
            changedBy: 'Rajesh Gupta (Flat 402)',
            createdAt: c5Created,
          },
          {
            oldStatus: Status.OPEN,
            newStatus: Status.IN_PROGRESS,
            note: 'Main gate security checking visitor register for car license plate.',
            changedBy: 'Evan Ferrao',
            createdAt: c5Progress,
          },
          {
            oldStatus: Status.IN_PROGRESS,
            newStatus: Status.RESOLVED,
            note: 'Guest identified and vehicle relocated to Visitor Bay V-14.',
            changedBy: 'Evan Ferrao',
            createdAt: c5Resolved,
          },
        ],
      },
    },
  });

  // Complaint 6: Amitabh Das (Overdue High-Priority Security)
  const c6Created = getRelativeDate({ days: -4, setTime: { hour: 20, minute: 10 } }); // 4 days ago (> 3 days -> Overdue)
  await prisma.complaint.create({
    data: {
      residentId: seededResidents['amitabh.das@example.com'].id,
      category: 'Security',
      description: 'CCTV camera 4 covering Tower A rear emergency staircase is offline on the security console.',
      priority: Priority.HIGH,
      status: Status.OPEN,
      createdAt: c6Created,
      history: {
        create: [
          {
            oldStatus: Status.OPEN,
            newStatus: Status.OPEN,
            note: 'Urgent security concern logged by resident.',
            changedBy: 'Amitabh Das (Flat 502)',
            createdAt: c6Created,
          },
        ],
      },
    },
  });

  // Complaint 7: Pooja Nair (Fresh Open Low-Priority Clubhouse/Other)
  const c7Created = getRelativeDate({ hours: -4 });
  await prisma.complaint.create({
    data: {
      residentId: seededResidents['pooja.nair@example.com'].id,
      category: 'Other',
      description: 'Clubhouse gym treadmill #2 belt slips when running above speed 8.',
      priority: Priority.LOW,
      status: Status.OPEN,
      createdAt: c7Created,
      history: {
        create: [
          {
            oldStatus: Status.OPEN,
            newStatus: Status.OPEN,
            note: 'Complaint registered by resident.',
            changedBy: 'Pooja Nair (Flat 505)',
            createdAt: c7Created,
          },
        ],
      },
    },
  });

  // Complaint 8: Deepika Joshi (In-Progress Medium-Priority Cleaning)
  const c8Created = getRelativeDate({ days: -1, setTime: { hour: 15, minute: 40 } });
  const c8Progress = getRelativeDate({ hours: -14 });
  await prisma.complaint.create({
    data: {
      residentId: seededResidents['deepika.joshi@example.com'].id,
      category: 'Cleaning',
      description: 'Fallen leaves and rainwater stagnation near the children sand pit and swings area.',
      priority: Priority.MEDIUM,
      status: Status.IN_PROGRESS,
      createdAt: c8Created,
      history: {
        create: [
          {
            oldStatus: Status.OPEN,
            newStatus: Status.OPEN,
            note: 'Complaint registered.',
            changedBy: 'Deepika Joshi (Flat 604)',
            createdAt: c8Created,
          },
          {
            oldStatus: Status.OPEN,
            newStatus: Status.IN_PROGRESS,
            note: 'Garden maintenance team scheduled for morning drain clearing.',
            changedBy: 'Evan Ferrao',
            createdAt: c8Progress,
          },
        ],
      },
    },
  });

  // Complaint 9: Suresh Rao (Fresh Open Medium-Priority Electrical)
  const c9Created = getRelativeDate({ hours: -6 });
  await prisma.complaint.create({
    data: {
      residentId: seededResidents['suresh.rao@example.com'].id,
      category: 'Electrical',
      description: 'Intercom receiver unit in living room not ringing when security calls from the main gate.',
      priority: Priority.MEDIUM,
      status: Status.OPEN,
      createdAt: c9Created,
      history: {
        create: [
          {
            oldStatus: Status.OPEN,
            newStatus: Status.OPEN,
            note: 'Complaint logged.',
            changedBy: 'Suresh Rao (Flat 702)',
            createdAt: c9Created,
          },
        ],
      },
    },
  });

  console.log(`[Seed] 9 Diverse complaints seeded with dynamic audit timelines`);
  console.log('[Seed] Database demo seeding completed successfully.');

  return {
    success: true,
    message: 'Demo dataset seeded successfully with dynamic dates',
    admin: { name: admin.name, email: admin.email },
    residentsCount: residentDefinitions.length,
    noticesCount: 7,
    complaintsCount: 9,
  };
}

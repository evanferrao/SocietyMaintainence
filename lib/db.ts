import { PrismaClient } from '@prisma/client';

const globalForPrisma = globalThis as unknown as { prisma: PrismaClient };

function createPrismaClient(): PrismaClient {
  const dbUrl = process.env.DATABASE_URL || 'file:./dev.db';
  if (!process.env.DATABASE_URL) {
    process.env.DATABASE_URL = dbUrl;
  }
  const dbType = (process.env.DATABASE_TYPE || (dbUrl.startsWith('postgres') ? 'postgresql' : 'sqlite')).toLowerCase();

  if (process.env.NODE_ENV === 'development') {
    console.log(`[Database] Initializing PrismaClient for [${dbType}] engine.`);
  }

  return new PrismaClient({
    datasources: {
      db: {
        url: dbUrl,
      },
    },
    log: process.env.NODE_ENV === 'development' ? ['query', 'error', 'warn'] : ['error'],
  });
}

export const prisma = globalForPrisma.prisma || createPrismaClient();

if (process.env.NODE_ENV !== 'production') globalForPrisma.prisma = prisma;

export default prisma;

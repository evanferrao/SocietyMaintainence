import fs from 'node:fs';
import path from 'node:path';
import { execSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..');

// Helper to load simple .env files if not already set in process.env
function loadEnvFile(filePath) {
  if (!fs.existsSync(filePath)) return;
  const content = fs.readFileSync(filePath, 'utf-8');
  for (const rawLine of content.split('\n')) {
    const line = rawLine.trim();
    if (!line || line.startsWith('#')) continue;
    const eqIdx = line.indexOf('=');
    if (eqIdx === -1) continue;
    const key = line.slice(0, eqIdx).trim();
    let val = line.slice(eqIdx + 1).trim();
    if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
      val = val.slice(1, -1);
    }
    if (!(key in process.env)) {
      process.env[key] = val;
    }
  }
}

loadEnvFile(path.join(rootDir, '.env.local'));
loadEnvFile(path.join(rootDir, '.env'));

const rawDatabaseType = (process.env.DATABASE_TYPE || '').trim().toLowerCase();
const rawDatabaseUrl = (process.env.DATABASE_URL || '').trim();

let isPostgres = false;
if (rawDatabaseType === 'postgresql' || rawDatabaseType === 'postgres' || rawDatabaseType === 'pg') {
  isPostgres = true;
} else if (rawDatabaseUrl.startsWith('postgres://') || rawDatabaseUrl.startsWith('postgresql://')) {
  isPostgres = true;
}

if (isPostgres) {
  console.log('[AutoSeed] PostgreSQL detected. Auto-seeding is strictly DISABLED for production databases.');
  process.exit(0);
}

if (process.env.AUTO_SEED === 'false') {
  console.log('[AutoSeed] AUTO_SEED=false detected. Skipping startup seed.');
  process.exit(0);
}

console.log('[AutoSeed] SQLite detected (Demo/Render environment). Populating fresh seed data with dynamic dates...');

try {
  const tsxCliPath = path.join(rootDir, 'node_modules', 'tsx', 'dist', 'cli.mjs');
  const binPath = path.join(rootDir, 'node_modules', '.bin');
  const pathEnv = process.env.PATH ? `${binPath}:${process.env.PATH}` : binPath;

  if (fs.existsSync(tsxCliPath)) {
    execSync(`node "${tsxCliPath}" prisma/seed.ts`, {
      cwd: rootDir,
      stdio: 'inherit',
      env: { ...process.env, PATH: pathEnv },
    });
  } else {
    execSync('npx tsx prisma/seed.ts', {
      cwd: rootDir,
      stdio: 'inherit',
      env: { ...process.env, PATH: pathEnv },
    });
  }
  console.log('[AutoSeed] SQLite auto-seed finished successfully.');
} catch (err) {
  console.error('[AutoSeed] Notice: Auto-seed script finished with notice:', err.message);
  // Continue without blocking server startup
}

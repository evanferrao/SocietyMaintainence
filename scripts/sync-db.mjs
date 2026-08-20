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

let targetProvider = 'sqlite';

if (rawDatabaseType) {
  if (rawDatabaseType === 'sqlite') {
    targetProvider = 'sqlite';
  } else if (rawDatabaseType === 'postgresql' || rawDatabaseType === 'postgres' || rawDatabaseType === 'pg') {
    targetProvider = 'postgresql';
  } else {
    console.warn(`[Database Sync] Unknown DATABASE_TYPE "${rawDatabaseType}". Allowed values: 'sqlite', 'postgresql', 'postgres'. Defaulting to sqlite.`);
    targetProvider = 'sqlite';
  }
} else if (rawDatabaseUrl.startsWith('postgres://') || rawDatabaseUrl.startsWith('postgresql://')) {
  targetProvider = 'postgresql';
} else {
  targetProvider = 'sqlite';
}

const schemaPath = path.join(rootDir, 'prisma', 'schema.prisma');
if (!fs.existsSync(schemaPath)) {
  console.error(`[Database Sync] Error: Prisma schema not found at ${schemaPath}`);
  process.exit(1);
}

const originalSchema = fs.readFileSync(schemaPath, 'utf-8');

// Match datasource db { ... provider = "..." ... }
const datasourceRegex = /(datasource\s+db\s*\{[\s\S]*?provider\s*=\s*")[^"]+("\s*[\s\S]*?\})/;
const match = originalSchema.match(datasourceRegex);

if (!match) {
  console.error('[Database Sync] Error: Could not locate datasource db block in prisma/schema.prisma');
  process.exit(1);
}

const currentProvider = originalSchema.match(/datasource\s+db\s*\{[\s\S]*?provider\s*=\s*"([^"]+)"/)?.[1];
let updated = false;

if (currentProvider !== targetProvider) {
  const newSchema = originalSchema.replace(datasourceRegex, `$1${targetProvider}$2`);
  fs.writeFileSync(schemaPath, newSchema, 'utf-8');
  console.log(`[Database Sync] Switched Prisma provider: ${currentProvider} -> ${targetProvider} (DATABASE_TYPE=${rawDatabaseType || 'inferred'})`);
  updated = true;
} else {
  console.log(`[Database Sync] Prisma provider verified: ${targetProvider}`);
}

const shouldGenerate = process.argv.includes('--generate') || updated;
if (shouldGenerate) {
  console.log('[Database Sync] Generating Prisma client...');
  try {
    const binPath = path.join(rootDir, 'node_modules', '.bin');
    const pathEnv = process.env.PATH ? `${binPath}:${process.env.PATH}` : binPath;
    execSync('npx prisma generate', {
      cwd: rootDir,
      stdio: 'inherit',
      env: { ...process.env, PATH: pathEnv },
    });
  } catch (error) {
    console.error('[Database Sync] Failed to run `npx prisma generate`:', error.message);
    process.exit(1);
  }
}

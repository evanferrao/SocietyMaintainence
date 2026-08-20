export async function register() {
  if (process.env.NEXT_RUNTIME === 'nodejs') {
    try {
      const { autoSeedIfSqlite } = await import('@/lib/seed');
      console.log('[Instrumentation] Server runtime starting. Checking SQLite auto-seed requirement...');
      await autoSeedIfSqlite();
    } catch (err) {
      console.warn('[Instrumentation] Startup check non-fatal notice:', err);
    }
  }
}

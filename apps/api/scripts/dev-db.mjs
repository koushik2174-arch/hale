// Runs a real PostgreSQL 18 for local development, with data kept in apps/api/.pgdata.
// No Docker or system install needed: `pnpm db:start`, then `pnpm db:migrate` in another terminal.
import EmbeddedPostgres from 'embedded-postgres';
import { existsSync } from 'node:fs';

const DATA_DIR = new URL('../.pgdata', import.meta.url).pathname;
const isFirstRun = !existsSync(DATA_DIR);

const pg = new EmbeddedPostgres({
  databaseDir: DATA_DIR,
  user: 'hale',
  password: 'hale',
  port: 5433,
  persistent: true,
});

if (isFirstRun) await pg.initialise();
await pg.start();
if (isFirstRun) await pg.createDatabase('hale');

console.log('Postgres ready on postgresql://hale:hale@localhost:5433/hale (Ctrl+C to stop)');

const stop = async () => {
  await pg.stop();
  process.exit(0);
};
process.on('SIGINT', stop);
process.on('SIGTERM', stop);

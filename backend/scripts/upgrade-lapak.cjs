require('dotenv/config');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const { PrismaClient } = require('@prisma/client');

process.chdir(path.join(__dirname, '..'));
const db = new PrismaClient();
const migration = '202612240001_nomor_lapak';

function cli(...args) {
  const result = spawnSync(process.execPath, [require.resolve('prisma'), ...args], { stdio: 'inherit' });
  if (result.status !== 0) throw new Error('Periksa hasil Prisma di atas. Proses dihentikan tanpa reset.');
}

async function upgrade() {
  const url = new URL(process.env.DATABASE_URL);
  assert(['localhost', '127.0.0.1'].includes(url.hostname) && (url.port || '5432') === '5432');
  const [target] = await db.$queryRaw`SELECT current_database() AS db, current_schema() AS schema,
    to_regclass('public._prisma_migrations') IS NOT NULL AS history,
    EXISTS (SELECT FROM information_schema.columns WHERE table_schema='public'
      AND table_name='vendors' AND column_name='nomor_lapak') AS numbered`;
  assert.equal(target.db, 'quickbyte_ecanteen');
  assert.equal(target.schema, 'public');
  const entries = target.history ? await db.$queryRaw`SELECT migration_name, finished_at FROM public._prisma_migrations WHERE rolled_back_at IS NULL` : [];
  assert(entries.every(e => e.finished_at && ['0_init', migration].includes(e.migration_name)), 'Riwayat migrasi perlu diperiksa.');
  assert.equal(target.numbered, entries.some(e => e.migration_name === migration), 'Kolom dan riwayat tidak sesuai.');

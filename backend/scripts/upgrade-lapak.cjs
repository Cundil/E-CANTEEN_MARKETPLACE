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
  const before = await db.vendor.findMany({ select: { id: true, namaLapak: true } });
  const expected = new Map();
  for (const row of before) {
    const n = Number(row.namaLapak.trim().match(/^LAPAK\s*(\d+)/i)?.[1]);
    if (n) {
      assert(!expected.has(n), 'Nomor lama ganda.');
      expected.set(n, row.id);
    }
  }
  for (const n of [1, 2, 3]) assert(expected.has(n), 'Nomor awal 01–03 tidak lengkap.');
  if (!target.numbered) {
    const dirs = fs.readdirSync('prisma/migrations', { withFileTypes: true }).filter(d => d.isDirectory()).map(d => d.name);
    assert.deepEqual(dirs.sort(), ['0_init', migration]);
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'lapak-'));
    const old = path.join(tmp, 'before.prisma');
    try {
      const schema = fs.readFileSync('prisma/schema.prisma', 'utf8');
      fs.writeFileSync(old, schema.replace(/^ +nomorLapak\s+Int .*$/m, ''));
      cli('migrate', 'diff', '--from-schema-datasource', 'prisma/schema.prisma', '--to-schema-datamodel', old, '--exit-code');
    } finally {
      if (fs.existsSync(old)) fs.unlinkSync(old);
      fs.rmdirSync(tmp);
    }
    if (!entries.length) cli('migrate', 'resolve', '--applied', '0_init');
    cli('migrate', 'deploy');
  }

  cli('migrate', 'status');
  const after = await db.vendor.findMany({ select: { id: true, nomorLapak: true }, orderBy: { nomorLapak: 'asc' } });
  const ids = new Set(after.map(row => row.id));
  assert(before.every(row => ids.has(row.id)));
  for (const [n, id] of expected) assert(after.some(row => row.id === id && row.nomorLapak === n));
  const [seq] = await db.$queryRaw`SELECT last_value + CASE WHEN is_called THEN 1 ELSE 0 END AS upcoming FROM public.vendors_nomor_lapak_seq`;
  assert(seq.upcoming > BigInt(after.at(-1).nomorLapak));
  if (!target.numbered && after.length === 3) assert.equal(seq.upcoming, 4n);
  console.log('Jumlah lapak', after.length, 'Nomor berikutnya', String(seq.upcoming).padStart(2, '0'));
  cli('generate');
}
upgrade().catch(err => {
  console.error(err.code || err.errorCode || err.message);
  process.exitCode = 1;
}).finally(() => db.$disconnect());

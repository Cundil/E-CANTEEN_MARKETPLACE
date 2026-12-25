const assert = require('node:assert/strict');
const test = require('node:test');
const { randomUUID } = require('node:crypto');
const { labelLapak, namaLapakSchema } = require('../src/lib/lapak');

const url = process.env.LAPAK_TEST_DATABASE_URL;
if (url) {
  assert.equal(new URL(url).pathname, '/quickbyte_lapak_test');
  process.env.DATABASE_URL = url;
} else {
  process.env.DATABASE_URL = 'postgresql://localhost:1/unused';
}
delete process.env.INVITE_CODE;
const { prisma } = require('../src/lib/prisma');
const { authRouter } = require('../src/routes/auth');
const { publicRouter } = require('../src/routes/public');

function simulateDb() {
  const rows = [3, 1, 2].map(n => ({ id: 10 - n, nomorLapak: n, namaLapak: labelLapak(n, 'lama') }));
  let sequence = 3;
  const vendor = {
    findUnique: async () => null,
    create: async ({data}) => {
      assert.equal(data.nomorLapak, undefined);
      const row = { id: 100 + sequence, nomorLapak: ++sequence, namaLapak: data.namaLapak };
      rows.push(row);
      return row;
    },
    update: async ({where, data}) => Object.assign(rows.find(r => r.id === where.id), data),
    findMany: async ({orderBy}) => {
      assert.deepEqual(orderBy, { nomorLapak: 'asc' });
      return rows.slice().sort((a,b) => a.nomorLapak - b.nomorLapak);
    },
  };
  prisma.vendor.findUnique = vendor.findUnique;
  prisma.vendor.findMany = vendor.findMany;
  prisma.$transaction = async fn => fn({vendor});
}

async function call(router, path, body) {
  const handler = router.stack.find(s => s.route?.path === path).route.stack[0].handle;
  let result;
  const res = {
    status(code) { assert.equal(code, 201); return this; },
    set() { return this; },
    json(value) { result = value.data; },
  };
  await handler({body, query:{for:'login'}}, res, err => { throw err; });
  return result;
}
function register(name, extra = {}) {
  return call(authRouter, '/vendor/register', {
    nama_lapak:name, nama_pemilik:'Pemilik', email:randomUUID()+'@example.test',
    no_wa:'081234567890', password:randomUUID(), ...extra,
  });
}

test('format dan validasi', () => {
  assert.equal(labelLapak(100, 'Bu Siti'), 'LAPAK 100 · BU SITI');
  for (const value of ['LAPAK 03 . X', 'lapak 99 · Y', '04 - Udin'])
    assert.equal(namaLapakSchema.safeParse(value).success, false);
});

test(url ? 'API dengan PostgreSQL khusus pengujian' : 'API dengan simulasi Prisma', async () => {
  if (!url) simulateDb();
  else assert.deepEqual((await prisma.vendor.findMany({orderBy:{nomorLapak:'asc'}})).map(v=>v.nomorLapak), [1,2,3]);
  await assert.rejects(register('Udin', {nomor_lapak: 100}), {name:'ZodError'});
  await assert.rejects(register('Lapak 09 · Udin'), {name:'ZodError'});
  const first = await register('Mang Udin');
  assert.equal(first.nama_lapak, 'LAPAK 04 · MANG UDIN');
  const second = await register('Bu Siti');
  assert.equal(second.nama_lapak, 'LAPAK 05 · BU SITI');
  const batch = await Promise.all(Array.from({length:7}, (_,i)=>register('Stand '+i)));
  assert.deepEqual(batch.map(r=>r.nomor_lapak).sort((a,b)=>a-b), [6,7,8,9,10,11,12]);
  const list = await call(publicRouter, '/vendors');
  assert.deepEqual(list.map(r=>Number(r.namaLapak.split(' ')[1])), Array.from({length:12},(_,i)=>i+1));
  assert.equal(list[3].id, first.vendor_id);
});
test.after(() => prisma.$disconnect());

test('login membaca data lama hanya saat nomor_lapak belum tersedia', {skip: !!url}, async () => {
  const {Prisma} = require('@prisma/client');
  const missing = column => new Prisma.PrismaClientKnownRequestError('missing', {
    code:'P2022', clientVersion: Prisma.prismaVersion.client, meta:{column},
  });
  prisma.vendor.findMany = async ({orderBy}) => {
    if (orderBy.nomorLapak) throw missing('vendors.nomor_lapak');
    return [{id:1,namaLapak:'LAPAK 10 . X'}, {id:4,namaLapak:'LAPAK 02 · Kang Asep'},
      {id:3,namaLapak:'LAPAK 01 . Bu Yanti'}, {id:2,namaLapak:'LAPAK 03 . TEH RINA'}];
  };
  const list = await call(publicRouter, '/vendors');
  assert.deepEqual(list.map(r=>r.namaLapak), ['LAPAK 01 · BU YANTI','LAPAK 02 · KANG ASEP','LAPAK 03 · TEH RINA','LAPAK 10 · X']);
  assert.deepEqual(list.map(r=>r.id),[3,4,2,1]);
  prisma.vendor.findMany = async () => { throw missing('vendors.other'); };
  await assert.rejects(call(publicRouter,'/vendors'), {code:'P2022'});
});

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

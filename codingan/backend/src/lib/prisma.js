const { PrismaClient } = require('@prisma/client');
const { PrismaMariaDb } = require('@prisma/adapter-mariadb');
const env = require('../config/env');

const url = new URL(env.DATABASE_URL);
const adapter = new PrismaMariaDb({
  host: url.hostname,
  port: Number(url.port || 3306),
  user: decodeURIComponent(url.username),
  password: decodeURIComponent(url.password),
  database: url.pathname.slice(1),
  connectionLimit: 15,
  timezone: 'Z',
  allowPublicKeyRetrieval: true,
});

const prisma = new PrismaClient({ adapter });

/** Transaksi interaktif untuk operasi yang menyangkut stok atau uang. */
const transaction = (work) =>
  prisma.$transaction(work, { isolationLevel: 'ReadCommitted', maxWait: 10000, timeout: 15000 });

/** Kunci baris agar permintaan bersamaan atas data yang sama diproses bergantian. */
const lockUser = (tx, userId) => tx.$queryRaw`SELECT id FROM User WHERE id = ${userId} FOR UPDATE`;

module.exports = { prisma, transaction, lockUser };

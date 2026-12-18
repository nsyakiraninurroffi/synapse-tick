const express = require('express');
const { prisma, transaction } = require('../../lib/prisma');
const { HttpError, route, parse, z, text, rupiah } = require('../../lib/http');
const { requireRole } = require('../../lib/auth');
const { readPayCode } = require('../../lib/codes');
const { debit } = require('../wallet/wallet.service');

const router = express.Router();
router.use(requireRole('vendor'));

/** Tap gelang tanpa konfirmasi pembeli dibatasi nominalnya. */
const WRISTBAND_LIMIT = 200_000;

async function ownBooth(req) {
  const booth = await prisma.booth.findFirst({
    where: { id: req.params.id, ownerId: req.user.id },
    include: { items: true, event: { select: { id: true, title: true, status: true } } },
  });
  if (!booth) throw new HttpError(404, 'Booth tidak ditemukan.');
  return booth;
}

router.get('/booths', route((req) =>
  prisma.booth.findMany({
    where: { ownerId: req.user.id },
    include: {
      items: { orderBy: { name: 'asc' } },
      event: { select: { id: true, title: true, venue: true, startsAt: true } },
    },
  })));

const item = z.object({ name: text(80, 2), price: rupiah.min(500, 'minimal Rp500'), available: z.boolean().default(true) });

router.post('/booths/:id/items', route(async (req) => {
  const booth = await ownBooth(req);
  return prisma.boothItem.create({ data: { boothId: booth.id, ...parse(item, req.body) } });
}, 201));

router.patch('/booths/:id/items/:itemId', route(async (req) => {
  const booth = await ownBooth(req);
  const data = parse(item.partial(), req.body);
  const { count } = await prisma.boothItem.updateMany({ where: { id: req.params.itemId, boothId: booth.id }, data });
  if (!count) throw new HttpError(404, 'Menu tidak ditemukan.');
}));

const charge = z
  .object({
    payCode: z.string().max(200).optional(),
    wristbandUid: z.string().trim().toUpperCase().max(100).optional(),
    items: z.array(z.object({ itemId: z.string(), quantity: z.number().int().min(1).max(50) })).max(30).default([]),
    amount: rupiah.optional(),
  })
  .refine((v) => Boolean(v.payCode) !== Boolean(v.wristbandUid), 'kirim salah satu: kode bayar atau gelang')
  .refine((v) => v.items.length > 0 !== Boolean(v.amount), 'pilih menu atau isi nominal');

router.post('/booths/:id/charge', route(async (req) => {
  const booth = await ownBooth(req);
  if (booth.event.status !== 'published') throw new HttpError(409, 'Event booth ini tidak aktif.');
  const input = parse(charge, req.body);

  // Harga selalu diambil dari database, bukan dari perangkat kasir.
  const lines = input.items.map(({ itemId, quantity }) => {
    const menu = booth.items.find((i) => i.id === itemId && i.available);
    if (!menu) throw new HttpError(409, 'Ada menu yang sudah tidak tersedia.');
    return { name: menu.name, price: menu.price, quantity };
  });
  const total = input.amount ?? lines.reduce((sum, l) => sum + l.price * l.quantity, 0);
  if (total < 500) throw new HttpError(400, 'Minimal transaksi Rp500.');

  let where;
  let nonce = null;
  if (input.payCode) {
    const read = readPayCode(input.payCode);
    if (!read) throw new HttpError(400, 'Kode bayar tidak valid atau sudah kedaluwarsa.');
    where = { id: read.walletId };
    nonce = read.nonce;
  } else {
    if (total > WRISTBAND_LIMIT) throw new HttpError(400, 'Di atas Rp200.000 harus pakai kode bayar dari HP pembeli.');
    where = { wristbandUid: input.wristbandUid };
  }

  try {
    return await transaction(async (tx) => {
      const wallet = await tx.wallet.findUnique({ where, include: { user: { select: { name: true } } } });
      if (!wallet) throw new HttpError(404, 'Saldo pembeli tidak ditemukan.');
      const sale = await tx.boothSale.create({
        data: {
          boothId: booth.id,
          walletId: wallet.id,
          total,
          items: lines,
          method: nonce ? 'qr' : 'wristband',
          payNonce: nonce,
        },
      });
      const balanceAfter = await debit(tx, wallet.id, total, `${booth.name} - ${booth.event.title}`);
      return { saleId: sale.id, total, buyer: wallet.user.name, balanceAfter };
    });
  } catch (error) {
    if (error.code === 'P2002') throw new HttpError(409, 'Kode bayar ini sudah dipakai. Minta pembeli buat kode baru.');
    throw error;
  }
}));

router.get('/booths/:id/sales', route(async (req) => {
  const booth = await ownBooth(req);
  const since = new Date(Date.now() - 24 * 60 * 60 * 1000);
  const [sales, today, all] = await Promise.all([
    prisma.boothSale.findMany({ where: { boothId: booth.id }, orderBy: { createdAt: 'desc' }, take: 30 }),
    prisma.boothSale.aggregate({ where: { boothId: booth.id, createdAt: { gte: since } }, _sum: { total: true }, _count: true }),
    prisma.boothSale.aggregate({ where: { boothId: booth.id }, _sum: { total: true }, _count: true }),
  ]);
  return {
    today: { total: today._sum.total ?? 0, count: today._count },
    all: { total: all._sum.total ?? 0, count: all._count },
    sales: sales.map(({ payNonce, walletId, ...s }) => s),
  };
}));

module.exports = router;

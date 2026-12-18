const express = require('express');
const { prisma } = require('../../lib/prisma');
const { HttpError, route, parse, z } = require('../../lib/http');
const { requireRole } = require('../../lib/auth');
const { payCode, randomCode } = require('../../lib/codes');
const payments = require('../payments/payments.service');

const router = express.Router();
router.use(requireRole('pengunjung'));

const walletOf = (userId) => prisma.wallet.upsert({ where: { userId }, update: {}, create: { userId } });

router.get('/', route(async (req) => {
  const wallet = await walletOf(req.user.id);
  const entries = await prisma.walletEntry.findMany({
    where: { walletId: wallet.id },
    orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
    take: 50,
  });
  return { balance: wallet.balance, wristbandUid: wallet.wristbandUid, entries };
}));

router.get('/pay-code', route(async (req, res) => {
  res.set('Cache-Control', 'no-store');
  return payCode((await walletOf(req.user.id)).id);
}));

router.post('/topups', route(async (req) => {
  const { amount } = parse(
    z.object({ amount: z.number().int().min(10_000, 'minimal Rp10.000').max(5_000_000, 'maksimal Rp5.000.000') }),
    req.body,
  );
  const topUp = await prisma.topUp.create({ data: { code: randomCode('TU'), userId: req.user.id, amount } });
  return { code: topUp.code, ...(await payments.startPayment({ kind: 'topup', record: topUp, user: req.user })) };
}, 201));

router.post('/topups/:code/sync', route(async (req) => {
  const topUp = await prisma.topUp.findUnique({ where: { code: req.params.code } });
  if (!topUp || topUp.userId !== req.user.id) throw new HttpError(404, 'Isi saldo tidak ditemukan.');
  await payments.syncFromGateway(topUp.code);
}));

router.put('/wristband', route(async (req) => {
  const { uid } = parse(z.object({ uid: z.string().trim().toUpperCase().min(4).max(100).nullable() }), req.body);
  const wallet = await walletOf(req.user.id);
  if (uid && (await prisma.wallet.findFirst({ where: { wristbandUid: uid, id: { not: wallet.id } } }))) {
    throw new HttpError(409, 'Gelang ini sudah terhubung ke akun lain.');
  }
  await prisma.wallet.update({ where: { id: wallet.id }, data: { wristbandUid: uid } });
}));

module.exports = router;

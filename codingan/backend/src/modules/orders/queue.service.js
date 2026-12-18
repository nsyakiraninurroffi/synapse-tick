/**
 * Ruang antrean war tiket, disimpan di database sehingga tetap benar setelah server restart.
 * Maksimal QUEUE_MAX_ACTIVE pembeli boleh checkout bersamaan; izin masuk berlaku 10 menit.
 */
const env = require('../../config/env');
const { prisma, transaction } = require('../../lib/prisma');
const { HttpError } = require('../../lib/http');

const PASS_MS = 10 * 60 * 1000;

async function admit(eventId) {
  await transaction(async (tx) => {
    await tx.$queryRaw`SELECT id FROM Event WHERE id = ${eventId} FOR UPDATE`;
    await tx.queueEntry.deleteMany({ where: { eventId, admittedAt: { lt: new Date(Date.now() - PASS_MS) } } });
    const active = await tx.queueEntry.count({ where: { eventId, admittedAt: { not: null } } });
    const slots = env.QUEUE_MAX_ACTIVE - active;
    if (slots <= 0) return;
    const next = await tx.queueEntry.findMany({
      where: {
        eventId,
        admittedAt: null,
        joinedAt: { lte: new Date(Date.now() - env.QUEUE_MIN_WAIT_SECONDS * 1000) },
      },
      orderBy: { id: 'asc' },
      take: slots,
      select: { id: true },
    });
    await tx.queueEntry.updateMany({
      where: { id: { in: next.map((e) => e.id) } },
      data: { admittedAt: new Date() },
    });
  });
}

/** Aman dipanggil berulang (polling): posisi antrean tidak berubah karena dipanggil lagi. */
async function join(eventId, userId) {
  const event = await prisma.event.findUnique({ where: { id: eventId } });
  if (!event || event.status !== 'published') throw new HttpError(404, 'Event tidak ditemukan.');
  if (!event.queueEnabled) return { status: 'admitted', position: 0 };
  if (new Date() < event.salesStartAt) throw new HttpError(409, 'Penjualan belum dibuka.');

  // INSERT IGNORE: dua permintaan serentak (dua tab, polling ganda) tidak boleh saling menggagalkan.
  await prisma.queueEntry.createMany({ data: [{ eventId, userId }], skipDuplicates: true });
  await admit(eventId);

  const entry = await prisma.queueEntry.findUnique({ where: { eventId_userId: { eventId, userId } } });
  if (!entry || entry.admittedAt) return { status: 'admitted', position: 0 };
  const ahead = await prisma.queueEntry.count({ where: { eventId, admittedAt: null, id: { lt: entry.id } } });
  return { status: 'waiting', position: ahead + 1 };
}

async function assertAdmitted(tx, event, userId) {
  if (!event.queueEnabled) return;
  const entry = await tx.queueEntry.findUnique({ where: { eventId_userId: { eventId: event.id, userId } } });
  if (!entry?.admittedAt || entry.admittedAt < new Date(Date.now() - PASS_MS)) {
    throw new HttpError(403, 'Kamu perlu lewat antrean sebelum membeli tiket event ini.');
  }
}

module.exports = { join, assertAdmitted };

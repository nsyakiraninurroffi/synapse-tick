const { prisma } = require('../../lib/prisma');
const { HttpError } = require('../../lib/http');
const { parseTicketCode, checkTicketCode } = require('../../lib/codes');

/** Petugas hanya boleh bekerja di event tempat ia ditugaskan; organizer di event miliknya. */
async function assertGateAccess(user, eventId) {
  const event = await prisma.event.findFirst({
    where: {
      id: eventId,
      ...(user.role === 'organizer' ? { organizerId: user.id } : { staff: { some: { userId: user.id } } }),
    },
  });
  if (!event) throw new HttpError(403, 'Kamu tidak bertugas di event ini.');
  return event;
}

const include = { type: { select: { name: true, color: true } } };

const summary = (ticket) =>
  ticket && { id: ticket.id, holderName: ticket.holderName, type: ticket.type.name, usedAt: ticket.usedAt };

/** Periksa satu kode dan tandai tiket terpakai. Dipakai untuk scan online maupun sinkronisasi offline. */
async function admit({ eventId, staffId, code, at = new Date(), offline = false }) {
  const parsed = parseTicketCode(code);
  let ticket = parsed && (await prisma.ticket.findUnique({ where: { id: parsed.ticketId }, include }));
  let result;

  if (!ticket) result = 'invalid';
  else {
    const check = checkTicketCode(parsed, ticket.secret, at.getTime());
    if (check === 'invalid') result = 'invalid';
    else if (ticket.eventId !== eventId) result = 'wrong_event';
    else if (check === 'expired') result = 'expired_code';
    else if (ticket.status === 'used') result = 'already_used';
    else if (ticket.status !== 'active') result = 'not_active';
    else {
      // Satu UPDATE bersyarat: dua gate yang memindai bersamaan, hanya satu yang lolos.
      const { count } = await prisma.ticket.updateMany({
        where: { id: ticket.id, status: 'active' },
        data: { status: 'used', usedAt: at },
      });
      result = count ? 'granted' : 'already_used';
      ticket = await prisma.ticket.findUnique({ where: { id: ticket.id }, include });
    }
  }

  // Data pemegang hanya ditampilkan bila kodenya asli dan untuk event ini.
  const visible = ['granted', 'already_used', 'expired_code', 'not_active'].includes(result);
  await prisma.gateScan.create({
    data: { eventId, staffId, ticketId: visible ? ticket.id : null, result, offline, scannedAt: at },
  });
  return { result, ticket: visible ? summary(ticket) : null };
}

async function stats(eventId) {
  const [inside, total, recent] = await Promise.all([
    prisma.ticket.count({ where: { eventId, status: 'used' } }),
    prisma.ticket.count({ where: { eventId, status: { in: ['active', 'used'] } } }),
    prisma.gateScan.findMany({
      where: { eventId },
      orderBy: { scannedAt: 'desc' },
      take: 15,
      include: { ticket: { include } },
    }),
  ]);
  return {
    inside,
    total,
    recent: recent.map((s) => ({
      id: s.id,
      result: s.result,
      offline: s.offline,
      scannedAt: s.scannedAt,
      holderName: s.ticket?.holderName ?? null,
      type: s.ticket?.type.name ?? null,
    })),
  };
}

module.exports = { assertGateAccess, admit, stats };

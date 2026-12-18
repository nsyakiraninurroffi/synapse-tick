const { prisma } = require('../../lib/prisma');
const { HttpError } = require('../../lib/http');

/** Setiap akses organizer ke sebuah event wajib lewat fungsi ini. */
async function ownEvent(req, include) {
  const event = await prisma.event.findFirst({ where: { id: req.params.id, organizerId: req.user.id }, include });
  if (!event) throw new HttpError(404, 'Event tidak ditemukan.');
  return event;
}

module.exports = { ownEvent };

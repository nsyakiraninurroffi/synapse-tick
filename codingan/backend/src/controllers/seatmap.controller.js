const { hasEnded } = require('../utils/eventTime');
const { Prisma } = require('@prisma/client');
const { v4: uuidv4 } = require('uuid');
const prisma = require('../config/prisma');
const { purchaseBlock } = require('../services/purchaseRules.service');
const { calculateSplitPayment, getOrganizerTierFee } = require('../services/billing.service');
const { seatKey } = require('../lib/stadium');

const HOLD_MINUTES = 15; // sama dengan batas bayar tiket kategori
const ACTIVE = ['booking', 'lunas', 'check_in'];

/** Pesanan yang tidak dibayar dalam 15 menit dianggap batal, dan kursinya dilepas lagi. */
async function releaseStaleSeats(eventId) {
  await prisma.ticket.updateMany({
    where: { eventId, status: 'booking', createdAt: { lt: new Date(Date.now() - HOLD_MINUTES * 60 * 1000) } },
    data: { status: 'expired' },
  });
  await prisma.seatSlot.updateMany({
    where: { eventId, ticket: { is: { status: { in: ['expired', 'refunded'] } } } },
    data: { ticketId: null },
  });
}

const isValidSeat = (s) =>
  s && typeof s.section === 'string' && /^[1-9]\d{2}$/.test(s.section) &&
  Number.isInteger(s.row) && s.row > 0 && s.row < 100 &&
  Number.isInteger(s.number) && s.number > 0 && s.number < 100;

// GET /api/events/:id/seat-map — denah + kursi yang sudah terjual (publik)
const getSeatMap = async (req, res) => {
  const { id } = req.params;
  try {
    const event = await prisma.event.findUnique({
      where: { id },
      select: {
        id: true, isPublished: true, layout: true, maxTicketPerUser: true,
        seats: { select: { id: true, kategori: true, harga: true, warna: true, deskripsi: true }, orderBy: { sortOrder: 'asc' } },
      },
    });
    if (!event || !event.isPublished) return res.status(404).json({ success: false, message: 'Event tidak ditemukan.' });
    if (!event.layout) return res.status(404).json({ success: false, message: 'Event ini tidak memakai denah kursi.' });

    await releaseStaleSeats(id);
    const sold = await prisma.seatSlot.findMany({
      where: { eventId: id, ticketId: { not: null } },
      select: { section: true, row: true, number: true, categoryId: true },
    });

    const available = {};
    for (const c of event.seats) {
      available[c.id] = await prisma.seatSlot.count({ where: { eventId: id, categoryId: c.id, ticketId: null } });
    }

    return res.json({
      success: true,
      data: {
        layout: event.layout,
        categories: event.seats.map((c) => ({ ...c, harga: Number(c.harga) })),
        maxTicketPerUser: event.maxTicketPerUser || 4,
        available,
        taken: sold.map(seatKey),
      },
    });
  } catch (error) {
    console.error('GetSeatMap error:', error);
    return res.status(500).json({ success: false, message: 'Terjadi kesalahan server.' });
  }
};

class SeatTakenError extends Error {}

// POST /api/tickets/book-seats — pesan kursi tertentu; lanjut bayar lewat /checkout/:referenceId seperti biasa
const bookSeats = async (req, res) => {
  const { eventId, seats, promoCode, metodePembayaran = 'midtrans' } = req.body;
  const userId = req.user.id;

  try {
    if (!eventId || !Array.isArray(seats) || seats.length === 0 || !seats.every(isValidSeat)) {
      return res.status(400).json({ success: false, message: 'Pilih minimal satu kursi yang valid.' });
    }
    const wanted = new Map(seats.map((s) => [seatKey(s), s]));
    if (wanted.size !== seats.length) {
      return res.status(400).json({ success: false, message: 'Ada kursi yang dipilih dua kali.' });
    }

    const buyer = await prisma.user.findUnique({ where: { id: userId } });
    if (!buyer) return res.status(401).json({ success: false, message: 'Sesi tidak valid. Silakan login ulang.' });

    const event = await prisma.event.findUnique({ where: { id: eventId } });
    if (!event || !event.isPublished) return res.status(404).json({ success: false, message: 'Event belum tersedia.' });
    if (!event.layout) return res.status(400).json({ success: false, message: 'Event ini tidak memakai denah kursi.' });
    if (hasEnded(event)) return res.status(400).json({ success: false, message: 'Event ini sudah berakhir, penjualan tiket ditutup.' });

    const blocked = purchaseBlock(buyer, event);
    if (blocked) return res.status(403).json({ success: false, ...blocked });

    const maxTicket = event.maxTicketPerUser || 4;
    if (seats.length > maxTicket) {
      return res.status(400).json({ success: false, message: `Maksimal ${maxTicket} kursi per akun untuk event ini.` });
    }

    await releaseStaleSeats(eventId);

    const owned = await prisma.ticket.count({
      where: { userId, eventId, status: { in: ACTIVE } },
    });
    if (owned + seats.length > maxTicket) {
      return res.status(400).json({
        success: false,
        message: `Anda sudah memiliki ${owned} tiket aktif. Maksimal ${maxTicket} tiket per akun per event.`,
      });
    }

    const slots = await prisma.seatSlot.findMany({
      where: { eventId, OR: seats.map((s) => ({ section: s.section, row: s.row, number: s.number })) },
      include: { category: { select: { id: true, kategori: true, harga: true } } },
      orderBy: { id: 'asc' }, // urutan tetap agar dua pesanan bersamaan tidak saling mengunci
    });
    if (slots.length !== seats.length) {
      return res.status(404).json({ success: false, message: 'Ada kursi yang tidak ada di denah.' });
    }
    const takenNow = slots.filter((s) => s.ticketId);
    if (takenNow.length) {
      return res.status(409).json({
        success: false,
        message: 'Kursi yang kamu pilih baru saja dibeli orang lain. Pilih kursi lain.',
        data: { taken: takenNow.map(seatKey) },
      });
    }

    // Harga per kursi mengikuti kategori tiernya
    const totalAmount = slots.reduce((sum, s) => sum + parseFloat(s.category.harga.toString()), 0);
    let discountAmount = 0;
    let promoCodeId = null;
    if (promoCode) {
      const promo = await prisma.promoCode.findUnique({ where: { kode: String(promoCode).toUpperCase() } });
      if (promo && promo.eventId === eventId && promo.isActive &&
          new Date() <= promo.berlakuSampai && promo.terpakai < promo.kuota) {
        discountAmount = promo.isPercentage ? totalAmount * (parseFloat(promo.diskon) / 100) : parseFloat(promo.diskon);
        discountAmount = Math.min(discountAmount, totalAmount);
        promoCodeId = promo.id;
      }
    }

    const organizerTier = await getOrganizerTierFee(event.organizerId);
    const splitDetails = calculateSplitPayment({
      baseTotal: totalAmount,
      discountTotal: discountAmount,
      feePercent: organizerTier.feePercent,
      feePayer: event.feePayer || 'organizer',
    });

    const referenceId = `TRX-${uuidv4().substring(0, 8).toUpperCase()}`;
    const expiredAt = new Date(Date.now() + HOLD_MINUTES * 60 * 1000);

    // Satu transaksi database: kalau satu kursi gagal diambil, seluruh pesanan dibatalkan.
    const runBooking = () => prisma.$transaction(async (tx) => {
      const transaction = await tx.transaction.create({
        data: {
          userId, eventId,
          jumlah: totalAmount,
          diskon: discountAmount,
          totalBayar: splitDetails.totalBayar,
          platformFee: splitDetails.platformFee,
          organizerFee: splitDetails.organizerFee,
          feePayer: splitDetails.feePayer,
          feePercent: splitDetails.feePercent,
          splitSettled: false,
          metodePembayaran,
          status: 'pending',
          tipeTransaksi: 'beli_tiket',
          referenceId,
          promoCodeId,
          expiredAt,
        },
      });

      const tickets = [];
      for (const slot of slots) {
        const ticket = await tx.ticket.create({
          data: { eventId, userId, seatId: slot.categoryId, qrToken: '', status: 'booking' },
        });
        // UPDATE ... WHERE ticket_id IS NULL: hanya satu pembeli yang bisa menang atas kursi yang sama.
        const claimed = await tx.seatSlot.updateMany({
          where: { id: slot.id, ticketId: null },
          data: { ticketId: ticket.id },
        });
        if (claimed.count !== 1) throw new SeatTakenError(seatKey(slot));
        tickets.push({ id: ticket.id, status: ticket.status, section: slot.section, row: slot.row, number: slot.number, kategori: slot.category.kategori });
      }
      return { transaction, tickets };
    }, { maxWait: 10000, timeout: 20000 });

    // Dua pembeli yang berebut kursi yang sama bisa memicu deadlock/konflik tulis (P2034).
    // Ulangi otomatis: pemenang sudah commit, jadi pembeli kedua mendapat 409 yang rapi.
    let result;
    for (let attempt = 1; ; attempt++) {
      try {
        result = await runBooking();
        break;
      } catch (err) {
        const retryable = err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2034';
        if (!retryable || attempt >= 4) throw err;
        await new Promise((r) => setTimeout(r, 40 * attempt + Math.random() * 60));
      }
    }

    return res.status(201).json({
      success: true,
      message: 'Kursi berhasil dipesan! Selesaikan pembayaran dalam 15 menit.',
      data: {
        transaction: {
          id: result.transaction.id,
          referenceId,
          jumlah: totalAmount,
          diskon: discountAmount,
          totalBayar: splitDetails.totalBayar,
          platformFee: splitDetails.platformFee,
          organizerFee: splitDetails.organizerFee,
          feePayer: splitDetails.feePayer,
          feePercent: splitDetails.feePercent,
          metodePembayaran,
          expiredAt: expiredAt.toISOString(),
          status: 'pending',
        },
        splitDetails,
        tickets: result.tickets,
      },
    });
  } catch (error) {
    if (error instanceof SeatTakenError || (error instanceof Prisma.PrismaClientKnownRequestError && (error.code === 'P2002' || error.code === 'P2034'))) {
      return res.status(409).json({ success: false, message: 'Kursi yang kamu pilih baru saja dibeli orang lain. Pilih kursi lain.' });
    }
    console.error('BookSeats error:', error);
    return res.status(500).json({ success: false, message: error.message || 'Terjadi kesalahan server.' });
  }
};

module.exports = { getSeatMap, bookSeats, releaseStaleSeats };

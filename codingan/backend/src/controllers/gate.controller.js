const prisma = require('../config/prisma');
const { maskNik } = require('../services/purchaseRules.service');
const { decryptQRToken } = require('../utils/crypto.utils');
const { sendGateCheckInWhatsApp } = require('../utils/whatsappService');

// POST /api/gate/verify - Verify QR Code at Gate (Online mode)
const verifyGate = async (req, res) => {
  const { qrToken } = req.body;
  const staffId = req.user.id;

  if (!qrToken) {
    return res.status(400).json({ success: false, message: 'QR Token diperlukan.' });
  }

  try {
    const cleanRaw = typeof qrToken === 'string' ? qrToken.trim() : String(qrToken);
    let targetTicketId = null;

    // 1. Attempt AES-256 Decryption
    const payload = decryptQRToken(cleanRaw);
    if (payload && payload.ticketId) {
      targetTicketId = payload.ticketId;
    }

    // 2. If not AES encrypted, attempt URL / JSON / Raw ID extraction
    if (!targetTicketId) {
      if (cleanRaw.includes('/tickets/')) {
        const parts = cleanRaw.split('/tickets/');
        targetTicketId = parts[1].split('?')[0].split('/')[0].trim();
      } else if (cleanRaw.startsWith('{') && cleanRaw.endsWith('}')) {
        try {
          const parsed = JSON.parse(cleanRaw);
          targetTicketId = parsed.ticketId || parsed.id || null;
        } catch (_) {}
      }
    }

    // 3. Fallback: treat cleanRaw itself as ticket ID or search by qrToken directly
    let ticket = null;
    if (targetTicketId) {
      ticket = await prisma.ticket.findUnique({
        where: { id: targetTicketId },
        include: {
          user: { select: { id: true, nama: true, email: true, nikKtp: true } },
          event: { select: { namaEvent: true, lokasi: true } },
          seat: { select: { kategori: true } },
        },
      });
    }

    if (!ticket) {
      ticket = await prisma.ticket.findFirst({
        where: {
          OR: [
            { id: cleanRaw },
            { qrToken: cleanRaw },
          ],
        },
        include: {
          user: { select: { id: true, nama: true, email: true, nikKtp: true } },
          event: { select: { namaEvent: true, lokasi: true } },
          seat: { select: { kategori: true } },
        },
      });
    }

    if (!ticket) {
      return res.status(404).json({
        success: false,
        gateResult: 'NOT_FOUND',
        message: 'QR Tiket tidak ditemukan dalam database.',
      });
    }

    // 4. Check ticket status
    if (ticket.status === 'refunded') {
      return res.status(400).json({
        success: false,
        gateResult: 'REFUNDED',
        message: '❌ AKSES DITOLAK: Tiket ini telah dibatalkan / di-refund dan sudah tidak berlaku.',
        data: {
          ticketId: ticket.id,
          holder: ticket.user.nama,
          event: ticket.event.namaEvent,
          kategori: ticket.seat.kategori,
          status: 'refunded',
        },
      });
    }

    if (ticket.status === 'check_in') {
      return res.status(409).json({
        success: false,
        gateResult: 'ALREADY_USED',
        message: `Tiket sudah digunakan untuk check-in pada ${ticket.checkInAt ? ticket.checkInAt.toLocaleString('id-ID') : 'sebelumnya'}.`,
        data: {
          ticketId: ticket.id,
          holder: ticket.user.nama,
          event: ticket.event.namaEvent,
          kategori: ticket.seat.kategori,
          checkInAt: ticket.checkInAt,
        },
      });
    }

    if (ticket.status === 'booking') {
      return res.status(400).json({
        success: false,
        gateResult: 'NOT_PAID',
        message: 'Status tiket masih menunggu pembayaran (booking). Tidak dapat check-in.',
        data: { ticketId: ticket.id },
      });
    }

    if (ticket.status !== 'lunas') {
      return res.status(400).json({
        success: false,
        gateResult: 'INVALID_STATUS',
        message: `Status tiket tidak valid (${ticket.status}). Tidak dapat check-in.`,
        data: { ticketId: ticket.id },
      });
    }

    // 5. SUCCESS: Atomic update status to 'check_in'
    const updatedTicket = await prisma.ticket.update({
      where: { id: ticket.id },
      data: {
        status: 'check_in',
        checkInAt: new Date(),
      },
      include: {
        user: { select: { id: true, nama: true, email: true, noHp: true, nikKtp: true } },
        event: { select: { namaEvent: true, lokasi: true } },
        seat: { select: { kategori: true } },
        slot: { select: { section: true, row: true, number: true } },
      },
    });

    // Async trigger WhatsApp Gate Check-In notification
    setImmediate(async () => {
      try {
        await sendGateCheckInWhatsApp({
          ticket: updatedTicket,
          event: updatedTicket.event,
          seat: updatedTicket.seat,
          user: updatedTicket.user,
          staffName: req.user?.nama || 'Petugas Scanner Gate 1',
          gateName: 'Gate Utama (Fast Lane)',
        });
      } catch (waErr) {
        console.warn('[WhatsApp Gateway] Check-in notification error:', waErr.message);
      }
    });

    return res.json({
      success: true,
      gateResult: 'GRANTED',
      message: `✅ Akses diberikan! Selamat datang, ${updatedTicket.user.nama}!`,
      data: {
        ticketId: updatedTicket.id,
        holder: updatedTicket.user.nama,
        nik: maskNik(updatedTicket.user.nikKtp),
        event: updatedTicket.event.namaEvent,
        kategori: updatedTicket.seat.kategori,
        // Tiket bernomor kursi: staf gerbang bisa mengarahkan tamu ke blok, baris, dan kursinya.
        kursi: updatedTicket.slot
          ? `Blok ${updatedTicket.slot.section} · Baris ${updatedTicket.slot.row} · Kursi ${updatedTicket.slot.number}`
          : null,
        checkInAt: updatedTicket.checkInAt,
      },
    });
  } catch (error) {
    console.error('VerifyGate error:', error);
    return res.status(500).json({ success: false, message: 'Terjadi kesalahan server saat verifikasi gate.' });
  }
};

// POST /api/gate/sync - Sync offline check-in logs
const syncOfflineLogs = async (req, res) => {
  const { offlineLogs } = req.body;

  if (!offlineLogs || !Array.isArray(offlineLogs)) {
    return res.status(400).json({ success: false, message: 'offlineLogs harus berupa array.' });
  }

  const results = {
    success: 0,
    failed: 0,
    skipped: 0,
    details: [],
  };

  try {
    for (const log of offlineLogs) {
      const { ticketId, checkInAt } = log;

      try {
        const updateResult = await prisma.ticket.updateMany({
          where: { id: ticketId, status: 'lunas' },
          data: { status: 'check_in', checkInAt: new Date(checkInAt) },
        });

        if (updateResult.count === 0) {
          // If it failed, let's find out why
          const ticket = await prisma.ticket.findUnique({ where: { id: ticketId } });
          
          if (!ticket) {
            results.failed++;
            results.details.push({ ticketId, status: 'NOT_FOUND' });
            continue;
          }

          if (ticket.status === 'check_in') {
            results.skipped++;
            results.details.push({ ticketId, status: 'ALREADY_SYNCED' });
            continue;
          }

          results.failed++;
          results.details.push({ ticketId, status: 'INVALID_STATUS', ticketStatus: ticket.status });
          continue;
        }

        results.success++;
        results.details.push({ ticketId, status: 'SYNCED' });
      } catch (err) {
        results.failed++;
        results.details.push({ ticketId, status: 'ERROR', error: err.message });
      }
    }

    return res.json({
      success: true,
      message: `Sinkronisasi selesai: ${results.success} berhasil, ${results.failed} gagal, ${results.skipped} dilewati.`,
      data: results,
    });
  } catch (error) {
    console.error('SyncOfflineLogs error:', error);
    return res.status(500).json({ success: false, message: 'Terjadi kesalahan server.' });
  }
};

// GET /api/gate/download/:eventId - Pre-download valid tickets for offline use
const downloadEventTickets = async (req, res) => {
  const { eventId } = req.params;

  try {
    const tickets = await prisma.ticket.findMany({
      where: { eventId, status: 'lunas' },
      // FIX: Added eventId: true so offline tickets have complete schema for SQLite
      select: { id: true, qrToken: true, userId: true, eventId: true, status: true },
    });

    return res.json({
      success: true,
      message: `${tickets.length} tiket berhasil diunduh untuk mode offline.`,
      data: tickets,
      downloadedAt: new Date().toISOString(),
    });
  } catch (error) {
    console.error('DownloadEventTickets error:', error);
    return res.status(500).json({ success: false, message: 'Terjadi kesalahan server.' });
  }
};

// ── GET /api/gate/history — siapa saja yang sudah masuk, terbaru dulu ──
const getCheckInHistory = async (req, res) => {
  try {
    const startOfDay = new Date();
    startOfDay.setHours(0, 0, 0, 0);
    // Organizer hanya melihat check-in di event miliknya.
    const scope = { status: 'check_in' };
    if (req.user.role === 'organizer') scope.event = { organizerId: req.user.id };
    const [tickets, today, total] = await Promise.all([
      prisma.ticket.findMany({
        where: scope,
        orderBy: { checkInAt: 'desc' },
        take: 100,
        select: {
          id: true,
          checkInAt: true,
          user: { select: { nama: true } },
          event: { select: { namaEvent: true } },
          seat: { select: { kategori: true } },
        },
      }),
      prisma.ticket.count({ where: { ...scope, checkInAt: { gte: startOfDay } } }),
      prisma.ticket.count({ where: scope }),
    ]);
    return res.json({
      success: true,
      data: {
        today,
        total,
        entries: tickets.map((t) => ({
          id: t.id,
          checkInAt: t.checkInAt,
          holder: t.user.nama,
          event: t.event.namaEvent,
          kategori: t.seat.kategori,
        })),
      },
    });
  } catch (error) {
    console.error('GateHistory error:', error.message);
    return res.status(500).json({ success: false, message: 'Riwayat tidak bisa dimuat.' });
  }
};

module.exports = { getCheckInHistory, verifyGate, syncOfflineLogs, downloadEventTickets };

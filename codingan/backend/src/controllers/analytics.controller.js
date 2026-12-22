const prisma = require('../config/prisma');

// GET /api/analytics/dashboard - Organizer dashboard overview
const getOrganizerDashboard = async (req, res) => {
  const organizerId = req.user.id;

  try {
    const events = await prisma.event.findMany({
      where: { organizerId },
      include: {
        seats: true,
        _count: {
          select: {
            tickets: { where: { status: { in: ['lunas', 'check_in'] } } },
          },
        },
      },
    });

    // Calculate totals
    const totalEvents = events.length;
    const publishedEvents = events.filter((e) => e.isPublished).length;
    const totalTicketsSold = events.reduce((sum, e) => sum + e._count.tickets, 0);

    // Calculate total revenue from transactions
    const revenue = await prisma.transaction.aggregate({
      where: {
        event: { organizerId },
        status: 'success',
        tipeTransaksi: 'beli_tiket',
      },
      _sum: { jumlah: true },
    });

    // Per-event analytics
    const eventAnalytics = events.map((event) => {
      const totalCapacity = event.seats.reduce((sum, s) => sum + s.kuota, 0);
      const soldTickets = event._count.tickets;
      return {
        id: event.id,
        namaEvent: event.namaEvent,
        tanggal: event.tanggal,
        isPublished: event.isPublished,
        totalCapacity,
        soldTickets,
        availableTickets: totalCapacity - soldTickets,
        occupancyRate: totalCapacity > 0 ? ((soldTickets / totalCapacity) * 100).toFixed(1) : 0,
      };
    });

    // Recent check-ins
    const recentCheckIns = await prisma.ticket.findMany({
      where: {
        event: { organizerId },
        status: 'check_in',
      },
      orderBy: { checkInAt: 'desc' },
      take: 10,
      include: {
        user: { select: { nama: true, email: true } },
        event: { select: { namaEvent: true } },
        seat: { select: { kategori: true } },
      },
    });

    const totalCheckIns = await prisma.ticket.count({ where: { event: { organizerId }, status: 'check_in' } });

    return res.json({
      success: true,
      data: {
        summary: {
          totalEvents,
          publishedEvents,
          totalTicketsSold,
          totalCheckIns,
          totalRevenue: parseFloat(revenue._sum.jumlah?.toString() || '0'),
        },
        eventAnalytics,
        recentCheckIns,
      },
    });
  } catch (error) {
    console.error('GetOrganizerDashboard error:', error);
    return res.status(500).json({ success: false, message: 'Terjadi kesalahan server.' });
  }
};

// GET /api/analytics/events/:eventId - Detailed event analytics
const getEventAnalytics = async (req, res) => {
  const { eventId } = req.params;
  const organizerId = req.user.id;

  try {
    const event = await prisma.event.findFirst({
      where: { id: eventId, organizerId },
      include: {
        seats: {
          include: {
            _count: { select: { tickets: { where: { status: { in: ['lunas', 'check_in'] } } } } },
          },
        },
      },
    });

    if (!event) {
      return res.status(404).json({ success: false, message: 'Event tidak ditemukan.' });
    }

    // Ticket status breakdown
    const ticketStatusBreakdown = await prisma.ticket.groupBy({
      by: ['status'],
      where: { eventId },
      _count: { status: true },
    });

    // Revenue per seat category
    const revenuePerCategory = await Promise.all(
      event.seats.map(async (seat) => {
        const soldTickets = seat._count.tickets;
        return {
          kategori: seat.kategori,
          harga: parseFloat(seat.harga.toString()),
          kuota: seat.kuota,
          terjual: soldTickets,
          tersedia: seat.kuota - soldTickets,
          revenue: parseFloat(seat.harga.toString()) * soldTickets,
        };
      })
    );

    // Check-in timeline (hourly)
    const checkIns = await prisma.ticket.findMany({
      where: { eventId, status: 'check_in' },
      select: { checkInAt: true },
      orderBy: { checkInAt: 'asc' },
    });

    // Vendor revenue for this event
    const vendorRevenue = await prisma.boothTransaction.aggregate({
      where: { vendor: { eventId }, status: 'success' },
      _sum: { nominal: true },
    });

    return res.json({
      success: true,
      data: {
        event: { id: event.id, namaEvent: event.namaEvent, tanggal: event.tanggal },
        ticketStatusBreakdown,
        revenuePerCategory,
        totalRevenue: revenuePerCategory.reduce((sum, c) => sum + c.revenue, 0),
        vendorRevenue: parseFloat(vendorRevenue._sum.nominal?.toString() || '0'),
        checkInCount: checkIns.length,
        checkInTimeline: checkIns.map((c) => c.checkInAt),
      },
    });
  } catch (error) {
    console.error('GetEventAnalytics error:', error);
    return res.status(500).json({ success: false, message: 'Terjadi kesalahan server.' });
  }
};

// GET /api/analytics/export/csv - Export ticket sales to CSV
const exportSalesReportCsv = async (req, res) => {
  const organizerId = req.user.id;
  const { eventId } = req.query;

  try {
    const where = {
      event: { organizerId: req.user.role === 'superadmin' ? undefined : organizerId },
      ...(eventId && { eventId }),
    };

    const tickets = await prisma.ticket.findMany({
      where,
      include: {
        event: { select: { namaEvent: true, tanggal: true } },
        seat: { select: { kategori: true, harga: true } },
        user: { select: { nama: true, email: true, nikKtp: true } },
      },
      orderBy: { createdAt: 'desc' },
    });

    const headers = [
      'No',
      'ID Tiket',
      'Nama Event',
      'Kategori Kursi',
      'Nama Pembeli',
      'Email Pembeli',
      'NIK KTP',
      'Harga Tiket (IDR)',
      'Status Tiket',
      'Tanggal Pembelian',
      'Waktu Check-In',
    ];

    const escapeCsv = (str) => {
      if (str === null || str === undefined) return '""';
      const clean = String(str).replace(/"/g, '""');
      return `"${clean}"`;
    };

    const rows = tickets.map((t, idx) => [
      idx + 1,
      escapeCsv(t.id),
      escapeCsv(t.event?.namaEvent || '-'),
      escapeCsv(t.seat?.kategori || '-'),
      escapeCsv(t.user?.nama || '-'),
      escapeCsv(t.user?.email || '-'),
      escapeCsv(t.user?.nikKtp || '-'),
      Number(t.seat?.harga || 0),
      escapeCsv(t.status),
      escapeCsv(t.createdAt ? new Date(t.createdAt).toLocaleString('id-ID') : '-'),
      escapeCsv(t.checkInAt ? new Date(t.checkInAt).toLocaleString('id-ID') : '-'),
    ].join(','));

    // Prepend UTF-8 BOM for Microsoft Excel compatibility
    const csvContent = '\uFEFF' + [headers.join(','), ...rows].join('\r\n');

    const timestamp = new Date().toISOString().slice(0, 10);
    const filename = `Laporan_Penjualan_SynapseTick_${timestamp}.csv`;

    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    return res.send(csvContent);
  } catch (error) {
    console.error('ExportSalesReportCsv error:', error);
    return res.status(500).json({ success: false, message: 'Gagal mengekspor laporan CSV.' });
  }
};

// GET /api/analytics/export/pdf - Export Executive Settlement PDF
const exportSettlementPdf = async (req, res) => {
  const organizerId = req.user.id;
  const { eventId } = req.query;
  const PDFDocument = require('pdfkit');

  try {
    const organizer = await prisma.user.findUnique({
      where: { id: organizerId },
      select: { nama: true, email: true },
    });

    const where = {
      organizerId: req.user.role === 'superadmin' ? undefined : organizerId,
      ...(eventId && { id: eventId }),
    };

    const events = await prisma.event.findMany({
      where,
      include: {
        seats: true,
        tickets: {
          include: { seat: true, user: true },
        },
      },
      orderBy: { tanggal: 'desc' },
    });

    if (events.length === 0) {
      return res.status(404).json({ success: false, message: 'Data event tidak ditemukan untuk diekspor.' });
    }

    const doc = new PDFDocument({ size: 'A4', margin: 40 });
    const buffers = [];
    doc.on('data', (chunk) => buffers.push(chunk));
    doc.on('end', () => {
      const pdfBuffer = Buffer.concat(buffers);
      const timestamp = new Date().toISOString().slice(0, 10);
      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader('Content-Disposition', `attachment; filename="Settlement_Report_SynapseTick_${timestamp}.pdf"`);
      res.send(pdfBuffer);
    });

    const formatRupiah = (num) => `Rp ${Number(num || 0).toLocaleString('id-ID')}`;

    // Header styling
    doc.rect(0, 0, doc.page.width, 100).fill('#0F172A');
    doc.fillColor('#FFFFFF').fontSize(20).text('SYNAPSETICK — EXECUTIVE SETTLEMENT REPORT', 40, 30, { characterSpacing: 1 });
    doc.fontSize(10).fillColor('#94A3B8').text('Laporan Resmi Penjualan Tiket & Rekonsiliasi Keuangan Penyelenggara', 40, 58);

    doc.fillColor('#0F172A').fontSize(11);
    doc.y = 120;

    // Metadata block
    doc.fontSize(10).fillColor('#475569');
    doc.text(`Nama Penyelenggara : ${organizer?.nama || 'Event Organizer'}`);
    doc.text(`Email Penyelenggara : ${organizer?.email || '-'}`);
    doc.text(`Tanggal Laporan     : ${new Date().toLocaleDateString('id-ID', { dateStyle: 'full' })}`);
    doc.text(`Total Acara Diulas  : ${events.length} Event`);
    doc.moveDown(1.5);

    // Calculate aggregated metrics
    let grandTotalTickets = 0;
    let grandTotalPaid = 0;
    let grandTotalRevenue = 0;
    let grandTotalCheckIns = 0;

    events.forEach(evt => {
      const paidTickets = evt.tickets.filter(t => t.status === 'lunas' || t.status === 'check_in');
      const checkInTickets = evt.tickets.filter(t => t.status === 'check_in');
      grandTotalTickets += evt.tickets.length;
      grandTotalPaid += paidTickets.length;
      grandTotalCheckIns += checkInTickets.length;
      paidTickets.forEach(t => {
        grandTotalRevenue += Number(t.seat?.harga || 0);
      });
    });

    // KPI Summary Box
    doc.roundedRect(40, doc.y, doc.page.width - 80, 70, 8).fill('#F8FAFC').stroke('#E2E8F0');
    const kpiY = doc.y + 12;
    doc.fillColor('#64748B').fontSize(9).text('TOTAL TIKET TERJUAL', 60, kpiY);
    doc.fillColor('#0F172A').fontSize(14).text(`${grandTotalPaid} Tiket`, 60, kpiY + 16);

    doc.fillColor('#64748B').fontSize(9).text('TINGKAT KEHADIRAN (GATE)', 220, kpiY);
    const attendanceRate = grandTotalPaid > 0 ? ((grandTotalCheckIns / grandTotalPaid) * 100).toFixed(1) : '0';
    doc.fillColor('#0F172A').fontSize(14).text(`${attendanceRate}% (${grandTotalCheckIns} hadir)`, 220, kpiY + 16);

    doc.fillColor('#64748B').fontSize(9).text('TOTAL GROSS OMZET', 400, kpiY);
    doc.fillColor('#16A34A').fontSize(14).text(formatRupiah(grandTotalRevenue), 400, kpiY + 16);

    doc.y = kpiY + 75;
    doc.moveDown(1);

    // Event Breakdown Table
    doc.fillColor('#0F172A').fontSize(13).text('Ringkasan per Event & Kategori Kursi:', 40, doc.y);
    doc.moveDown(0.5);

    events.forEach((evt, idx) => {
      if (doc.y > doc.page.height - 120) doc.addPage();

      doc.fillColor('#1E293B').fontSize(11).text(`${idx + 1}. ${evt.namaEvent}`, 40, doc.y, { underline: true });
      doc.fontSize(9).fillColor('#64748B').text(`Jadwal: ${new Date(evt.tanggal).toLocaleDateString('id-ID')} | Lokasi: ${evt.lokasi}`);
      doc.moveDown(0.5);

      evt.seats.forEach(s => {
        const seatTickets = evt.tickets.filter(t => t.seatId === s.id && (t.status === 'lunas' || t.status === 'check_in'));
        const subtotal = seatTickets.length * Number(s.harga);
        doc.fontSize(9).fillColor('#334155').text(`   • ${s.kategori}: ${seatTickets.length}/${s.kuota} terjual @ ${formatRupiah(s.harga)} = ${formatRupiah(subtotal)}`);
      });
      doc.moveDown(1);
    });

    // Official Seal / Signature Footer
    if (doc.y > doc.page.height - 100) doc.addPage();
    doc.moveDown(2);
    doc.fontSize(8).fillColor('#94A3B8').text('Laporan ini diterbitkan secara otomatis oleh Platform SynapseTick Cloud SaaS dan sah sebagai dokumen settlement keuangan.', { align: 'center' });
    doc.text(`Dokumen ID: SETTLE-${Date.now()}-${organizerId.slice(0, 8)}`, { align: 'center' });

    doc.end();
  } catch (error) {
    console.error('ExportSettlementPdf error:', error);
    return res.status(500).json({ success: false, message: 'Gagal mengekspor settlement PDF.' });
  }
};

module.exports = {
  getOrganizerDashboard,
  getEventAnalytics,
  exportSalesReportCsv,
  exportSettlementPdf,
};

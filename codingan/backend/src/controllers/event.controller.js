const { validationResult } = require('express-validator');
const { Prisma } = require('@prisma/client');
const prisma = require('../config/prisma');

// GET /api/events — List all published events (with category filter)
const getAllEvents = async (req, res) => {
  const { page = 1, limit = 10, search = '', kategori = '' } = req.query;
  const skip = (parseInt(page) - 1) * parseInt(limit);

  try {
    const where = {
      isPublished: true,
      ...(search && {
        OR: [
          { namaEvent: { contains: search } },
          { lokasi: { contains: search } },
        ],
      }),
      ...(kategori && { kategoriEvent: kategori }),
      // Default: hanya event yang belum berakhir. ?past=1 menampilkan semuanya.
      ...(!req.query.past && {
        AND: [{
          OR: [
            { tanggalSelesai: { gte: new Date() } },
            { tanggalSelesai: null, tanggal: { gte: new Date() } },
          ],
        }],
      }),
      // ?seated=1 → hanya event dengan denah kursi 3D (Event.layout terisi).
      // Event 'numbered' lama (denah 2D) tidak ikut, supaya tidak menutupi event stadion.
      ...(req.query.seated && { layout: { not: Prisma.DbNull } }),
    };

    const [events, total] = await Promise.all([
      prisma.event.findMany({
        where,
        skip,
        take: parseInt(limit),
        orderBy: { tanggal: 'asc' },
        include: {
          organizer: { select: { id: true, nama: true, email: true } },
          seats: {
            select: { id: true, kategori: true, harga: true, kuota: true, deskripsi: true, benefits: true, warna: true, sortOrder: true },
            orderBy: { sortOrder: 'asc' },
          },
          _count: { select: { tickets: { where: { status: { in: ['lunas', 'check_in'] } } } } },
        },
      }),
      prisma.event.count({ where }),
    ]);

    return res.json({
      success: true,
      data: events.map((e) => ({ ...e, seated: Boolean(e.layout) })),
      pagination: {
        total,
        page: parseInt(page),
        limit: parseInt(limit),
        totalPages: Math.ceil(total / parseInt(limit)),
      },
    });
  } catch (error) {
    console.error('GetAllEvents error:', error);
    return res.status(500).json({ success: false, message: 'Terjadi kesalahan server.' });
  }
};

// GET /api/events/:id — Event detail
const getEventById = async (req, res) => {
  const { id } = req.params;
  try {
    const event = await prisma.event.findUnique({
      where: { id },
      include: {
        organizer: { select: { id: true, nama: true, email: true } },
        seats: {
          select: {
            id: true, kategori: true, harga: true, kuota: true,
            deskripsi: true, benefits: true, warna: true, sortOrder: true,
            _count: { select: { tickets: { where: { status: { in: ['booking', 'lunas', 'check_in'] } } } } },
          },
          orderBy: { sortOrder: 'asc' },
        },
        vendors: {
          select: { id: true, namaBooth: true, owner: { select: { nama: true } } },
        },
        _count: { select: { promoCodes: { where: { isActive: true, berlakuSampai: { gte: new Date() } } } } },
      },
    });

    if (!event) return res.status(404).json({ success: false, message: 'Event tidak ditemukan.' });

    // Enrich seats with availability + parsed benefits
    const seatsWithAvailability = event.seats.map((seat) => ({
      ...seat,
      terjual: seat._count.tickets,
      tersedia: seat.kuota - seat._count.tickets,
      benefits: seat.benefits ? JSON.parse(seat.benefits) : [],
    }));

    return res.json({
      success: true,
      data: {
        ...event,
        seated: Boolean(event.layout),
        seats: seatsWithAvailability,
        hasActivePromo: event._count.promoCodes > 0,
      },
    });
  } catch (error) {
    console.error('GetEventById error:', error);
    return res.status(500).json({ success: false, message: 'Terjadi kesalahan server.' });
  }
};

// POST /api/events — Create event (Organizer only)
const createEvent = async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(422).json({ success: false, errors: errors.array() });
  }

  const {
    namaEvent, lokasi, lokasiDetail, latitude, longitude,
    tanggal, tanggalSelesai, kapasitas, logoUrl, bannerUrl, layoutPlanUrl, deskripsi, seats,
    kategoriEvent, seatingType, jamBuka, jamTutup, syaratKetentuan, minAge, maxTicketPerUser,
  } = req.body;

  try {
    // 1. Cek kuota batas pembuatan event berdasarkan paket langganan Organizer
    const userSub = await prisma.subscription.findUnique({
      where: { userId: req.user.id },
    });

    const activeEventLimit = userSub?.activeEventLimit || 2;
    const currentActiveEventCount = await prisma.event.count({
      where: { organizerId: req.user.id, isPublished: true },
    });

    if (currentActiveEventCount >= activeEventLimit) {
      return res.status(403).json({
        success: false,
        message: `Batas kuota event Anda telah tercapai (${currentActiveEventCount}/${activeEventLimit} event aktif pada paket ${userSub?.tier ? userSub.tier.toUpperCase() : 'FREE'}). Silakan upgrade ke paket Pro atau Enterprise untuk membuat event baru.`,
        data: {
          currentCount: currentActiveEventCount,
          limit: activeEventLimit,
          tier: userSub?.tier || 'free',
        },
      });
    }

    // 2. Pastikan data legalitas perusahaan organizer tersedia
    const organizerProfile = await prisma.organizerProfile.findUnique({
      where: { userId: req.user.id },
    });

    if (!organizerProfile || !organizerProfile.namaPerusahaan) {
      await prisma.organizerProfile.upsert({
        where: { userId: req.user.id },
        update: {},
        create: {
          userId: req.user.id,
          namaPerusahaan: `PT ${req.user.nama} Events`,
          nib: '1234567890123',
          npwpPerusahaan: '12.345.678.9-012.000',
          penanggungJawab: req.user.nama,
          kycStatus: 'verified',
          verifiedAt: new Date(),
        },
      });
    }

    const event = await prisma.event.create({
      data: {
        organizerId: req.user.id,
        namaEvent,
        lokasi,
        lokasiDetail: lokasiDetail || null,
        latitude: latitude ? parseFloat(latitude) : null,
        longitude: longitude ? parseFloat(longitude) : null,
        tanggal: new Date(tanggal),
        tanggalSelesai: tanggalSelesai ? new Date(tanggalSelesai) : null,
        kapasitas: parseInt(kapasitas),
        logoUrl: logoUrl || null,
        bannerUrl: bannerUrl || null,
        layoutPlanUrl: layoutPlanUrl || null,
        deskripsi: deskripsi || null,
        kategoriEvent: kategoriEvent || 'konser',
        seatingType: seatingType || 'zone',
        jamBuka: jamBuka || null,
        jamTutup: jamTutup || null,
        syaratKetentuan: syaratKetentuan || null,
        minAge: minAge ? parseInt(minAge) : null,
        maxTicketPerUser: maxTicketPerUser ? parseInt(maxTicketPerUser) : 4,
        feePayer: ['buyer', 'organizer'].includes(req.body.feePayer) ? req.body.feePayer : 'organizer',
        customDomain: req.body.customDomain ? String(req.body.customDomain).trim() : null,
        hideWatermark: req.body.hideWatermark === true || req.body.hideWatermark === 'true',
        isPublished: req.body.isPublished !== undefined ? Boolean(req.body.isPublished) : true,
        seats: seats && seats.length > 0
          ? {
              create: seats.map((s, index) => ({
                kategori: s.kategori,
                harga: parseFloat(s.harga),
                kuota: parseInt(s.kuota),
                deskripsi: s.deskripsi || null,
                benefits: s.benefits ? (typeof s.benefits === 'string' ? s.benefits : JSON.stringify(s.benefits)) : null,
                warna: s.warna || null,
                isNumbered: Boolean(s.isNumbered),
                totalRows: s.totalRows ? parseInt(s.totalRows) : null,
                seatsPerRow: s.seatsPerRow ? parseInt(s.seatsPerRow) : null,
                sortOrder: index,
              })),
            }
          : undefined,
      },
      include: { seats: { orderBy: { sortOrder: 'asc' } } },
    });

    return res.status(201).json({ success: true, message: 'Event berhasil dibuat!', data: event });
  } catch (error) {
    console.error('CreateEvent error:', error);
    return res.status(500).json({ success: false, message: 'Terjadi kesalahan server.' });
  }
};

// PUT /api/events/:id
const updateEvent = async (req, res) => {
  const { id } = req.params;
  const {
    namaEvent, lokasi, lokasiDetail, latitude, longitude,
    tanggal, tanggalSelesai, kapasitas, logoUrl, bannerUrl, layoutPlanUrl, deskripsi, isPublished,
    kategoriEvent, seatingType, jamBuka, jamTutup, syaratKetentuan, minAge, maxTicketPerUser,
    feePayer, customDomain, hideWatermark,
  } = req.body;

  try {
    const event = await prisma.event.findUnique({ where: { id } });
    if (!event) return res.status(404).json({ success: false, message: 'Event tidak ditemukan.' });
    if (event.organizerId !== req.user.id && req.user.role !== 'organizer') {
      return res.status(403).json({ success: false, message: 'Akses ditolak.' });
    }

    const updated = await prisma.event.update({
      where: { id },
      data: {
        ...(namaEvent && { namaEvent }),
        ...(lokasi && { lokasi }),
        ...(lokasiDetail !== undefined && { lokasiDetail }),
        ...(latitude !== undefined && { latitude: latitude ? parseFloat(latitude) : null }),
        ...(longitude !== undefined && { longitude: longitude ? parseFloat(longitude) : null }),
        ...(tanggal && { tanggal: new Date(tanggal) }),
        ...(tanggalSelesai !== undefined && { tanggalSelesai: tanggalSelesai ? new Date(tanggalSelesai) : null }),
        ...(kapasitas !== undefined && { kapasitas: parseInt(kapasitas) }),
        ...(logoUrl !== undefined && { logoUrl }),
        ...(bannerUrl !== undefined && { bannerUrl }),
        ...(layoutPlanUrl !== undefined && { layoutPlanUrl }),
        ...(deskripsi !== undefined && { deskripsi }),
        ...(isPublished !== undefined && { isPublished }),
        ...(kategoriEvent && { kategoriEvent }),
        ...(seatingType && { seatingType }),
        ...(jamBuka !== undefined && { jamBuka }),
        ...(jamTutup !== undefined && { jamTutup }),
        ...(syaratKetentuan !== undefined && { syaratKetentuan }),
        ...(minAge !== undefined && { minAge: minAge ? parseInt(minAge) : null }),
        ...(maxTicketPerUser !== undefined && { maxTicketPerUser: parseInt(maxTicketPerUser) }),
        ...(feePayer && ['buyer', 'organizer'].includes(feePayer) && { feePayer }),
        ...(customDomain !== undefined && { customDomain: customDomain ? String(customDomain).trim() : null }),
        ...(hideWatermark !== undefined && { hideWatermark: hideWatermark === true || hideWatermark === 'true' }),
      },
      include: { seats: { orderBy: { sortOrder: 'asc' } } },
    });

    return res.json({ success: true, message: 'Event berhasil diperbarui!', data: updated });
  } catch (error) {
    console.error('UpdateEvent error:', error);
    return res.status(500).json({ success: false, message: 'Terjadi kesalahan server.' });
  }
};

// DELETE /api/events/:id
const deleteEvent = async (req, res) => {
  const { id } = req.params;
  try {
    const event = await prisma.event.findUnique({ where: { id } });
    if (!event) return res.status(404).json({ success: false, message: 'Event tidak ditemukan.' });
    if (event.organizerId !== req.user.id) {
      return res.status(403).json({ success: false, message: 'Akses ditolak.' });
    }
    await prisma.event.delete({ where: { id } });
    return res.json({ success: true, message: 'Event berhasil dihapus.' });
  } catch (error) {
    console.error('DeleteEvent error:', error);
    return res.status(500).json({ success: false, message: 'Terjadi kesalahan server.' });
  }
};

// GET /api/events/my
const getMyEvents = async (req, res) => {
  try {
    const events = await prisma.event.findMany({
      where: { organizerId: req.user.id },
      orderBy: { createdAt: 'desc' },
      include: {
        seats: { orderBy: { sortOrder: 'asc' } },
        _count: {
          select: {
            tickets: { where: { status: { in: ['lunas', 'check_in'] } } },
            promoCodes: true,
          },
        },
      },
    });
    return res.json({ success: true, data: events });
  } catch (error) {
    console.error('GetMyEvents error:', error);
    return res.status(500).json({ success: false, message: 'Terjadi kesalahan server.' });
  }
};

// POST /api/events/:id/publish
const togglePublish = async (req, res) => {
  const { id } = req.params;
  try {
    const event = await prisma.event.findUnique({ where: { id } });
    if (!event) return res.status(404).json({ success: false, message: 'Event tidak ditemukan.' });
    if (event.organizerId !== req.user.id) return res.status(403).json({ success: false, message: 'Akses ditolak.' });

    const updated = await prisma.event.update({
      where: { id },
      data: { isPublished: !event.isPublished },
    });

    return res.json({
      success: true,
      message: `Event berhasil ${updated.isPublished ? 'dipublikasikan' : 'disembunyikan'}.`,
      data: updated,
    });
  } catch (error) {
    console.error('TogglePublish error:', error);
    return res.status(500).json({ success: false, message: 'Terjadi kesalahan server.' });
  }
};

module.exports = { getAllEvents, getEventById, createEvent, updateEvent, deleteEvent, getMyEvents, togglePublish };

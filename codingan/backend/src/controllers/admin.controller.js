const prisma = require('../config/prisma');
const { sendKycApprovedEmail, sendKycRejectedEmail } = require('../utils/emailService');

// GET /api/admin/dashboard — Platform-wide overview for Super Admin
const getAdminDashboard = async (req, res) => {
  try {
    const [
      totalUsers,
      totalEvents,
      totalTicketsSold,
      totalRevenue,
      pendingWithdrawals,
      pendingOrganizerKyc,
      recentTransactions,
      usersByRole,
    ] = await Promise.all([
      prisma.user.count(),
      prisma.event.count(),
      prisma.ticket.count({ where: { status: { in: ['lunas', 'check_in'] } } }),
      prisma.transaction.aggregate({
        where: { status: 'success', tipeTransaksi: 'beli_tiket' },
        _sum: { totalBayar: true },
      }),
      prisma.withdrawal.count({ where: { status: 'pending' } }),
      prisma.organizerProfile.count({ where: { kycStatus: 'pending' } }),
      prisma.transaction.findMany({
        where: { status: 'success' },
        orderBy: { createdAt: 'desc' },
        take: 10,
        include: {
          user: { select: { nama: true, email: true } },
          event: { select: { namaEvent: true } },
        },
      }),
      prisma.user.groupBy({
        by: ['role'],
        _count: { role: true },
      }),
    ]);

    return res.json({
      success: true,
      data: {
        summary: {
          totalUsers,
          totalEvents,
          totalTicketsSold,
          totalRevenue: parseFloat(totalRevenue._sum.totalBayar?.toString() || '0'),
          pendingWithdrawals,
          pendingOrganizerKyc,
        },
        usersByRole: usersByRole.map((r) => ({ role: r.role, count: r._count.role })),
        recentTransactions,
      },
    });
  } catch (error) {
    console.error('GetAdminDashboard error:', error);
    return res.status(500).json({ success: false, message: 'Terjadi kesalahan server.' });
  }
};

// GET /api/admin/users — List all users with pagination & role filter
const getAllUsers = async (req, res) => {
  const { page = 1, limit = 20, role = '', search = '' } = req.query;
  const skip = (parseInt(page) - 1) * parseInt(limit);

  try {
    const where = {
      ...(role && { role }),
      ...(search && {
        OR: [
          { nama: { contains: search } },
          { email: { contains: search } },
          { nikKtp: { contains: search } },
          ...(['pengunjung', 'organizer', 'staff', 'vendor', 'superadmin'].includes(search.toLowerCase())
            ? [{ role: search.toLowerCase() }]
            : []),
        ],
      }),
    };

    const [users, total] = await Promise.all([
      prisma.user.findMany({
        where,
        skip,
        take: parseInt(limit),
        orderBy: { createdAt: 'desc' },
        select: {
          id: true,
          nama: true,
          email: true,
          role: true,
          noHp: true,
          nikKtp: true,
          isKycVerified: true,
          createdAt: true,
          organizerProfile: { select: { kycStatus: true, namaPerusahaan: true, nib: true } },
          subscription: { select: { tier: true, activeEventLimit: true } },
          _count: { select: { tickets: true, events: true, transactions: true } },
        },
      }),
      prisma.user.count({ where }),
    ]);

    return res.json({
      success: true,
      data: users,
      pagination: { total, page: parseInt(page), limit: parseInt(limit), totalPages: Math.ceil(total / parseInt(limit)) },
    });
  } catch (error) {
    console.error('GetAllUsers error:', error);
    return res.status(500).json({ success: false, message: 'Terjadi kesalahan server.' });
  }
};

// GET /api/admin/organizers/kyc — List Organizer KYC Submissions
const getOrganizerKycList = async (req, res) => {
  const { page = 1, limit = 20, status = '' } = req.query;
  const skip = (parseInt(page) - 1) * parseInt(limit);

  try {
    const where = status ? { kycStatus: status } : {};

    const [profiles, total] = await Promise.all([
      prisma.organizerProfile.findMany({
        where,
        skip,
        take: parseInt(limit),
        orderBy: { createdAt: 'desc' },
        include: {
          user: { select: { id: true, nama: true, email: true, noHp: true } },
        },
      }),
      prisma.organizerProfile.count({ where }),
    ]);

    return res.json({
      success: true,
      data: profiles,
      pagination: { total, page: parseInt(page), limit: parseInt(limit), totalPages: Math.ceil(total / parseInt(limit)) },
    });
  } catch (error) {
    console.error('GetOrganizerKycList error:', error);
    return res.status(500).json({ success: false, message: 'Terjadi kesalahan server.' });
  }
};

// PUT /api/admin/organizers/:id/verify-kyc — Approve or Reject Organizer KYC
const verifyOrganizerKyc = async (req, res) => {
  const { id } = req.params; // organizerProfile id
  const { action, rejectionReason } = req.body; // action: 'verified' | 'rejected'
  const adminId = req.user.id;

  if (!['verified', 'rejected'].includes(action)) {
    return res.status(400).json({ success: false, message: 'Action harus "verified" atau "rejected".' });
  }

  if (action === 'rejected' && !rejectionReason) {
    return res.status(400).json({ success: false, message: 'Alasan penolakan (rejectionReason) wajib diisi.' });
  }

  try {
    const profile = await prisma.organizerProfile.findUnique({ where: { id } });
    if (!profile) {
      return res.status(404).json({ success: false, message: 'Profil Organizer tidak ditemukan.' });
    }

    const updated = await prisma.organizerProfile.update({
      where: { id },
      data: {
        kycStatus: action,
        rejectionReason: action === 'rejected' ? rejectionReason : null,
        verifiedAt: action === 'verified' ? new Date() : null,
        verifiedBy: adminId,
      },
      include: {
        user: { select: { id: true, nama: true, email: true } },
      },
    });

    // Synchronize User table isKycVerified status
    await prisma.user.update({
      where: { id: profile.userId },
      data: {
        isKycVerified: action === 'verified',
        kycVerifiedAt: action === 'verified' ? new Date() : null,
      },
    });

    // ── Send KYC status email notification (fire-and-forget) ──
    if (updated.user?.email) {
      const emailPayload = {
        user: { nama: updated.user.nama, email: updated.user.email },
        companyName: updated.namaPerusahaan || 'Organizer',
      };

      if (action === 'verified') {
        sendKycApprovedEmail(emailPayload)
          .then((res) => console.log(`[AdminKYC] Approved email result:`, res))
          .catch((err) => console.error(`[AdminKYC] Approved email error:`, err.message));
      } else {
        sendKycRejectedEmail({ ...emailPayload, rejectionReason })
          .then((res) => console.log(`[AdminKYC] Rejected email result:`, res))
          .catch((err) => console.error(`[AdminKYC] Rejected email error:`, err.message));
      }
    }

    return res.json({
      success: true,
      message: `Legalitas Organizer berhasil ${action === 'verified' ? 'diverifikasi (DISETUJUI)' : 'DITOLAK'}.`,
      data: updated,
    });
  } catch (error) {
    console.error('VerifyOrganizerKyc error:', error);
    return res.status(500).json({ success: false, message: 'Terjadi kesalahan saat memproses verifikasi.' });
  }
};

// GET /api/admin/transactions — List all platform transactions
const getAllTransactions = async (req, res) => {
  const { page = 1, limit = 20, status = '', tipe = '' } = req.query;
  const skip = (parseInt(page) - 1) * parseInt(limit);

  try {
    const where = {
      ...(status && { status }),
      ...(tipe && { tipeTransaksi: tipe }),
    };

    const [transactions, total, totalAmount] = await Promise.all([
      prisma.transaction.findMany({
        where,
        skip,
        take: parseInt(limit),
        orderBy: { createdAt: 'desc' },
        include: {
          user: { select: { nama: true, email: true } },
          event: { select: { namaEvent: true } },
        },
      }),
      prisma.transaction.count({ where }),
      prisma.transaction.aggregate({
        where: { ...where, status: 'success' },
        _sum: { totalBayar: true },
      }),
    ]);

    return res.json({
      success: true,
      data: transactions,
      totalAmount: parseFloat(totalAmount._sum.totalBayar?.toString() || '0'),
      pagination: { total, page: parseInt(page), limit: parseInt(limit), totalPages: Math.ceil(total / parseInt(limit)) },
    });
  } catch (error) {
    console.error('GetAllTransactions error:', error);
    return res.status(500).json({ success: false, message: 'Terjadi kesalahan server.' });
  }
};

module.exports = {
  getAdminDashboard,
  getAllUsers,
  getOrganizerKycList,
  verifyOrganizerKyc,
  getAllTransactions,
};

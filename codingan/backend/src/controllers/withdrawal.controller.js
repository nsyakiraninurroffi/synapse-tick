const prisma = require('../config/prisma');

// POST /api/withdrawals — Request withdrawal (organizer/vendor)
const requestWithdrawal = async (req, res) => {
  const { jumlah, bankName, accountNumber, accountName } = req.body;
  const userId = req.user.id;

  if (!jumlah || !bankName || !accountNumber || !accountName) {
    return res.status(400).json({ success: false, message: 'Semua field wajib diisi.' });
  }

  if (parseFloat(jumlah) < 50000) {
    return res.status(400).json({ success: false, message: 'Minimum pencairan Rp 50.000.' });
  }

  try {
    // Check for pending withdrawal
    const pendingWithdrawal = await prisma.withdrawal.findFirst({
      where: { userId, status: 'pending' },
    });

    if (pendingWithdrawal) {
      return res.status(409).json({
        success: false,
        message: 'Anda masih memiliki pencairan yang sedang diproses. Tunggu sampai selesai.',
      });
    }

    const withdrawal = await prisma.withdrawal.create({
      data: {
        userId,
        jumlah: parseFloat(jumlah),
        bankName: bankName.trim(),
        accountNumber: accountNumber.trim(),
        accountName: accountName.trim(),
      },
    });

    return res.status(201).json({
      success: true,
      message: 'Permintaan pencairan dana berhasil diajukan!',
      data: withdrawal,
    });
  } catch (error) {
    console.error('RequestWithdrawal error:', error);
    return res.status(500).json({ success: false, message: 'Terjadi kesalahan server.' });
  }
};

// GET /api/withdrawals/my — Get my withdrawal history
const getMyWithdrawals = async (req, res) => {
  const userId = req.user.id;
  const { page = 1, limit = 20 } = req.query;
  const skip = (parseInt(page) - 1) * parseInt(limit);

  try {
    const [withdrawals, total] = await Promise.all([
      prisma.withdrawal.findMany({
        where: { userId },
        skip,
        take: parseInt(limit),
        orderBy: { createdAt: 'desc' },
      }),
      prisma.withdrawal.count({ where: { userId } }),
    ]);

    return res.json({
      success: true,
      data: withdrawals,
      pagination: {
        total,
        page: parseInt(page),
        limit: parseInt(limit),
        totalPages: Math.ceil(total / parseInt(limit)),
      },
    });
  } catch (error) {
    console.error('GetMyWithdrawals error:', error);
    return res.status(500).json({ success: false, message: 'Terjadi kesalahan server.' });
  }
};

// GET /api/withdrawals/all — Admin: list all withdrawals
const getAllWithdrawals = async (req, res) => {
  const { page = 1, limit = 20, status = '' } = req.query;
  const skip = (parseInt(page) - 1) * parseInt(limit);

  try {
    const where = status ? { status } : {};

    const [withdrawals, total] = await Promise.all([
      prisma.withdrawal.findMany({
        where,
        skip,
        take: parseInt(limit),
        orderBy: { createdAt: 'desc' },
        include: {
          user: { select: { id: true, nama: true, email: true, role: true } },
        },
      }),
      prisma.withdrawal.count({ where }),
    ]);

    return res.json({
      success: true,
      data: withdrawals,
      pagination: {
        total,
        page: parseInt(page),
        limit: parseInt(limit),
        totalPages: Math.ceil(total / parseInt(limit)),
      },
    });
  } catch (error) {
    console.error('GetAllWithdrawals error:', error);
    return res.status(500).json({ success: false, message: 'Terjadi kesalahan server.' });
  }
};

// PUT /api/withdrawals/:id/approve — Admin: approve or reject withdrawal
const processWithdrawal = async (req, res) => {
  const { id } = req.params;
  const { action, note } = req.body; // action: 'approved' or 'rejected'
  const adminId = req.user.id;

  if (!['approved', 'rejected'].includes(action)) {
    return res.status(400).json({ success: false, message: 'Action harus "approved" atau "rejected".' });
  }

  try {
    const withdrawal = await prisma.withdrawal.findUnique({ where: { id } });

    if (!withdrawal) {
      return res.status(404).json({ success: false, message: 'Withdrawal tidak ditemukan.' });
    }

    if (withdrawal.status !== 'pending') {
      return res.status(409).json({ success: false, message: `Withdrawal sudah diproses: ${withdrawal.status}` });
    }

    const updated = await prisma.withdrawal.update({
      where: { id },
      data: {
        status: action,
        note: note || null,
        approvedBy: adminId,
        approvedAt: new Date(),
      },
      include: {
        user: { select: { nama: true, email: true } },
      },
    });

    return res.json({
      success: true,
      message: `Pencairan berhasil ${action === 'approved' ? 'disetujui' : 'ditolak'}.`,
      data: updated,
    });
  } catch (error) {
    console.error('ProcessWithdrawal error:', error);
    return res.status(500).json({ success: false, message: 'Terjadi kesalahan server.' });
  }
};

module.exports = { requestWithdrawal, getMyWithdrawals, getAllWithdrawals, processWithdrawal };

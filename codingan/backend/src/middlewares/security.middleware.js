const prisma = require('../config/prisma');

/**
 * RBAC Role Check Middleware
 * @param  {...string} allowedRoles
 */
const requireRole = (...allowedRoles) => {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ success: false, message: 'Autentikasi diperlukan.' });
    }

    // Super Admin has global override permission
    if (req.user.role === 'superadmin' || req.user.role === 'admin') {
      return next();
    }

    if (!allowedRoles.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: `Akses ditolak. Fitur ini hanya untuk role: ${allowedRoles.join(', ')}`,
      });
    }

    next();
  };
};

/**
 * Organizer KYC Gate:
 * Organizer must have an approved / verified OrganizerProfile (NIB & NPWP) before creating events.
 */
const requireVerifiedOrganizer = async (req, res, next) => {
  try {
    if (!req.user) {
      return res.status(401).json({ success: false, message: 'Autentikasi diperlukan.' });
    }

    // Super Admin bypass
    if (req.user.role === 'superadmin' || req.user.role === 'admin') {
      return next();
    }

    const profile = await prisma.organizerProfile.findUnique({
      where: { userId: req.user.id },
    });

    if (!profile) {
      return res.status(403).json({
        success: false,
        code: 'KYC_NOT_SUBMITTED',
        message: 'Anda belum melengkapi data legalitas penyelenggara (NIB & NPWP). Silakan ajukan verifikasi profil terlebih dahulu.',
      });
    }

    if (profile.kycStatus === 'pending') {
      return res.status(403).json({
        success: false,
        code: 'KYC_PENDING',
        message: 'Dokumen legalitas perusahaan Anda (NIB & NPWP) sedang dalam proses verifikasi oleh tim Super Admin.',
      });
    }

    if (profile.kycStatus === 'rejected') {
      return res.status(403).json({
        success: false,
        code: 'KYC_REJECTED',
        message: `Pengajuan legalitas Anda ditolak: "${profile.rejectionReason || 'Dokumen tidak valid'}". Silakan perbarui dan ajukan ulang.`,
      });
    }

    if (profile.kycStatus !== 'verified') {
      return res.status(403).json({
        success: false,
        code: 'KYC_REQUIRED',
        message: 'Akun Anda belum terverifikasi untuk membuat event.',
      });
    }

    next();
  } catch (error) {
    console.error('requireVerifiedOrganizer error:', error);
    return res.status(500).json({ success: false, message: 'Terjadi kesalahan saat memeriksa verifikasi organizer.' });
  }
};

/**
 * SaaS Tiering & Quota Gate:
 * Checks active event limits and premium feature entitlements based on Organizer's subscription tier.
 * @param {'CREATE_EVENT' | 'NUMBERED_SEATS'} featureKey
 */
const requireFeatureOrQuota = (featureKey) => {
  return async (req, res, next) => {
    try {
      if (!req.user) {
        return res.status(401).json({ success: false, message: 'Autentikasi diperlukan.' });
      }

      // Super Admin bypass
      if (req.user.role === 'superadmin' || req.user.role === 'admin') {
        return next();
      }

      // Fetch or initialize default free subscription
      let subscription = await prisma.subscription.findUnique({
        where: { userId: req.user.id },
      });

      if (!subscription) {
        subscription = await prisma.subscription.create({
          data: {
            userId: req.user.id,
            tier: 'free',
            activeEventLimit: 2,
            serviceFeePercent: 5.0,
            allowNumberedSeats: false,
            allowCustomBranding: false,
          },
        });
      }

      const tier = subscription.tier || 'free';
      const limit = subscription.activeEventLimit || 2;

      if (featureKey === 'CREATE_EVENT') {
        const activePublishedCount = await prisma.event.count({
          where: {
            organizerId: req.user.id,
            isPublished: true,
            // Event yang sudah berakhir tidak lagi memakai kuota "event aktif"
            OR: [
              { tanggalSelesai: { gte: new Date() } },
              { tanggalSelesai: null, tanggal: { gte: new Date() } },
            ],
          },
        });

        if (activePublishedCount >= limit) {
          return res.status(403).json({
            success: false,
            code: 'QUOTA_EXCEEDED',
            message: `Batas event aktif untuk paket ${tier.toUpperCase()} (${limit} event) telah tercapai. Silakan upgrade ke paket PRO untuk membuat event tanpa batas.`,
            data: {
              currentTier: tier,
              activeLimit: limit,
              currentActive: activePublishedCount,
            },
          });
        }
      }

      if (featureKey === 'NUMBERED_SEATS') {
        const seatingType = req.body.seatingType;
        const hasNumberedSeats = seatingType === 'numbered' ||
          (Array.isArray(req.body.seats) && req.body.seats.some(s => s.isNumbered));

        if (hasNumberedSeats && !subscription.allowNumberedSeats) {
          return res.status(403).json({
            success: false,
            code: 'FEATURE_LOCKED',
            message: 'Fitur pemetaan kursi bernomor (Numbered Seating Layout) hanya tersedia pada paket PRO atau ENTERPRISE.',
            data: {
              currentTier: tier,
              requiredTier: 'pro',
            },
          });
        }
      }

      next();
    } catch (error) {
      console.error('requireFeatureOrQuota error:', error);
      return res.status(500).json({ success: false, message: 'Terjadi kesalahan saat memeriksa limit langganan.' });
    }
  };
};

module.exports = {
  requireRole,
  requireVerifiedOrganizer,
  requireFeatureOrQuota,
};

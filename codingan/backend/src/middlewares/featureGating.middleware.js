const prisma = require('../config/prisma');

/**
 * Pemetaan Definisi Fitur & Tingkatan Tier Minimum yang Diperlukan
 */
const FEATURE_DEFINITIONS = {
  REMOVE_WATERMARK: {
    name: 'Hapus Watermark SynapseTick',
    minTier: 'pro',
    allowedTiers: ['pro', 'enterprise'],
    field: 'allowRemoveWatermark',
    description: 'Menghilangkan watermark branding SynapseTick pada E-Tiket PDF dan halaman publikasi event.',
  },
  CUSTOM_DOMAIN: {
    name: 'Custom Domain',
    minTier: 'enterprise',
    allowedTiers: ['enterprise'],
    field: 'allowCustomDomain',
    description: 'Menggunakan domain sendiri (contoh: tiket.namaorganizer.com) dengan sertifikat SSL gratis.',
  },
  AI_ANALYTICS: {
    name: 'AI Agent Analytics & Deep Insights',
    minTier: 'pro',
    allowedTiers: ['pro', 'enterprise'],
    field: 'allowAiAnalytics',
    description: 'Akses penuh ke AI Copilot Analytics, rekomendasi pricing dinamis, dan forecasting penjualan tiket.',
  },
  NUMBERED_SEATS: {
    name: 'Pemetaan Denah Kursi Bernomor (Numbered Seating)',
    minTier: 'pro',
    allowedTiers: ['pro', 'enterprise'],
    field: 'allowNumberedSeats',
    description: 'Fitur visual seat map builder dengan pemilihan nomor baris dan kursi interaktif.',
  },
  CUSTOM_BRANDING: {
    name: 'White-Label Branding',
    minTier: 'pro',
    allowedTiers: ['pro', 'enterprise'],
    field: 'allowCustomBranding',
    description: 'Kustomisasi warna tema dan aset visual tenant.',
  },
};

/**
 * Helper internal untuk mengambil subscription aktif tenant
 */
const getTenantSubscription = async (userId) => {
  let subscription = await prisma.subscription.findUnique({
    where: { userId },
    include: { plan: true },
  });

  if (!subscription) {
    const freePlan = await prisma.subscriptionPlan.findUnique({ where: { tier: 'free' } });
    subscription = await prisma.subscription.create({
      data: {
        userId,
        tier: 'free',
        planId: freePlan ? freePlan.id : null,
        activeEventLimit: freePlan ? freePlan.eventLimit : 2,
        serviceFeePercent: freePlan ? freePlan.feePercent : 5.0,
        allowNumberedSeats: false,
        allowCustomBranding: false,
        allowCustomDomain: false,
        allowRemoveWatermark: false,
        allowAiAnalytics: false,
      },
      include: { plan: true },
    });
  }

  return subscription;
};

/**
 * Middleware: requireFeature(featureKey)
 * Menolak akses API jika tier subscription tenant tidak memiliki izin untuk fitur tersebut.
 * @param {'REMOVE_WATERMARK' | 'CUSTOM_DOMAIN' | 'AI_ANALYTICS' | 'NUMBERED_SEATS' | 'CUSTOM_BRANDING'} featureKey
 */
const requireFeature = (featureKey) => {
  return async (req, res, next) => {
    try {
      if (!req.user) {
        return res.status(401).json({ success: false, message: 'Autentikasi diperlukan.' });
      }

      // Super Admin bypass
      if (req.user.role === 'superadmin' || req.user.role === 'admin') {
        return next();
      }

      const feature = FEATURE_DEFINITIONS[featureKey];
      if (!feature) {
        console.warn(`[FeatureGating] Unknown feature key: ${featureKey}`);
        return next();
      }

      const subscription = await getTenantSubscription(req.user.id);
      const userTier = subscription.tier || 'free';

      const isAllowed =
        feature.allowedTiers.includes(userTier) ||
        subscription[feature.field] === true ||
        (subscription.plan && subscription.plan[feature.field] === true);

      if (!isAllowed) {
        return res.status(403).json({
          success: false,
          code: 'FEATURE_LOCKED',
          featureKey,
          featureName: feature.name,
          currentTier: userTier,
          requiredTier: feature.minTier,
          message: `Fitur "${feature.name}" terkunci. Fitur ini hanya tersedia untuk paket langganan ${feature.minTier.toUpperCase()} atau lebih tinggi.`,
        });
      }

      req.tenantSubscription = subscription;
      next();
    } catch (error) {
      console.error(`[FeatureGating] Error checking ${featureKey}:`, error);
      return res.status(500).json({ success: false, message: 'Terjadi kesalahan saat memeriksa hak akses fitur.' });
    }
  };
};

/**
 * Middleware: validateEventCreationFeatures
 * Memeriksa payload pembuatan/update event untuk memastikan fitur terkunci tidak digunakan oleh tier yang belum berhak.
 */
const validateEventCreationFeatures = async (req, res, next) => {
  try {
    if (!req.user) {
      return res.status(401).json({ success: false, message: 'Autentikasi diperlukan.' });
    }

    // Super Admin bypass
    if (req.user.role === 'superadmin' || req.user.role === 'admin') {
      return next();
    }

    const subscription = await getTenantSubscription(req.user.id);
    const userTier = subscription.tier || 'free';

    // 1. Validasi Hapus Watermark (hideWatermark)
    if (req.body.hideWatermark === true || req.body.hideWatermark === 'true') {
      const isAllowed =
        FEATURE_DEFINITIONS.REMOVE_WATERMARK.allowedTiers.includes(userTier) ||
        subscription.allowRemoveWatermark === true;

      if (!isAllowed) {
        return res.status(403).json({
          success: false,
          code: 'FEATURE_LOCKED',
          featureKey: 'REMOVE_WATERMARK',
          currentTier: userTier,
          requiredTier: 'pro',
          message: 'Fitur Hapus Watermark SynapseTick hanya tersedia untuk paket PRO atau ENTERPRISE.',
        });
      }
    }

    // 2. Validasi Custom Domain (customDomain)
    if (req.body.customDomain && String(req.body.customDomain).trim() !== '') {
      const isAllowed =
        FEATURE_DEFINITIONS.CUSTOM_DOMAIN.allowedTiers.includes(userTier) ||
        subscription.allowCustomDomain === true;

      if (!isAllowed) {
        return res.status(403).json({
          success: false,
          code: 'FEATURE_LOCKED',
          featureKey: 'CUSTOM_DOMAIN',
          currentTier: userTier,
          requiredTier: 'enterprise',
          message: 'Fitur Custom Domain eksklusif untuk paket ENTERPRISE VIP.',
        });
      }
    }

    // 3. Validasi Numbered Seating Layout
    const isNumbered =
      req.body.seatingType === 'numbered' ||
      (Array.isArray(req.body.seats) && req.body.seats.some((s) => s.isNumbered));

    if (isNumbered) {
      const isAllowed =
        FEATURE_DEFINITIONS.NUMBERED_SEATS.allowedTiers.includes(userTier) ||
        subscription.allowNumberedSeats === true;

      if (!isAllowed) {
        return res.status(403).json({
          success: false,
          code: 'FEATURE_LOCKED',
          featureKey: 'NUMBERED_SEATS',
          currentTier: userTier,
          requiredTier: 'pro',
          message: 'Pemetaan kursi bernomor (Numbered Seating Layout) hanya tersedia pada paket PRO atau ENTERPRISE.',
        });
      }
    }

    req.tenantSubscription = subscription;
    next();
  } catch (error) {
    console.error('[validateEventCreationFeatures] Error:', error);
    return res.status(500).json({ success: false, message: 'Gagal memvalidasi fitur event.' });
  }
};

module.exports = {
  FEATURE_DEFINITIONS,
  getTenantSubscription,
  requireFeature,
  validateEventCreationFeatures,
};

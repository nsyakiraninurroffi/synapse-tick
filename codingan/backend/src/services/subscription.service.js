const prisma = require('../config/prisma');

/**
 * Satu sumber aturan paket langganan organizer:
 * - paket berbayar berlaku 30 hari, tanpa potong otomatis; lewat masanya kembali ke Gratis
 * - perpanjang menambah 30 hari di ujung masa aktif (sisa hari tidak hangus)
 * - naik paket di tengah jalan cukup membayar selisih untuk sisa hari, masa aktif tetap
 * - turun paket baru bisa setelah masa aktif berakhir
 */
const PERIOD_DAYS = 30;
const DAY = 24 * 60 * 60 * 1000;
const RANK = { free: 0, starter: 1, pro: 2, enterprise: 3 };

const planFields = (plan) => ({
  planId: plan.id,
  tier: plan.tier,
  activeEventLimit: plan.eventLimit,
  serviceFeePercent: plan.feePercent,
  allowNumberedSeats: plan.allowNumberedSeats,
  allowCustomBranding: plan.allowCustomBranding,
  allowCustomDomain: plan.allowCustomDomain,
  allowRemoveWatermark: plan.allowRemoveWatermark,
  allowAiAnalytics: plan.allowAiAnalytics,
});

const FREE_DEFAULTS = {
  tier: 'free',
  activeEventLimit: 2,
  serviceFeePercent: 5.0,
  allowNumberedSeats: false,
  allowCustomBranding: false,
  allowCustomDomain: false,
  allowRemoveWatermark: false,
  allowAiAnalytics: false,
};

/** Langganan yang berlaku saat ini; dibuat bila belum ada, diturunkan bila sudah lewat masa. */
const getCurrentSubscription = async (userId) => {
  let subscription = await prisma.subscription.findUnique({ where: { userId }, include: { plan: true } });
  const expired = subscription && subscription.tier !== 'free'
    && subscription.validUntil && subscription.validUntil < new Date();
  if (subscription && !expired) {
    // Data lama bisa belum tertaut, atau tertaut ke paket lain; tingkat (tier) yang menjadi acuan.
    const plan = subscription.plan?.tier === subscription.tier
      ? subscription.plan
      : await prisma.subscriptionPlan.findUnique({ where: { tier: subscription.tier } });
    return { ...subscription, plan };
  }

  const free = await prisma.subscriptionPlan.findUnique({ where: { tier: 'free' } });
  const data = { ...(free ? planFields(free) : FREE_DEFAULTS), validUntil: null, isActive: true };
  return prisma.subscription.upsert({
    where: { userId },
    update: data,
    create: { userId, ...data },
    include: { plan: true },
  });
};

/** Event aktif = sudah terbit dan belum berakhir. Event lama tidak memakan kuota. */
const countActiveEvents = (userId, excludeId) => prisma.event.count({
  where: {
    organizerId: userId,
    isPublished: true,
    ...(excludeId && { id: { not: excludeId } }),
    OR: [
      { tanggalSelesai: { gte: new Date() } },
      { tanggalSelesai: null, tanggal: { gte: new Date() } },
    ],
  },
});

/** Pesan penolakan bila kuota sudah penuh, atau null. */
const quotaError = async (userId, excludeId) => {
  const subscription = await getCurrentSubscription(userId);
  const used = await countActiveEvents(userId, excludeId);
  if (used < subscription.activeEventLimit) return null;
  return `Kuota event aktif sudah penuh (${used}/${subscription.activeEventLimit}). Sembunyikan event lain, tunggu event selesai, atau naikkan paket.`;
};

const remainingDays = (subscription) => (subscription.validUntil
  ? Math.max(0, Math.ceil((subscription.validUntil.getTime() - Date.now()) / DAY))
  : 0);

/** Apa yang terjadi kalau organizer memilih `plan`: jenis tindakan, nominal, dan masa aktif sesudahnya. */
const quote = (subscription, currentPrice, plan) => {
  const price = Number(plan.hargaBulanan);
  const now = Date.now();
  const same = subscription.tier === plan.tier;

  if (plan.tier === 'free') {
    return same
      ? { action: 'current', amount: 0, validUntil: null }
      : { action: 'blocked', amount: 0, validUntil: null, reason: 'Berlaku otomatis saat masa paket berbayar habis.' };
  }
  if (same) {
    const from = Math.max(now, subscription.validUntil ? subscription.validUntil.getTime() : now);
    return { action: 'renew', amount: price, validUntil: new Date(from + PERIOD_DAYS * DAY) };
  }
  if (subscription.tier === 'free') {
    return { action: 'subscribe', amount: price, validUntil: new Date(now + PERIOD_DAYS * DAY) };
  }
  if (RANK[plan.tier] < RANK[subscription.tier]) {
    return { action: 'blocked', amount: price, validUntil: null, reason: 'Turun paket bisa dipilih setelah masa aktif sekarang habis.' };
  }
  const days = remainingDays(subscription);
  if (!days) return { action: 'subscribe', amount: price, validUntil: new Date(now + PERIOD_DAYS * DAY) };
  const amount = Math.max(1000, Math.round(((price - currentPrice) * days) / PERIOD_DAYS / 1000) * 1000);
  return { action: 'upgrade', amount, days, validUntil: subscription.validUntil };
};

/** Aktifkan paket yang sudah dibayar. `validUntil` = masa aktif yang dihitung saat tagihan dibuat. */
const activatePlan = async (userId, plan, validUntil) => {
  const current = await getCurrentSubscription(userId);
  let until = validUntil;
  // Perpanjangan dihitung saat lunas, supaya dua tagihan yang dibayar tidak saling menimpa.
  if (current.tier === plan.tier && current.validUntil) {
    until = new Date(Math.max(Date.now(), current.validUntil.getTime()) + PERIOD_DAYS * DAY);
  }
  return prisma.subscription.update({
    where: { userId },
    data: { ...planFields(plan), validUntil: until, isActive: true },
  });
};

module.exports = {
  PERIOD_DAYS,
  getCurrentSubscription,
  countActiveEvents,
  quotaError,
  remainingDays,
  quote,
  activatePlan,
};

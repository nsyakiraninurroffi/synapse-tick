const prisma = require('../config/prisma');
const { createSnapTransaction } = require('../utils/midtrans');
const { v4: uuidv4 } = require('uuid');

// GET /api/subscription/plans — Get all active subscription plans from DB
const getSubscriptionPlans = async (req, res) => {
  try {
    const plans = await prisma.subscriptionPlan.findMany({
      where: { isActive: true },
      orderBy: { hargaBulanan: 'asc' },
    });

    const parsedPlans = plans.map((p) => ({
      id: p.id,
      tier: p.tier,
      name: p.namaPlan,
      price: parseFloat(p.hargaBulanan.toString()),
      feePercent: parseFloat(p.feePercent.toString()),
      activeEventLimit: p.eventLimit,
      deskripsi: p.deskripsi,
      features: p.fitur ? JSON.parse(p.fitur) : [],
      allowNumberedSeats: p.allowNumberedSeats,
      allowCustomBranding: p.allowCustomBranding,
      allowCustomDomain: p.allowCustomDomain,
      allowRemoveWatermark: p.allowRemoveWatermark,
      allowAiAnalytics: p.allowAiAnalytics,
    }));

    return res.json({
      success: true,
      data: parsedPlans,
    });
  } catch (error) {
    console.error('GetSubscriptionPlans error:', error);
    return res.status(500).json({ success: false, message: 'Gagal mengambil paket langganan.' });
  }
};

// GET /api/subscription/my-tier — Get current active tier & entitlements for Tenant
const getMySubscription = async (req, res) => {
  const userId = req.user.id;

  try {
    let subscription = await prisma.subscription.findUnique({
      where: { userId },
      include: { plan: true },
    });

    if (!subscription) {
      const freePlan = await prisma.subscriptionPlan.findUnique({
        where: { tier: 'free' },
      });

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

    const activePublishedCount = await prisma.event.count({
      where: {
        organizerId: userId,
        isPublished: true,
      },
    });

    const feePercent = subscription.plan
      ? parseFloat(subscription.plan.feePercent.toString())
      : parseFloat(subscription.serviceFeePercent?.toString() || '5.0');

    const planFeatures = subscription.plan?.fitur
      ? JSON.parse(subscription.plan.fitur)
      : [
          'Maksimal 2 Event Aktif',
          'Biaya Transaksi 5.0%',
          'Zona Tiket Standar',
        ];

    return res.json({
      success: true,
      data: {
        id: subscription.id,
        userId: subscription.userId,
        tier: subscription.tier,
        planId: subscription.planId,
        planName: subscription.plan?.namaPlan || `${subscription.tier.toUpperCase()} Plan`,
        serviceFeePercent: feePercent,
        activeEventLimit: subscription.activeEventLimit,
        allowNumberedSeats: subscription.allowNumberedSeats,
        allowCustomBranding: subscription.allowCustomBranding,
        allowCustomDomain: subscription.allowCustomDomain,
        allowRemoveWatermark: subscription.allowRemoveWatermark,
        allowAiAnalytics: subscription.allowAiAnalytics,
        validUntil: subscription.validUntil,
        isActive: subscription.isActive,
        features: planFeatures,
        activePublishedCount,
        remainingQuota: Math.max(0, subscription.activeEventLimit - activePublishedCount),
      },
    });
  } catch (error) {
    console.error('GetMySubscription error:', error);
    return res.status(500).json({ success: false, message: 'Terjadi kesalahan server.' });
  }
};

// POST /api/subscription/upgrade — Create Snap checkout or instant upgrade for tier upgrade
const upgradeSubscription = async (req, res) => {
  const { targetTier } = req.body;
  const user = req.user;

  try {
    const plan = await prisma.subscriptionPlan.findUnique({
      where: { tier: targetTier },
    });

    if (!plan || parseFloat(plan.hargaBulanan.toString()) === 0) {
      return res.status(400).json({ success: false, message: 'Paket langganan upgrade tidak valid.' });
    }

    const price = parseFloat(plan.hargaBulanan.toString());
    const referenceId = `SUB-${uuidv4().substring(0, 8).toUpperCase()}`;
    const periodStart = new Date();
    const periodEnd = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000); // 30 days

    // In development mode: instant upgrade option
    if (process.env.NODE_ENV === 'development' && req.body.isInstant) {
      const updated = await prisma.subscription.upsert({
        where: { userId: user.id },
        update: {
          planId: plan.id,
          tier: plan.tier,
          activeEventLimit: plan.eventLimit,
          serviceFeePercent: plan.feePercent,
          allowNumberedSeats: plan.allowNumberedSeats,
          allowCustomBranding: plan.allowCustomBranding,
          allowCustomDomain: plan.allowCustomDomain,
          allowRemoveWatermark: plan.allowRemoveWatermark,
          allowAiAnalytics: plan.allowAiAnalytics,
          validUntil: periodEnd,
          isActive: true,
        },
        create: {
          userId: user.id,
          planId: plan.id,
          tier: plan.tier,
          activeEventLimit: plan.eventLimit,
          serviceFeePercent: plan.feePercent,
          allowNumberedSeats: plan.allowNumberedSeats,
          allowCustomBranding: plan.allowCustomBranding,
          allowCustomDomain: plan.allowCustomDomain,
          allowRemoveWatermark: plan.allowRemoveWatermark,
          allowAiAnalytics: plan.allowAiAnalytics,
          validUntil: periodEnd,
          isActive: true,
        },
      });

      // Record in BillingHistory
      await prisma.billingHistory.create({
        data: {
          subscriptionId: updated.id,
          userId: user.id,
          tier: plan.tier,
          amount: price,
          status: 'success',
          paymentMethod: 'instant_dev',
          referenceId,
          periodStart,
          periodEnd,
          paidAt: new Date(),
        },
      });

      return res.json({
        success: true,
        message: `Upgrade ke paket ${plan.namaPlan} berhasil diaktifkan! Potongan fee transaksi Anda kini ${plan.feePercent}%.`,
        data: updated,
      });
    }

    // Midtrans Snap Token
    const snapResult = await createSnapTransaction({
      orderId: referenceId,
      grossAmount: price,
      customer: {
        name: user.nama,
        email: user.email,
        phone: user.noHp || '',
      },
      items: [
        {
          id: `plan-${plan.tier}`,
          name: `SaaS SynapseTick: ${plan.namaPlan}`,
          price,
          quantity: 1,
        },
      ],
      eventName: `Upgrade Paket: ${plan.namaPlan}`,
    });

    // Record pending invoice in BillingHistory
    let currentSub = await prisma.subscription.findUnique({ where: { userId: user.id } });
    await prisma.billingHistory.create({
      data: {
        subscriptionId: currentSub ? currentSub.id : null,
        userId: user.id,
        tier: plan.tier,
        amount: price,
        status: 'pending',
        paymentMethod: 'midtrans',
        referenceId,
        snapToken: snapResult.token,
        snapUrl: snapResult.redirect_url,
        periodStart,
        periodEnd,
      },
    });

    return res.json({
      success: true,
      data: {
        referenceId,
        snapToken: snapResult.token,
        snapUrl: snapResult.redirect_url,
        plan: {
          tier: plan.tier,
          name: plan.namaPlan,
          price,
          feePercent: parseFloat(plan.feePercent.toString()),
        },
      },
    });
  } catch (error) {
    console.error('UpgradeSubscription error:', error);
    return res.status(500).json({ success: false, message: 'Gagal membuat pembayaran langganan.' });
  }
};

// GET /api/subscription/billing-history — Get organizer invoices & payment history
const getBillingHistory = async (req, res) => {
  const userId = req.user.id;

  try {
    const history = await prisma.billingHistory.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
      include: {
        subscription: {
          select: {
            id: true,
            tier: true,
          },
        },
      },
    });

    return res.json({
      success: true,
      data: history,
    });
  } catch (error) {
    console.error('GetBillingHistory error:', error);
    return res.status(500).json({ success: false, message: 'Gagal mengambil riwayat pembayaran langganan.' });
  }
};

module.exports = {
  getSubscriptionPlans,
  getMySubscription,
  upgradeSubscription,
  getBillingHistory,
};

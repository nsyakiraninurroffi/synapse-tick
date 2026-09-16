const prisma = require('../config/prisma');

/**
 * Service Billing & Split Payment Engine SynapseTick SaaS
 */

/**
 * Menghitung pemisahan dana (Split Payment) dan pembagian fee berdasarkan Fee Payer
 * @param {Object} params
 * @param {number} params.baseTotal - Total harga kotor tiket (kuantitas * harga)
 * @param {number} params.discountTotal - Potongan voucher diskon
 * @param {number} params.feePercent - Persentase fee platform (contoh: 5.0, 2.5, 1.5)
 * @param {'organizer' | 'buyer'} params.feePayer - Pihak penanggung biaya admin ('organizer' atau 'buyer')
 * @returns {Object} { totalBayar, platformFee, organizerFee, feePercent, feePayer }
 */
const calculateSplitPayment = ({
  baseTotal = 0,
  discountTotal = 0,
  feePercent = 5.0,
  feePayer = 'organizer',
}) => {
  const parsedBase = Math.max(0, parseFloat(baseTotal) || 0);
  const parsedDiscount = Math.max(0, parseFloat(discountTotal) || 0);
  const netTicketAmount = Math.max(0, Math.round(parsedBase - parsedDiscount));
  const rate = Math.max(0, parseFloat(feePercent) || 5.0);

  // Platform Fee = netTicketAmount * (rate / 100)
  const calculatedFee = Math.round((netTicketAmount * rate) / 100);

  let totalBayar = netTicketAmount;
  let platformFee = calculatedFee;
  let organizerFee = 0;

  if (feePayer === 'buyer') {
    // Biaya platform dibebankan ke pembeli (Convenience Fee)
    totalBayar = netTicketAmount + calculatedFee;
    platformFee = calculatedFee;
    organizerFee = netTicketAmount; // Organizer menerima 100% pendapatan bersih tiket
  } else {
    // Biaya platform dipotong dari keuntungan tiket organizer (All-in pricing)
    totalBayar = netTicketAmount;
    platformFee = calculatedFee;
    organizerFee = Math.max(0, netTicketAmount - calculatedFee);
  }

  return {
    netTicketAmount,
    totalBayar,
    platformFee,
    organizerFee,
    feePercent: rate,
    feePayer: feePayer === 'buyer' ? 'buyer' : 'organizer',
  };
};

/**
 * Mengambil informasi tarif fee transaksi aktif dan fitur tier organizer
 * @param {string} organizerId
 */
const getOrganizerTierFee = async (organizerId) => {
  let subscription = await prisma.subscription.findUnique({
    where: { userId: organizerId },
    include: { plan: true },
  });

  if (!subscription) {
    const freePlan = await prisma.subscriptionPlan.findUnique({
      where: { tier: 'free' },
    });

    subscription = await prisma.subscription.create({
      data: {
        userId: organizerId,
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

  const feePercent = subscription.plan
    ? parseFloat(subscription.plan.feePercent.toString())
    : parseFloat(subscription.serviceFeePercent?.toString() || '5.0');

  return {
    tier: subscription.tier,
    feePercent,
    subscription,
    plan: subscription.plan,
  };
};

/**
 * Eksekusi Split Settlement otomatis ke Wallet Organizer
 * Dipanggil saat transaksi berstatus 'success' / 'settlement'
 * @param {string} transactionId
 */
const settleTransactionSplit = async (transactionId) => {
  try {
    const transaction = await prisma.transaction.findUnique({
      where: { id: transactionId },
      include: {
        event: {
          select: {
            id: true,
            namaEvent: true,
            organizerId: true,
          },
        },
      },
    });

    if (!transaction) {
      console.warn(`[SplitSettlement] Transaksi ${transactionId} tidak ditemukan.`);
      return null;
    }

    if (transaction.status !== 'success') {
      console.warn(`[SplitSettlement] Transaksi ${transactionId} berstatus "${transaction.status}", skip settlement.`);
      return null;
    }

    if (transaction.splitSettled) {
      return transaction; // Idempotent: hindari double credit
    }

    if (!transaction.event?.organizerId) {
      // Jika transaksi bukan penjualan tiket event (misal topup pengunjung)
      await prisma.transaction.update({
        where: { id: transaction.id },
        data: { splitSettled: true },
      });
      return transaction;
    }

    const organizerId = transaction.event.organizerId;
    const organizerNet = parseFloat(transaction.organizerFee.toString());

    if (organizerNet > 0) {
      // Kreditkan saldo ke wallet organizer
      await prisma.wallet.upsert({
        where: { userId: organizerId },
        update: { saldo: { increment: organizerNet } },
        create: { userId: organizerId, saldo: organizerNet },
      });
      console.log(`[SplitSettlement] Berhasil kreditkan Rp ${organizerNet.toLocaleString('id-ID')} ke Wallet Organizer (${organizerId}) untuk Transaksi ${transaction.referenceId}`);
    }

    const updated = await prisma.transaction.update({
      where: { id: transaction.id },
      data: { splitSettled: true },
    });

    return updated;
  } catch (error) {
    console.error(`[SplitSettlement] Error settling transaction ${transactionId}:`, error);
    throw error;
  }
};

module.exports = {
  calculateSplitPayment,
  getOrganizerTierFee,
  settleTransactionSplit,
};

const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

const PLANS = [
  {
    tier: 'free',
    namaPlan: 'Starter (Free)',
    hargaBulanan: 0,
    feePercent: 5.0, // 5% potongan per tiket
    eventLimit: 2,
    deskripsi: 'Paket dasar untuk kreator dan komunitas lokal yang baru memulai mengadakan event.',
    fitur: JSON.stringify([
      'Maksimal 2 Event Aktif Bersamaan',
      'Potongan Biaya Transaksi 5.0%',
      'Kategori Tiket Zona Standar',
      'Pemindai Tiket Web & Mobile',
      'Watermark SynapseTick pada E-Tiket',
    ]),
    allowNumberedSeats: false,
    allowCustomBranding: false,
    allowCustomDomain: false,
    allowRemoveWatermark: false,
    allowAiAnalytics: false,
  },
  {
    tier: 'starter',
    namaPlan: 'Starter Pro',
    hargaBulanan: 299000,
    feePercent: 3.5, // 3.5% potongan per tiket
    eventLimit: 5,
    deskripsi: 'Paket bertumbuh untuk event organizer independen dengan kebutuhan event multi-sesi.',
    fitur: JSON.stringify([
      'Maksimal 5 Event Aktif Bersamaan',
      'Potongan Biaya Transaksi Hemat 3.5%',
      'Zona Tiket Kustom Warna & Benefit',
      'Laporan Penjualan & Ekspor CSV/Excel',
      'Dukungan Promo Code Dinamis',
    ]),
    allowNumberedSeats: false,
    allowCustomBranding: false,
    allowCustomDomain: false,
    allowRemoveWatermark: false,
    allowAiAnalytics: false,
  },
  {
    tier: 'pro',
    namaPlan: 'Business Pro',
    hargaBulanan: 799000,
    feePercent: 2.5, // 2.5% potongan per tiket (Hemat 50%!)
    eventLimit: 99999, // Unlimited
    deskripsi: 'Pilihan terfavorit promotor & event organizer profesional dengan akses penuh AI dan denah kursi.',
    fitur: JSON.stringify([
      'Unlimited Event Aktif Bersamaan',
      'Potongan Biaya Transaksi Rendah 2.5%',
      'Pemetaan Kursi Bernomor (Numbered Seating Layout)',
      'Hapus Watermark Platform pada E-Tiket & Landing Page',
      'Akses Penuh AI Agent Analytics & Sales Forecasting',
      'Manajemen Vendor & F&B Booth Unlimited',
      'Sinkronisasi Gate Offline-First & Prioritas',
    ]),
    allowNumberedSeats: true,
    allowCustomBranding: true,
    allowCustomDomain: false,
    allowRemoveWatermark: true,
    allowAiAnalytics: true,
  },
  {
    tier: 'enterprise',
    namaPlan: 'Enterprise VIP',
    hargaBulanan: 1999000,
    feePercent: 1.5, // 1.5% potongan per tiket (Termurah untuk festival/konser skala besar)
    eventLimit: 99999, // Unlimited
    deskripsi: 'Solusi enterprise terlengkap dengan custom domain, white-label branding, dan potongan fee terendah.',
    fitur: JSON.stringify([
      'Semua Fitur Business Pro',
      'Potongan Biaya Transaksi Terendah 1.5%',
      'Custom Domain Khusus (tiket.brandanda.com)',
      'White-Label Branding Penuh',
      'Dedicated Account Manager 24/7',
      'SLA Uptime 99.99% & Jalur Akses High-Concurrency',
    ]),
    allowNumberedSeats: true,
    allowCustomBranding: true,
    allowCustomDomain: true,
    allowRemoveWatermark: true,
    allowAiAnalytics: true,
  },
];

async function main() {
  console.log('🌱 Menjalankan Seeder Subscription Plans...');

  for (const plan of PLANS) {
    const upserted = await prisma.subscriptionPlan.upsert({
      where: { tier: plan.tier },
      update: {
        namaPlan: plan.namaPlan,
        hargaBulanan: plan.hargaBulanan,
        feePercent: plan.feePercent,
        eventLimit: plan.eventLimit,
        deskripsi: plan.deskripsi,
        fitur: plan.fitur,
        allowNumberedSeats: plan.allowNumberedSeats,
        allowCustomBranding: plan.allowCustomBranding,
        allowCustomDomain: plan.allowCustomDomain,
        allowRemoveWatermark: plan.allowRemoveWatermark,
        allowAiAnalytics: plan.allowAiAnalytics,
        isActive: true,
      },
      create: plan,
    });
    console.log(`✅ Tier [${upserted.tier}] ${upserted.namaPlan} siap. Fee: ${upserted.feePercent}%`);
  }

  // Sync existing subscriptions with newly created plans if planId is missing
  const subscriptions = await prisma.subscription.findMany({ where: { planId: null } });
  for (const sub of subscriptions) {
    const matchingPlan = await prisma.subscriptionPlan.findUnique({ where: { tier: sub.tier } });
    if (matchingPlan) {
      await prisma.subscription.update({
        where: { id: sub.id },
        data: {
          planId: matchingPlan.id,
          serviceFeePercent: matchingPlan.feePercent,
          activeEventLimit: matchingPlan.eventLimit,
          allowNumberedSeats: matchingPlan.allowNumberedSeats,
          allowCustomBranding: matchingPlan.allowCustomBranding,
          allowCustomDomain: matchingPlan.allowCustomDomain,
          allowRemoveWatermark: matchingPlan.allowRemoveWatermark,
          allowAiAnalytics: matchingPlan.allowAiAnalytics,
        },
      });
      console.log(`🔄 Linked existing subscription for user ${sub.userId} to plan ${matchingPlan.namaPlan}`);
    }
  }

  console.log('🎉 Seeding Subscription Plans selesai dengan sukses.');
}

main()
  .catch((e) => {
    console.error('❌ Gagal seeding subscription plans:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

/**
 * 🌱 Seed Script — Demo Accounts (v2)
 *
 * Creates 5 demo users with @synapsetick.com accounts + verified KYC for organizer.
 *
 * Usage: node prisma/seed-demo.js
 *
 * Login credentials (all passwords: password123):
 *   - admin@synapsetick.com       (Super Admin)
 *   - organizer@synapsetick.com   (Organizer — KYC Verified)
 *   - pengunjung@synapsetick.com  (Pengunjung — NIK verified)
 *   - staff@synapsetick.com       (Staff Gate)
 *   - vendor@synapsetick.com      (Vendor)
 */

const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');

const prisma = new PrismaClient();

const DEMO_PASSWORD = 'password123';

async function main() {
  console.log('🌱 Starting SynapseTick demo seed (v2)...\n');

  const hashedPassword = await bcrypt.hash(DEMO_PASSWORD, 12);

  // ── 1. Super Admin ────────────────────────────────────────────────
  const admin = await prisma.user.upsert({
    where: { email: 'admin@synapsetick.com' },
    update: { nama: 'Super Admin', password: hashedPassword, role: 'superadmin', noHp: '081200000001' },
    create: {
      nama: 'Super Admin',
      email: 'admin@synapsetick.com',
      password: hashedPassword,
      role: 'superadmin',
      noHp: '081200000001',
      isKycVerified: true,
      kycVerifiedAt: new Date(),
    },
  });
  console.log(`  ✅ superadmin   → ${admin.email}`);

  // ── 2. Organizer (KYC Verified) ───────────────────────────────────
  const organizer = await prisma.user.upsert({
    where: { email: 'organizer@synapsetick.com' },
    update: { nama: 'Nesya Kirani (Organizer)', password: hashedPassword, role: 'organizer', noHp: '081200000002' },
    create: {
      nama: 'Nesya Kirani (Organizer)',
      email: 'organizer@synapsetick.com',
      password: hashedPassword,
      role: 'organizer',
      noHp: '081200000002',
      isKycVerified: true,
      kycVerifiedAt: new Date(),
    },
  });
  console.log(`  ✅ organizer    → ${organizer.email}`);

  // Organizer Profile — verified KYC (so organizer can create events immediately)
  await prisma.organizerProfile.upsert({
    where: { userId: organizer.id },
    update: {
      namaPerusahaan: 'PT SynapseTick Event Indonesia',
      nib: '1234567890123',
      npwpPerusahaan: '123456789012345',
      kycStatus: 'verified',
      alamatKantor: 'Jl. Sudirman No. 1, Jakarta Pusat',
      penanggungJawab: 'Nesya Kirani Nurroffi',
      noTelpKantor: '02112345678',
      rejectionReason: null,
    },
    create: {
      userId: organizer.id,
      namaPerusahaan: 'PT SynapseTick Event Indonesia',
      nib: '1234567890123',
      npwpPerusahaan: '123456789012345',
      kycStatus: 'verified',
      alamatKantor: 'Jl. Sudirman No. 1, Jakarta Pusat',
      penanggungJawab: 'Nesya Kirani Nurroffi',
      noTelpKantor: '02112345678',
    },
  });
  console.log(`     🏢 OrganizerProfile: verified (NIB + NPWP)`);

  // Subscription — Free tier for organizer
  await prisma.subscription.upsert({
    where: { userId: organizer.id },
    update: {
      tier: 'free',
      activeEventLimit: 2,
      serviceFeePercent: 5.0,
      allowNumberedSeats: false,
      allowCustomBranding: false,
    },
    create: {
      userId: organizer.id,
      tier: 'free',
      activeEventLimit: 2,
      serviceFeePercent: 5.0,
      allowNumberedSeats: false,
      allowCustomBranding: false,
    },
  });
  console.log(`     📦 Subscription: Free tier (2 event limit)`);

  // ── 3. Pengunjung (NIK KTP verified) ─────────────────────────────
  const pengunjung = await prisma.user.upsert({
    where: { email: 'pengunjung@synapsetick.com' },
    update: {
      nama: 'Demo Pengunjung',
      password: hashedPassword,
      role: 'pengunjung',
      noHp: '081200000003',
      nikKtp: '3273010101900001', // Valid demo NIK: Kode prov 32 (Jabar), tgl 01, bln 01, tahun 90
      isKycVerified: true,
      kycVerifiedAt: new Date(),
    },
    create: {
      nama: 'Demo Pengunjung',
      email: 'pengunjung@synapsetick.com',
      password: hashedPassword,
      role: 'pengunjung',
      noHp: '081200000003',
      nikKtp: '3273010101900001',
      isKycVerified: true,
      kycVerifiedAt: new Date(),
    },
  });
  console.log(`  ✅ pengunjung   → ${pengunjung.email}`);

  // Wallet for pengunjung
  await prisma.wallet.upsert({
    where: { userId: pengunjung.id },
    update: { saldo: 500000 },
    create: { userId: pengunjung.id, saldo: 500000 },
  });
  console.log(`     💰 Wallet: Rp 500.000`);

  // ── 4. Staff Gate ─────────────────────────────────────────────────
  const staff = await prisma.user.upsert({
    where: { email: 'staff@synapsetick.com' },
    update: { nama: 'Demo Staff Gate', password: hashedPassword, role: 'staff', noHp: '081200000004' },
    create: {
      nama: 'Demo Staff Gate',
      email: 'staff@synapsetick.com',
      password: hashedPassword,
      role: 'staff',
      noHp: '081200000004',
    },
  });
  console.log(`  ✅ staff        → ${staff.email}`);

  // ── 5. Vendor ─────────────────────────────────────────────────────
  const vendor = await prisma.user.upsert({
    where: { email: 'vendor@synapsetick.com' },
    update: { nama: 'Demo Vendor Booth', password: hashedPassword, role: 'vendor', noHp: '081200000005' },
    create: {
      nama: 'Demo Vendor Booth',
      email: 'vendor@synapsetick.com',
      password: hashedPassword,
      role: 'vendor',
      noHp: '081200000005',
    },
  });
  console.log(`  ✅ vendor       → ${vendor.email}`);

  // Wallet for vendor
  await prisma.wallet.upsert({
    where: { userId: vendor.id },
    update: { saldo: 2500000 },
    create: { userId: vendor.id, saldo: 2500000 },
  });
  console.log(`     💰 Wallet: Rp 2.500.000`);

  // ── Demo Event ────────────────────────────────────────────────────
  const existingEvent = await prisma.event.findFirst({
    where: { organizerId: organizer.id, namaEvent: 'SynapseFest 2026 — Grand Music Showcase' },
  });

  if (!existingEvent) {
    const event = await prisma.event.create({
      data: {
        organizerId: organizer.id,
        namaEvent: 'SynapseFest 2026 — Grand Music Showcase',
        lokasi: 'Gelora Bung Karno, Jakarta Pusat',
        tanggal: new Date(Date.now() + 21 * 24 * 3600 * 1000), // 3 minggu dari hari ini, selalu mendatang
        kapasitas: 10000,
        deskripsi:
          'Rayakan pergantian tahun bersama 20+ artis top Indonesia dalam satu malam spektakuler. Lengkap dengan food court premium, merchandise eksklusif, dan pesta kembang api midnight. Konser terbesar SynapseTick!',
        isPublished: true,
        kategoriEvent: 'konser',
        seatingType: 'zone',
        jamBuka: '17:00',
        jamTutup: '00:30',
        maxTicketPerUser: 4,
        syaratKetentuan:
          'Minimal usia 17 tahun (bawa KTP). Dilarang membawa makanan & minuman dari luar. Tiket tidak dapat dikembalikan. Harap tiba minimal 1 jam sebelum acara dimulai.',
        minAge: 17,
        seats: {
          create: [
            {
              kategori: 'VVIP Platinum',
              harga: 2500000,
              kuota: 100,
              deskripsi: 'Area eksklusif depan panggung + backstage pass',
              benefits: '["Backstage Meet & Greet","Free Premium Merchandise","Priority VIP Entrance","Dedicated Lounge","Complimentary Catering"]',
              warna: '#7C3AED',
              sortOrder: 1,
            },
            {
              kategori: 'VIP Gold',
              harga: 1200000,
              kuota: 500,
              deskripsi: 'Area premium depan dengan view terbaik',
              benefits: '["Priority Entrance","Free Merchandise","Dedicated Bar Access"]',
              warna: '#F59E0B',
              sortOrder: 2,
            },
            {
              kategori: 'Festival',
              harga: 450000,
              kuota: 4000,
              deskripsi: 'Area standing, dekat panggung',
              benefits: '["Free Welcome Drink","Early Bird Gift"]',
              warna: '#10B981',
              sortOrder: 3,
            },
            {
              kategori: 'Tribune',
              harga: 175000,
              kuota: 5400,
              deskripsi: 'Tempat duduk tribune nyaman dengan view keseluruhan',
              benefits: '["Complimentary Seat"]',
              warna: '#4FACFE',
              sortOrder: 4,
            },
          ],
        },
      },
    });

    console.log(`\n  🎪 Demo event created: "${event.namaEvent}"`);
    console.log(`     📍 ${event.lokasi}`);
    console.log(`     🎫 4 zona: VVIP Platinum / VIP Gold / Festival / Tribune`);

    // Register vendor booth to this event
    const existingVendor = await prisma.vendor.findFirst({
      where: { ownerId: vendor.id, eventId: event.id },
    });
    if (!existingVendor) {
      await prisma.vendor.create({
        data: {
          eventId: event.id,
          ownerId: vendor.id,
          namaBooth: 'Warung Nusantara Premium',
        },
      });
      console.log(`     🏪 Vendor booth registered: "Warung Nusantara Premium"`);
    }

    // Demo promo code
    const seat = await prisma.seat.findFirst({ where: { eventId: event.id, kategori: 'Festival' } });
    if (seat) {
      await prisma.promoCode.upsert({
        where: { kode: 'SYNAPSE10' },
        update: {},
        create: {
          eventId: event.id,
          kode: 'SYNAPSE10',
          diskon: 10,
          isPercentage: true,
          kuota: 100,
          berlakuSampai: new Date(Date.now() + 20 * 24 * 3600 * 1000),
          isActive: true,
        },
      });
      console.log(`     🎟️  Promo code: SYNAPSE10 (diskon 10% Festival)`);
    }
  } else {
    console.log(`\n  🎪 Demo event already exists — skipping.`);
  }

  // ── Summary ───────────────────────────────────────────────────────
  console.log('\n' + '═'.repeat(58));
  console.log('  🎉 DEMO SEED v2 COMPLETE!');
  console.log('═'.repeat(58));
  console.log('\n  Akun Demo (password: password123):');
  console.log('  ┌──────────────────────────────────┬─────────────┐');
  console.log('  │ Email                            │ Role        │');
  console.log('  ├──────────────────────────────────┼─────────────┤');
  console.log('  │ admin@synapsetick.com            │ Super Admin │');
  console.log('  │ organizer@synapsetick.com        │ Organizer   │');
  console.log('  │ pengunjung@synapsetick.com       │ Pengunjung  │');
  console.log('  │ staff@synapsetick.com            │ Staff Gate  │');
  console.log('  │ vendor@synapsetick.com           │ Vendor      │');
  console.log('  └──────────────────────────────────┴─────────────┘');
  console.log('');
}

main()
  .catch((e) => {
    console.error('❌ Seed error:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

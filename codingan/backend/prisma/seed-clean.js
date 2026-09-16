/**
 * SynapseTick — Clean Database Seed
 * 
 * Resets ALL data and creates exactly 5 verified demo accounts
 * plus 1 realistic demo event with 3 ticket zones.
 * 
 * Usage: node prisma/seed-clean.js
 */

const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');
const crypto = require('crypto');

const prisma = new PrismaClient();

async function main() {
  console.log('🧹 Cleaning entire database...');

  // Delete in correct order (respect foreign keys)
  await prisma.boothTransaction.deleteMany();
  await prisma.ticket.deleteMany();
  await prisma.transaction.deleteMany();
  await prisma.promoCode.deleteMany();
  await prisma.vendor.deleteMany();
  await prisma.seat.deleteMany();
  await prisma.event.deleteMany();
  await prisma.wallet.deleteMany();
  await prisma.withdrawal.deleteMany();
  await prisma.subscription.deleteMany();
  await prisma.organizerProfile.deleteMany();
  await prisma.user.deleteMany();

  console.log('✅ All tables cleared.');

  const hashedPassword = await bcrypt.hash('password123', 12);

  // ─── 1. SUPER ADMIN ───
  const admin = await prisma.user.create({
    data: {
      nama: 'Super Admin HQ',
      email: 'admin@synapsetick.com',
      password: hashedPassword,
      role: 'superadmin',
      isKycVerified: true,
      kycVerifiedAt: new Date(),
    },
  });
  console.log('👑 Created: Super Admin HQ');

  // ─── 2. ORGANIZER (Verified KYC + Pro Subscription) ───
  const organizer = await prisma.user.create({
    data: {
      nama: 'Nesya Kirani',
      email: 'organizer@synapsetick.com',
      password: hashedPassword,
      role: 'organizer',
      noHp: '081234567890',
      isKycVerified: true,
      kycVerifiedAt: new Date(),
    },
  });

  await prisma.organizerProfile.create({
    data: {
      userId: organizer.id,
      namaPerusahaan: 'PT SynapseTick Entertainment',
      nib: '1234567890123',
      npwpPerusahaan: '12.345.678.9-012.000',
      alamatKantor: 'Gedung Creativity Hub, Jl. Sudirman Kav 52-53, Jakarta Selatan',
      penanggungJawab: 'Nesya Kirani Nurroffi',
      noTelpKantor: '02112345678',
      kycStatus: 'verified',
      verifiedAt: new Date(),
      verifiedBy: admin.id,
    },
  });

  await prisma.subscription.create({
    data: {
      userId: organizer.id,
      tier: 'pro',
      activeEventLimit: 20,
      serviceFeePercent: 2.5,
      allowNumberedSeats: true,
      allowCustomBranding: true,
      isActive: true,
    },
  });
  console.log('🏢 Created: Organizer (Nesya Kirani) — KYC Verified, Pro Tier');

  // ─── 3. PENGUNJUNG (NIK Verified + Wallet Rp 500.000) ───
  const pengunjung = await prisma.user.create({
    data: {
      nama: 'Andi Pratama',
      email: 'pengunjung@synapsetick.com',
      password: hashedPassword,
      role: 'pengunjung',
      noHp: '085678901234',
      nikKtp: '3201234567890001',
      isKycVerified: true,
      kycVerifiedAt: new Date(),
    },
  });

  await prisma.wallet.create({
    data: {
      userId: pengunjung.id,
      saldo: 500000,
      nfcUid: 'NFC-ANDI-' + crypto.randomBytes(4).toString('hex').toUpperCase(),
    },
  });
  console.log('🎟️  Created: Pengunjung (Andi Pratama) — NIK Verified, Wallet Rp 500.000');

  // ─── 4. STAFF GATE ───
  const staff = await prisma.user.create({
    data: {
      nama: 'Rizki Gate Staff',
      email: 'staff@synapsetick.com',
      password: hashedPassword,
      role: 'staff',
      isKycVerified: true,
      kycVerifiedAt: new Date(),
    },
  });
  console.log('🛡️  Created: Staff Gate (Rizki)');

  // ─── 5. VENDOR (Wallet Rp 2.500.000) ───
  const vendorUser = await prisma.user.create({
    data: {
      nama: 'Warung Kopi Nusantara',
      email: 'vendor@synapsetick.com',
      password: hashedPassword,
      role: 'vendor',
      isKycVerified: true,
      kycVerifiedAt: new Date(),
    },
  });

  await prisma.wallet.create({
    data: {
      userId: vendorUser.id,
      saldo: 2500000,
      nfcUid: 'NFC-VENDOR-' + crypto.randomBytes(4).toString('hex').toUpperCase(),
    },
  });
  console.log('☕ Created: Vendor (Warung Kopi Nusantara) — Wallet Rp 2.500.000');

  // ─── DEMO EVENT: Jakarta Music Festival 2026 ───
  const event = await prisma.event.create({
    data: {
      organizerId: organizer.id,
      namaEvent: 'Jakarta Music Festival 2026',
      lokasi: 'Gelora Bung Karno Sports Complex, Senayan, Jakarta',
      lokasiDetail: 'Area Parkir Timur & Plaza Utara GBK — 3 panggung utama, zona food court, dan area merchandise.',
      tanggal: new Date('2026-12-15T16:00:00.000Z'),
      tanggalSelesai: new Date('2026-12-15T23:30:00.000Z'),
      kapasitas: 15000,
      deskripsi: 'Festival musik terbesar akhir tahun 2026 menghadirkan deretan musisi top Indonesia dan Asia Tenggara. Nikmati 3 panggung megah, pengalaman cashless sepenuhnya, gate check-in kilat via QR, serta area F&B premium dengan 50+ booth kuliner pilihan. Dresscode: Festival Chic. Usia minimal 15 tahun.',
      isPublished: true,
      kategoriEvent: 'konser',
      seatingType: 'zone',
      jamBuka: '16:00',
      jamTutup: '23:30',
      syaratKetentuan: 'Tiket yang sudah dibeli tidak dapat dikembalikan. Dilarang membawa minuman beralkohol dari luar area. Pengunjung wajib menunjukkan e-ticket QR yang valid saat check-in di gate. Usia minimal 15 tahun wajib dipatuhi.',
      minAge: 15,
      maxTicketPerUser: 4,
    },
  });

  // 3 Ticket Zones
  await prisma.seat.createMany({
    data: [
      {
        eventId: event.id,
        kategori: 'VVIP Platinum Lounge',
        harga: 2500000,
        kuota: 200,
        deskripsi: 'Akses lounge eksklusif dengan sofa premium, welcome drink, dan meet & greet artis.',
        benefits: JSON.stringify(['Sofa lounge premium', 'Welcome drink & snack box', 'Meet & Greet artis utama', 'Dedicated restroom', 'Priority entrance Gate A']),
        warna: '#8B5CF6',
        sortOrder: 1,
      },
      {
        eventId: event.id,
        kategori: 'VIP Standing',
        harga: 850000,
        kuota: 3000,
        deskripsi: 'Area berdiri premium di depan panggung utama dengan viewing angle terbaik.',
        benefits: JSON.stringify(['Front-stage standing area', 'Exclusive merchandise discount 20%', 'Fast-track entrance Gate B']),
        warna: '#F59E0B',
        sortOrder: 2,
      },
      {
        eventId: event.id,
        kategori: 'Festival General Admission',
        harga: 350000,
        kuota: 11800,
        deskripsi: 'Akses ke seluruh area festival termasuk 3 panggung, zona F&B, dan area merchandise.',
        benefits: JSON.stringify(['Akses 3 panggung', 'Zona food court 50+ booth', 'Cashless wristband NFC']),
        warna: '#10B981',
        sortOrder: 3,
      },
    ],
  });

  // Register vendor booth for the event
  await prisma.vendor.create({
    data: {
      eventId: event.id,
      ownerId: vendorUser.id,
      namaBooth: 'Warung Kopi Nusantara — Booth A12',
    },
  });

  console.log('🎵 Created: Jakarta Music Festival 2026 (3 zones, 1 vendor booth)');
  console.log('\n══════════════════════════════════════════');
  console.log('  ✅ DATABASE SEED COMPLETE');
  console.log('  📊 5 Users | 1 Event | 3 Zones | 1 Vendor');
  console.log('  🔑 All passwords: password123');
  console.log('══════════════════════════════════════════\n');
}

main()
  .catch((e) => {
    console.error('❌ Seed error:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

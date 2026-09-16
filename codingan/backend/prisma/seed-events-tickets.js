const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');
const path = require('path');

const prisma = new PrismaClient();

let generateDynamicQRToken;
try {
  const cryptoUtils = require('../src/utils/crypto.utils');
  generateDynamicQRToken = cryptoUtils.generateDynamicQRToken;
} catch {
  generateDynamicQRToken = (ticketId, userId, eventId) => `SYNAPSE-QR-${ticketId}-${userId}-${eventId}-${Date.now()}`;
}

async function main() {
  console.log('🌱 Starting comprehensive Events & Tickets Seeding...\n');

  const hashedPassword = await bcrypt.hash('password123', 12);

  // 1. Get or Create Organizer
  let organizer = await prisma.user.findFirst({
    where: { role: 'organizer' },
  });

  if (!organizer) {
    organizer = await prisma.user.upsert({
      where: { email: 'organizer@synapsetick.com' },
      update: {},
      create: {
        nama: 'Java Festival Production & Synapse Event',
        email: 'organizer@synapsetick.com',
        password: hashedPassword,
        role: 'organizer',
        noHp: '081234567890',
        isKycVerified: true,
      },
    });
  }

  // 2. Get or Create Pengunjung
  let pengunjung = await prisma.user.findFirst({
    where: { email: 'pengunjung@synapsetick.com' },
  });

  if (!pengunjung) {
    pengunjung = await prisma.user.upsert({
      where: { email: 'pengunjung@synapsetick.com' },
      update: {},
      create: {
        nama: 'Budi Santoso',
        email: 'pengunjung@synapsetick.com',
        password: hashedPassword,
        role: 'pengunjung',
        noHp: '089876543210',
        nikKtp: '3201150501990001',
        isKycVerified: true,
      },
    });
  }

  // Also check if user registered with nesyakiraninurroff@gmail.com
  const nesyaUser = await prisma.user.findUnique({
    where: { email: 'nesyakiraninurroff@gmail.com' },
  });

  // 3. Define 8 Realistic Indonesian Events
  const eventsData = [
    {
      id: 'event-demo-001',
      namaEvent: 'Java Jazz Festival 2026',
      lokasi: 'JIExpo Kemayoran, Jakarta Pusat',
      lokasiDetail: 'Hall A, B, C, D & Outdoor Arena, JIExpo Kemayoran',
      tanggal: new Date('2026-05-15T18:00:00Z'),
      tanggalSelesai: new Date('2026-05-17T23:30:00Z'),
      jamBuka: '15:00',
      jamTutup: '23:30',
      kapasitas: 15000,
      kategoriEvent: 'konser',
      seatingType: 'zone',
      logoUrl: 'https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?w=800&q=80',
      bannerUrl: 'https://images.unsplash.com/photo-1470225620780-dba8ba36b745?w=1200&q=80',
      deskripsi: 'Festival musik jazz tahunan paling bergengsi di Indonesia. Menghadirkan jajaran musisi jazz legendaris internasional serta talenta lokal terbaik di lebih dari 10 panggung bertaraf internasional.',
      syaratKetentuan: 'Wajib membawa E-KTP / Kartu Pelajar asli. Dilarang membawa kamera profesional dengan lensa lepas-pasang (DSLR/Mirrorless). Pembayaran booth F&B 100% Cashless via SynapseTick E-Wallet.',
      minAge: 12,
      maxTicketPerUser: 4,
      seats: [
        {
          kategori: 'VVIP Front Row & Lounge',
          harga: 3500000,
          kuota: 150,
          deskripsi: 'Akses baris paling depan panggung utama & akses eksklusif VIP Hospitality Lounge',
          benefits: JSON.stringify(['Akses VIP Lounge & Buffet Dinner', 'Meet & Greet dengan Guest Star', 'Exclusive Merchandise Bag', 'Dedicated VVIP Fast-Track Gate', 'Reserved Parking']),
          warna: '#8B5CF6',
          sortOrder: 1,
        },
        {
          kategori: 'VIP Center Seated',
          harga: 1850000,
          kuota: 600,
          deskripsi: 'Area tribun tengah beratap dengan sudut pandang panggung sempurna',
          benefits: JSON.stringify(['Kursi Bernomor Teratur', 'Goodie Bag Official Merchandise', 'Express Entry Gate']),
          warna: '#3B82F6',
          sortOrder: 2,
        },
        {
          kategori: 'Festival Daily Pass (Standing)',
          harga: 750000,
          kuota: 8000,
          deskripsi: 'Akses bebas ke seluruh 10 stage panggung musik festival',
          benefits: JSON.stringify(['Akses All Stages (Standing)', 'E-Wallet Cashless Wristband Included']),
          warna: '#10B981',
          sortOrder: 3,
        },
      ],
    },
    {
      id: 'event-demo-002',
      namaEvent: 'Sheila on 7: Tunggu Aku di Jakarta 2026',
      lokasi: 'Stadion Madya Gelora Bung Karno, Jakarta',
      lokasiDetail: 'Komplek Gelora Bung Karno, Jl. Pintu Satu Senayan',
      tanggal: new Date('2026-06-20T19:00:00Z'),
      tanggalSelesai: new Date('2026-06-20T23:00:00Z'),
      jamBuka: '16:00',
      jamTutup: '23:00',
      kapasitas: 25000,
      kategoriEvent: 'konser',
      seatingType: 'zone',
      logoUrl: 'https://images.unsplash.com/photo-1516450360452-9312f5e86fc7?w=800&q=80',
      bannerUrl: 'https://images.unsplash.com/photo-1459749411175-04bf5292ceea?w=1200&q=80',
      deskripsi: 'Konser tunggal spektakuler Sheila on 7 merayakan 3 dekade berkarya. Nyanyikan bersama lagu-lagu legendaris yang mengisi masa remaja dan perjalanan hidup kita dalam tata suara & panggung megah.',
      syaratKetentuan: 'Satu akun maksimal membeli 4 tiket. Tiket terhubung dengan NIK KTP. Scan QR Code dinamis diperbarui tiap 30 detik untuk mencegah percaloan.',
      minAge: 12,
      maxTicketPerUser: 4,
      seats: [
        {
          kategori: 'VIP Seated Bernomor',
          harga: 1600000,
          kuota: 1200,
          deskripsi: 'Kursi berundak dengan pemandangan panggung lurus dan nyaman',
          benefits: JSON.stringify(['Nomor Kursi Tetap', 'Kaos Eksklusif Tur Sheila on 7', 'Lanyard & ID Tag Kolektor']),
          warna: '#F59E0B',
          sortOrder: 1,
        },
        {
          kategori: 'Festival Standing A (Depan)',
          harga: 850000,
          kuota: 7000,
          deskripsi: 'Area standing persis di depan panggung utama dengan energi maksimal',
          benefits: JSON.stringify(['Dekat dengan Panggung Utama', 'Wristband Hologram']),
          warna: '#EF4444',
          sortOrder: 2,
        },
        {
          kategori: 'Festival Standing B',
          harga: 550000,
          kuota: 9000,
          deskripsi: 'Area standing tengah lapangan bola berumput tertutup flooring proteksi',
          benefits: JSON.stringify(['Visibilitas Luas ke LED Giant Screen', 'Akses Mudah ke Area F&B']),
          warna: '#10B981',
          sortOrder: 3,
        },
      ],
    },
    {
      id: 'event-demo-003',
      namaEvent: 'We The Fest 2026 (3-Day Summer Pass)',
      lokasi: 'GBK Sports Complex, Senayan, Jakarta',
      lokasiDetail: 'Area Parkir Timur & Istora Senayan',
      tanggal: new Date('2026-07-24T14:00:00Z'),
      tanggalSelesai: new Date('2026-07-26T23:59:00Z'),
      jamBuka: '13:00',
      jamTutup: '01:00',
      kapasitas: 30000,
      kategoriEvent: 'festival',
      seatingType: 'zone',
      logoUrl: 'https://images.unsplash.com/photo-1533174072545-7a4b6ad7a6c3?w=800&q=80',
      bannerUrl: 'https://images.unsplash.com/photo-1492684223066-81342ee5ff30?w=1200&q=80',
      deskripsi: 'Festival musim panas 3 hari penuh warna yang menggabungkan musik internasional, seni instalasi kontemporer, fashion district, dan kuliner street food terpopuler.',
      syaratKetentuan: 'Wristband RFID/NFC wajib terpasang selama 3 hari festival. Penggantian wristband rusak dikenakan biaya administrasi.',
      minAge: 17,
      maxTicketPerUser: 4,
      seats: [
        {
          kategori: 'VIB 3-Day Pass (Very Important Banana)',
          harga: 4250000,
          kuota: 800,
          deskripsi: 'Pengalaman VIB premium dengan elevated viewing deck di panggung utama',
          benefits: JSON.stringify(['Elevated Viewing Deck', 'Private Air-Conditioned Restroom', 'Dedicated VIB Bar & Lounge', 'Fast Track Re-entry Line']),
          warna: '#EC4899',
          sortOrder: 1,
        },
        {
          kategori: 'General Admission 3-Day Pass',
          harga: 2100000,
          kuota: 12000,
          deskripsi: 'Tiket terusan 3 hari penuh untuk seluruh panggung dan area aktivasi',
          benefits: JSON.stringify(['Akses Penuh 3 Hari (Jumat, Sabtu, Minggu)', 'Akses All Stages & Art Market']),
          warna: '#6366F1',
          sortOrder: 2,
        },
        {
          kategori: 'Daily Pass (Saturday Only)',
          harga: 950000,
          kuota: 5000,
          deskripsi: 'Akses khusus hari Sabtu untuk panggung musisi headliner utama',
          benefits: JSON.stringify(['Akses 1 Hari (Sabtu)', 'Akses Seluruh Stage Hari Berjalan']),
          warna: '#06B6D4',
          sortOrder: 3,
        },
      ],
    },
    {
      id: 'event-demo-004',
      namaEvent: 'TEDxJakarta 2026: The AI Revolution & Human Future',
      lokasi: 'Teater Besar Taman Ismail Marzuki, Jakarta Pusat',
      lokasiDetail: 'Jl. Cikini Raya No. 73, Menteng, Jakarta Pusat',
      tanggal: new Date('2026-07-18T08:30:00Z'),
      tanggalSelesai: new Date('2026-07-18T17:30:00Z'),
      jamBuka: '08:00',
      jamTutup: '17:30',
      kapasitas: 1200,
      kategoriEvent: 'seminar',
      seatingType: 'numbered',
      logoUrl: 'https://images.unsplash.com/photo-1475721027785-f74eccf877e2?w=800&q=80',
      bannerUrl: 'https://images.unsplash.com/photo-1540575467063-178a50c2df87?w=1200&q=80',
      deskripsi: 'Konferensi tahunan TEDxJakarta yang mengupas tuntas era kecerdasan buatan, etika teknologi masa depan, inovasi iklim, dan eksistensi manusia bersama 14 pembicara pionir lintas disiplin.',
      syaratKetentuan: 'Registrasi ulang di lokasi dimulai pukul 08.00 WIB. Dress code: Smart Casual. Tiket sudah termasuk coffee break, networking lunch, dan e-certificate resmi.',
      minAge: 15,
      maxTicketPerUser: 2,
      seats: [
        {
          kategori: 'Patron VIP Pass',
          harga: 750000,
          kuota: 150,
          deskripsi: 'Kursi baris depan (Row A-D) + Exclusive Dinner bersama seluruh Speakers',
          benefits: JSON.stringify(['Front Row Seats (Row A-D)', 'VIP Dinner with Speakers & Curators', 'TEDx Hardcover Journal & Pen Set', 'Fast Check-In Lounge']),
          warna: '#E11D48',
          sortOrder: 1,
        },
        {
          kategori: 'General Delegate',
          harga: 350000,
          kuota: 800,
          deskripsi: 'Akses penuh ke seluruh 4 sesi talk, networking lounge & exhibition booth',
          benefits: JSON.stringify(['Networking Buffet Lunch Included', 'Goodie Bag & Official Pin', 'Verified Digital Certificate']),
          warna: '#4F46E5',
          sortOrder: 2,
        },
        {
          kategori: 'Student Delegate',
          harga: 200000,
          kuota: 250,
          deskripsi: 'Khusus pelajar dan mahasiswa aktif (wajib unggah/tunjukkan KTM)',
          benefits: JSON.stringify(['Full Day Conference Access', 'Student Lunch Box & Certificate']),
          warna: '#059669',
          sortOrder: 3,
        },
      ],
    },
    {
      id: 'event-demo-005',
      namaEvent: 'Indonesia Tech Summit & Hackathon 2026',
      lokasi: 'Grand Ballroom The Ritz-Carlton Mega Kuningan, Jakarta',
      lokasiDetail: 'Jl. DR. Ide Anak Agung Gde Agung Kav. E.1.1 No. 1',
      tanggal: new Date('2026-08-14T09:00:00Z'),
      tanggalSelesai: new Date('2026-08-15T18:00:00Z'),
      jamBuka: '08:30',
      jamTutup: '18:00',
      kapasitas: 2000,
      kategoriEvent: 'workshop',
      seatingType: 'general',
      logoUrl: 'https://images.unsplash.com/photo-1505373877841-8d25f7d46678?w=800&q=80',
      bannerUrl: 'https://images.unsplash.com/photo-1515187029135-18ee286d815b?w=1200&q=80',
      deskripsi: 'Pertemuan akbar ekosistem teknologi, founder startup, investor modal ventura, dan developer handal se-Asia Tenggara. Menghadirkan pameran 100+ showcase produk dan kompetisi hackathon berhadiah Rp500 Juta.',
      syaratKetentuan: 'Peserta hackathon wajib membawa laptop pribadi. Tiket konferensi berlaku selama 2 hari penyelenggaraan.',
      minAge: 17,
      maxTicketPerUser: 5,
      seats: [
        {
          kategori: 'All-Access Conference & Hackathon Pass',
          harga: 1250000,
          kuota: 400,
          deskripsi: 'Akses 2 hari penuh ke Main Stage, Workshop Hands-on, dan Kompetisi Hackathon',
          benefits: JSON.stringify(['Akses 2 Hari Konferensi', 'Mentorship Sesi Eksklusif', 'Buffet Lunch 5-Star Hotel (2 Hari)', 'Pitching Session with VCs']),
          warna: '#2563EB',
          sortOrder: 1,
        },
        {
          kategori: 'Exhibition & Keynote Stage Only',
          harga: 450000,
          kuota: 1500,
          deskripsi: 'Akses ke area pameran produk startup, expo booth, dan sesi keynote panggung terbuka',
          benefits: JSON.stringify(['Akses 100+ Startup Exhibition', 'Keynote Sessions Access', 'Networking Coffee Breaks']),
          warna: '#0D9488',
          sortOrder: 2,
        },
      ],
    },
    {
      id: 'event-demo-006',
      namaEvent: 'Super Big Match: Persija Jakarta vs Persib Bandung',
      lokasi: 'Stadion Utama Gelora Bung Karno, Jakarta',
      lokasiDetail: 'Pintu Gerbang Barat, Timur, Utara, Selatan GBK Senayan',
      tanggal: new Date('2026-09-05T15:30:00Z'),
      tanggalSelesai: new Date('2026-09-05T18:00:00Z'),
      jamBuka: '12:00',
      jamTutup: '18:30',
      kapasitas: 65000,
      kategoriEvent: 'olahraga',
      seatingType: 'zone',
      logoUrl: 'https://images.unsplash.com/photo-1508098682722-e99c43a406b2?w=800&q=80',
      bannerUrl: 'https://images.unsplash.com/photo-1522778119026-d647f0596c20?w=1200&q=80',
      deskripsi: 'Laga sarat gengsi El Clasico sepak bola Indonesia dalam lanjutan perebutan takhta juara liga. Saksikan duel taktik bertensi tinggi dan atmosfer stadion yang menggelora.',
      syaratKetentuan: 'Wajib melakukan verifikasi KTP di Ring 1 sebelum masuk ke Ring 2 gate stadion. Dilarang keras membawa flare, kembang api, laser pointer, rokok elektrik, dan botol kaca.',
      minAge: 7,
      maxTicketPerUser: 2,
      seats: [
        {
          kategori: 'VVIP Royal Box (Air-Conditioned)',
          harga: 1250000,
          kuota: 300,
          deskripsi: 'Tribun VIP Royal Box ber-AC dengan kursi empuk kulit, buffet hidangan, dan pengamanan khusus',
          benefits: JSON.stringify(['Akses VIP Royal Lounge', 'All-You-Can-Eat Buffet & Snack', 'Padding Leather Reclining Seats', 'Dedicated Ring 1 Parking Pass']),
          warna: '#D97706',
          sortOrder: 1,
        },
        {
          kategori: 'VIP Barat (Gate 1 & 12)',
          harga: 500000,
          kuota: 4000,
          deskripsi: 'Tribun Barat lantai 1 dengan kursi single seat dan pandangan persis di garis tengah lapangan',
          benefits: JSON.stringify(['Kursi Single-Seat Bernomor', 'Akses Pintu Gerbang Khusus Barat', 'Snack Box']),
          warna: '#2563EB',
          sortOrder: 2,
        },
        {
          kategori: 'Kategori 1 Timur',
          harga: 250000,
          kuota: 18000,
          deskripsi: 'Tribun Timur sisi panjang lapangan berundak dengan visibilitas sepak bola sempurna',
          benefits: JSON.stringify(['Single Seat Bersih & Nyaman', 'Akses Cepat ke Foodcourt Koridor']),
          warna: '#16A34A',
          sortOrder: 3,
        },
        {
          kategori: 'Tribun Utara & Selatan (Suporter)',
          harga: 125000,
          kuota: 40000,
          deskripsi: 'Tribun di belakang gawang dengan gemuruh chants dan koreografi suporter',
          benefits: JSON.stringify(['Atmosfer Supporter Tribun Sejati', 'Free Sticker Pack']),
          warna: '#DC2626',
          sortOrder: 4,
        },
      ],
    },
    {
      id: 'event-demo-007',
      namaEvent: 'Teater Koma: Lakon Sampek Engtay 2026',
      lokasi: 'Gedung Kesenian Jakarta, Pasar Baru',
      lokasiDetail: 'Jl. Gedung Kesenian No. 1, Pasar Baru, Sawah Besar, Jakarta Pusat',
      tanggal: new Date('2026-10-10T19:30:00Z'),
      tanggalSelesai: new Date('2026-10-10T22:30:00Z'),
      jamBuka: '18:30',
      jamTutup: '22:30',
      kapasitas: 800,
      kategoriEvent: 'theater',
      seatingType: 'numbered',
      logoUrl: 'https://images.unsplash.com/photo-1507676184212-d03ab07a01bf?w=800&q=80',
      bannerUrl: 'https://images.unsplash.com/photo-1469488865564-c2de10f69f96?w=1200&q=80',
      deskripsi: 'Pentas teater legendaris karya Nano Riantiarno yang telah dipentaskan lebih dari ratusan kali. Perpaduan komedi cerdas, kritik sosial tajam, musikalitas khas, dan kisah cinta klasik yang mengharukan.',
      syaratKetentuan: 'Pintu auditorium ditutup tepat pukul 19.30 WIB. Penonton yang datang terlambat baru dapat memasuki ruangan pada saat jeda babak (intermission). Dilarang merekam selama pementasan.',
      minAge: 10,
      maxTicketPerUser: 6,
      seats: [
        {
          kategori: 'VIP Utama (Stalls Row 1-5)',
          harga: 450000,
          kuota: 180,
          deskripsi: 'Kursi baris terbaik lantai bawah paling dekat dengan mimik dan penghayatan aktor',
          benefits: JSON.stringify(['Buku Naskah Eksklusif Bertanda Tangan Sutradara', 'Sesi Foto Bersama Pemain Utama', 'Welcome Drink']),
          warna: '#9333EA',
          sortOrder: 1,
        },
        {
          kategori: 'Kelas 1 (Stalls Row 6-15)',
          harga: 275000,
          kuota: 350,
          deskripsi: 'Kursi lantai bawah dengan akustik suara tata panggung optimal',
          benefits: JSON.stringify(['Buku Program Pementasan', 'Kursi Empuk Beludru Bernomor']),
          warna: '#2563EB',
          sortOrder: 2,
        },
        {
          kategori: 'Balkon Atas',
          harga: 150000,
          kuota: 250,
          deskripsi: 'Kursi balkon lantai 2 dengan sudut pandang pemandangan menyeluruh tata artistik panggung',
          benefits: JSON.stringify(['Pemandangan Sinematik Seluruh Panggung']),
          warna: '#4B5563',
          sortOrder: 3,
        },
      ],
    },
    {
      id: 'event-demo-008',
      namaEvent: 'Jakarta Coffee Week (Jacoweek) 2026',
      lokasi: 'PIK Avenue Exhibition Hall, Pantai Indah Kapuk',
      lokasiDetail: 'Lantai 2 Exhibition Hall, PIK Avenue Mall, Jakarta Utara',
      tanggal: new Date('2026-10-23T10:00:00Z'),
      tanggalSelesai: new Date('2026-10-25T21:00:00Z'),
      jamBuka: '10:00',
      jamTutup: '21:00',
      kapasitas: 8000,
      kategoriEvent: 'exhibition',
      seatingType: 'timed_entry',
      logoUrl: 'https://images.unsplash.com/photo-1495474472287-4d71bcdd2085?w=800&q=80',
      bannerUrl: 'https://images.unsplash.com/photo-1442512595331-e89e73853f31?w=1200&q=80',
      deskripsi: 'Pameran dan selebrasi industri kopi nusantara terbesar. Eksplorasi 200+ artisan roastery dari Aceh hingga Papua, saksikan kejuaraan barista Indonesia, dan ikuti masterclass racik kopi dunia.',
      syaratKetentuan: 'Tiket berlaku sesuai tanggal yang dipilih. Anak di bawah usia 5 tahun gratis masuk bersama orang tua.',
      minAge: 0,
      maxTicketPerUser: 5,
      seats: [
        {
          kategori: 'Masterclass & 3-Day Pass VIP',
          harga: 400000,
          kuota: 300,
          deskripsi: 'Tiket 3 hari + akses 2 sesi workshop brewing masterclass internasional',
          benefits: JSON.stringify(['Akses 3 Hari Pameran', 'Akses 2 Sesi Masterclass Barista', 'Official Jacoweek Cupping Spoon & Tote Bag', 'Voucher Belanja Biji Kopi Rp100.000']),
          warna: '#78350F',
          sortOrder: 1,
        },
        {
          kategori: '1-Day Tasting Pass (Weekend)',
          harga: 120000,
          kuota: 4000,
          deskripsi: 'Akses 1 hari pameran hari Sabtu atau Minggu untuk mencicipi kopi sepuasnya',
          benefits: JSON.stringify(['Akses Pameran 1 Hari', 'Free Reusable Tasting Glass', 'Voucher Diskon Roastery Rp30.000']),
          warna: '#D97706',
          sortOrder: 2,
        },
        {
          kategori: '1-Day Tasting Pass (Weekday / Jumat)',
          harga: 85000,
          kuota: 3000,
          deskripsi: 'Akses hari Jumat untuk suasana pameran lebih santai dan leluasa',
          benefits: JSON.stringify(['Akses Pameran Hari Jumat', 'Free Reusable Tasting Glass']),
          warna: '#16A34A',
          sortOrder: 3,
        },
      ],
    },
  ];

  // 4. Upsert Events and Seats into Database
  console.log('📌 Upserting 8 Events and their Seat Categories...');
  for (const ev of eventsData) {
    const { seats, ...eventData } = ev;

    await prisma.event.upsert({
      where: { id: ev.id },
      update: {
        ...eventData,
        organizerId: organizer.id,
        isPublished: true,
      },
      create: {
        ...eventData,
        organizerId: organizer.id,
        isPublished: true,
      },
    });

    // Delete existing seats for this event to avoid duplicate seats
    await prisma.seat.deleteMany({
      where: { eventId: ev.id },
    });

    // Recreate seat categories
    for (const s of seats) {
      await prisma.seat.create({
        data: {
          eventId: ev.id,
          kategori: s.kategori,
          harga: s.harga,
          kuota: s.kuota,
          deskripsi: s.deskripsi,
          benefits: s.benefits,
          warna: s.warna,
          sortOrder: s.sortOrder,
        },
      });
    }

    console.log(`  ✅ Event: "${ev.namaEvent}" (${seats.length} kategori tiket)`);
  }

  // 5. Create Sample Purchased Tickets for Pengunjung
  console.log('\n🎟️ Creating Sample Purchased Tickets for User (Budi Santoso / Pengunjung)...');

  // Find seats we just created
  const javaJazzSeats = await prisma.seat.findMany({ where: { eventId: 'event-demo-001' } });
  const so7Seats = await prisma.seat.findMany({ where: { eventId: 'event-demo-002' } });
  const tedxSeats = await prisma.seat.findMany({ where: { eventId: 'event-demo-004' } });
  const jacoweekSeats = await prisma.seat.findMany({ where: { eventId: 'event-demo-008' } });

  // Clear older demo tickets for pengunjung to recreate fresh
  await prisma.ticket.deleteMany({
    where: { userId: pengunjung.id },
  });

  const sampleTickets = [
    {
      id: 'ticket-demo-jjf-001',
      eventId: 'event-demo-001',
      seat: javaJazzSeats.find((s) => s.kategori.includes('VIP')) || javaJazzSeats[0],
      status: 'lunas',
      metode: 'e_wallet',
      checkInAt: null,
      notes: 'Tiket Konser Java Jazz Festival — Upcoming (Lunas)',
    },
    {
      id: 'ticket-demo-so7-002',
      eventId: 'event-demo-002',
      seat: so7Seats.find((s) => s.kategori.includes('Standing A')) || so7Seats[0],
      status: 'lunas',
      metode: 'midtrans_qris',
      checkInAt: null,
      notes: 'Tiket Konser Sheila on 7 — Upcoming (Lunas)',
    },
    {
      id: 'ticket-demo-tedx-003',
      eventId: 'event-demo-004',
      seat: tedxSeats.find((s) => s.kategori.includes('General Delegate')) || tedxSeats[0],
      status: 'lunas',
      metode: 'bank_transfer',
      checkInAt: null,
      notes: 'Tiket Seminar TEDxJakarta 2026 — Upcoming (Lunas)',
    },
    {
      id: 'ticket-demo-jcw-004',
      eventId: 'event-demo-008',
      seat: jacoweekSeats.find((s) => s.kategori.includes('Masterclass')) || jacoweekSeats[0],
      status: 'check_in',
      metode: 'e_wallet',
      checkInAt: new Date(),
      notes: 'Tiket Jakarta Coffee Week — Checked In (Sudah Digunakan)',
    },
  ];

  for (const t of sampleTickets) {
    if (!t.seat) continue;

    const qr = generateDynamicQRToken(t.id, pengunjung.id, t.eventId);

    await prisma.ticket.create({
      data: {
        id: t.id,
        eventId: t.eventId,
        userId: pengunjung.id,
        seatId: t.seat.id,
        status: t.status,
        qrToken: qr,
        checkInAt: t.checkInAt,
        createdAt: new Date(),
      },
    });

    // Create matching Transaction
    const refId = `TRX-${t.id.toUpperCase().replace('TICKET-DEMO-', '')}-${Math.floor(1000 + Math.random() * 9000)}`;
    await prisma.transaction.upsert({
      where: { referenceId: refId },
      update: {},
      create: {
        userId: pengunjung.id,
        eventId: t.eventId,
        jumlah: t.seat.harga,
        diskon: 0,
        totalBayar: t.seat.harga,
        metodePembayaran: t.metode,
        status: 'success',
        tipeTransaksi: 'beli_tiket',
        referenceId: refId,
        createdAt: new Date(Date.now() - 3600 * 1000 * 24 * (t.status === 'check_in' ? 5 : 1)),
      },
    });

    console.log(`  🎟️ Created Ticket: "${t.id}" [${t.status.toUpperCase()}] → ${t.notes}`);
  }

  // If nesyaUser exists, also give her a copy of sample tickets so testing is awesome!
  if (nesyaUser) {
    console.log(`\n🎟️ Also generating sample tickets for user: ${nesyaUser.email}...`);
    for (let i = 0; i < sampleTickets.length; i++) {
      const t = sampleTickets[i];
      if (!t.seat) continue;

      const userTicketId = `ticket-nesya-00${i + 1}`;
      const qr = generateDynamicQRToken(userTicketId, nesyaUser.id, t.eventId);

      await prisma.ticket.upsert({
        where: { id: userTicketId },
        update: {
          eventId: t.eventId,
          seatId: t.seat.id,
          status: t.status,
          qrToken: qr,
          checkInAt: t.checkInAt,
        },
        create: {
          id: userTicketId,
          eventId: t.eventId,
          userId: nesyaUser.id,
          seatId: t.seat.id,
          status: t.status,
          qrToken: qr,
          checkInAt: t.checkInAt,
        },
      });

      const userRefId = `TRX-NESYA-00${i + 1}-${Math.floor(1000 + Math.random() * 9000)}`;
      await prisma.transaction.upsert({
        where: { referenceId: userRefId },
        update: {},
        create: {
          userId: nesyaUser.id,
          eventId: t.eventId,
          jumlah: t.seat.harga,
          diskon: 0,
          totalBayar: t.seat.harga,
          metodePembayaran: t.metode,
          status: 'success',
          tipeTransaksi: 'beli_tiket',
          referenceId: userRefId,
        },
      });
    }
    console.log(`  ✅ Assigned 4 tickets to ${nesyaUser.email}`);
  }

  console.log('\n✨ All 8 Events, 24 Seat Categories, and Sample Tickets successfully seeded!');
}

main()
  .catch((e) => {
    console.error('❌ Seeding failed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

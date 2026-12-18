# 🧠 SynapseTick — Full-Stack Event Ticketing & Cashless Platform

![Version](https://img.shields.io/badge/version-4.0.0-blue.svg)
![Next.js](https://img.shields.io/badge/Next.js-14.2.5-black.svg)
![Express](https://img.shields.io/badge/Express.js-4.x-green.svg)
![Flutter](https://img.shields.io/badge/Flutter-3.x-cyan.svg)
![License](https://img.shields.io/badge/license-MIT-purple.svg)

Platform SaaS **E-Ticketing & Management Event** berbasis Multi-Tenant dengan enkripsi tiket **Dynamic QR AES-256**, sistem **Offline-First Gate Scanner**, serta **E-Wallet Cashless** untuk booth vendor.

---

## 📁 Struktur Folder Project

```
synapse-tick/
├── DOCS/                               ← Dokumen Perancangan System Design (Tugas 1)
│   └── PERANCANGAN_APLIKASI_TICKETING.md
└── codingan/
    ├── backend/                        ← Node.js + Express.js + Prisma ORM API
    ├── frontend/                       ← Next.js 14 Web Application (All Roles)
    └── mobile/                         ← Flutter Native App (Android/iOS Scanner & NFC)
```

---

## 👥 5 Peran Pengguna (Roles)

1. **Super Admin**: Pemilik platform SaaS, pengawasan transaksi, persetujuan KYC organizer, & pencairan dana (*Withdrawal*).
2. **Organizer**: Buat event baru, manajemen kuota/seat layout, promo code, overview penjualan, & request withdrawal.
3. **Pengunjung**: Beli tiket online (Midtrans Snap: QRIS, VA, CC), E-Wallet cashless, dynamic QR Code AES-256, & export kalender (.ics / Google Calendar).
4. **Staff Gate**: Scanner QR gate check-in 0.3s (mendukung mode Online & Offline-First SQLite).
5. **Vendor (F&B / Merchant)**: Terminal kasir booth cashless, terima pembayaran via Scan QR / Tap NFC Wristband.

---

## 🚀 Cara Menjalankan Project

### Cara Instan (Satu Klik)
Cukup jalankan file batch:
```bash
START_SYSTEM.bat
```
Script ini akan secara otomatis:
1. Memeriksa dan mengaktifkan MySQL (Port 3306).
2. Mengaktifkan reverse tunnel port ADB (Port 3001) untuk koneksi HP fisik.
3. Menjalankan Backend API Express di Port 3001.
4. Menjalankan Frontend Web Next.js 14 di Port 3000.
5. Membuka browser `http://localhost:3000` dan mengaktifkan scrcpy screen mirroring untuk demo mobile.

---

### Cara Manual

#### 1. Backend API (Terminal 1)
```bash
cd codingan/backend
npm install
npx prisma db push          # Menambah tabel kursi (seat_slots) dan kolom Event.layout; data lama aman
node prisma/seed-demo.js    # Seed akun demo & event
node prisma/seed-stadium.js # Seed konser stadion dengan 5.814 kursi bernomor (butuh seed-demo dulu)
npm run dev                 # Berjalan di http://localhost:3001
```

#### 2. Frontend Web App (Terminal 2)
```bash
cd codingan/frontend
npm install
npm run dev                 # Berjalan di http://localhost:3000
```

#### 3. Mobile App Flutter (Terminal 3)
```bash
cd codingan/mobile
flutter run
```

---

## 🏟️ Pemilih Kursi 3D

Event yang punya denah kursi (`Event.layout`) dibeli lewat stadion 3D, bukan lewat daftar kategori:

1. Landing menampilkan stadion 3D hidup; tombol kuning membuka `/event/:id/kursi`.
2. Putar stadion, klik blok untuk melihat barisnya, klik kursi untuk melihat pemandangan dari sana.
3. Pilih sampai batas `maxTicketPerUser` kursi, pakai kode promo (contoh: `CAKRAWALA10`), lalu lanjut ke halaman checkout Midtrans seperti biasa.

Cara kerjanya di backend:

- Tiap tingkat tribun di denah menunjuk satu kategori tiket (`Seat`), jadi harga dan kuota tetap diatur dari kategori.
- Setiap kursi fisik adalah satu baris `SeatSlot`. Kursi terjual ketika `ticketId` terisi. Pemesanan memakai `POST /api/tickets/book-seats`: seluruh pesanan satu transaksi database, dan kursi diambil dengan `UPDATE ... WHERE ticket_id IS NULL`, sehingga dua pembeli tidak bisa mendapat kursi yang sama (yang kalah menerima 409).
- Pesanan yang tidak dibayar dalam 15 menit kedaluwarsa dan kursinya dilepas lagi.
- `GET /api/events/:id/seat-map` (publik) mengembalikan denah, kategori, dan kursi yang sudah terjual. Event berdenah tidak bisa dibeli lewat `POST /api/tickets/book`.
- Tiket yang sudah dibayar membawa blok, baris, dan kursinya; hasil scan gerbang (`/api/gate/verify`) ikut menampilkannya.

Event baru dengan denah belum bisa dibuat dari form organizer; contoh lengkapnya ada di `codingan/backend/prisma/seed-stadium.js` (`stadiumLayout` di `src/lib/stadium.js`).

---

## 🔑 Akun Demo Instant (Password: `password123`)

| Role | Email Demo | Password | Fitur Utama |
|---|---|---|---|
| **Super Admin** | `admin@synapsetick.com` | `password123` | Governance Panel, KYC Approval, Financial Overview |
| **Organizer** | `organizer@synapsetick.com` | `password123` | Buat Event, Analytics, Tiket & Promo, Payout Withdrawal |
| **Pengunjung** | `pengunjung@synapsetick.com` | `password123` | Katalog Event, Checkout Midtrans, E-Wallet & Dynamic QR |
| **Staff Gate** | `staff@synapsetick.com` | `password123` | High-Speed QR Scanner, Mode Online/Offline |
| **Vendor** | `vendor@synapsetick.com` | `password123` | POS Booth Cashless, Tap NFC & QR Payment |

---

## 📄 Lisensi
Hak Cipta © 2026 SynapseTick SaaS. Dikembangkan oleh **Nesya Kirani Nurroffi** (`https://github.com/nsyakiraninurroffi/synapse-tick`).

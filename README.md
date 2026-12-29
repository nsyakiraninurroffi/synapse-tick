# SynapseTick

Aplikasi web penjualan tiket acara: pembeli memilih kursi di stadion 3D, membayar, lalu masuk dengan E-Ticket ber-QR.

Dikembangkan oleh **Nesya Kirani Nurroffi** (XII PPLG-RPL 2, SMKN 1 Cianjur).

## Fitur

- Pilih kursi di stadion 3D dengan pandangan dari kursi; kursi ditahan 15 menit saat checkout
- Pembayaran Midtrans Sandbox, atau mode simulasi kalau kunci belum diisi
- E-Ticket dengan QR terenkripsi, unduh PDF, pindai di gerbang
- E-Wallet dan kasir booth vendor
- Dashboard organizer: event, kode promo, paket langganan, tarik dana
- Masuk dengan Google atau Facebook, email selamat datang (Gmail SMTP)
- Deskripsi acara dan asisten chat "Tika" dengan Gemini API
- Peta lokasi Google Maps, mode terang dan gelap

## Teknologi

Next.js 14, React 18, TypeScript, Tailwind CSS, Three.js, Node.js, Express, Prisma, MySQL.

## Cara menjalankan (Windows)

Siapkan Node.js dan XAMPP, lalu nyalakan MySQL.

Sekali saja:

```
cd codingan\backend
copy .env.example .env
npm install
npm run setup

cd ..\frontend
copy .env.local.example .env.local
```

Setiap kali menjalankan, dari folder utama proyek:

```
.\START_DEMO.bat
```

Lalu buka http://localhost:3000.

Kalau `.env` atau `.env.local` sudah ada, jangan ditimpa dengan `copy`.

### Layanan tambahan (opsional)

Jalankan di `codingan\backend`, lalu mulai ulang aplikasi. Kunci hanya tersimpan di komputer sendiri.

| Perintah | Untuk |
|---|---|
| `npm run midtrans` | Pembayaran Midtrans Sandbox |
| `npm run social` | Masuk dengan Google dan Facebook |
| `npm run gemini` | Fitur Gemini |
| `npm run email` | Pengiriman email |

## Akun demo

Kata sandi semuanya `password123`.

| Peran | Email |
|---|---|
| Pengunjung | pengunjung@synapsetick.com |
| Organizer | organizer@synapsetick.com |
| Staff Gate | staff@synapsetick.com |
| Vendor | vendor@synapsetick.com |
| Super Admin | admin@synapsetick.com |

## Isi folder

| Folder | Isi |
|---|---|
| `codingan/backend` | API Express dan Prisma |
| `codingan/frontend` | Aplikasi web Next.js |
| `codingan/mobile` | Aplikasi Flutter (terpisah dari demo web) |
| `perancangan`, `DOCS` | Dokumen perancangan |
| `screenshots` | Tangkapan layar |

Panduan urutan demo ada di [DEMO.md](DEMO.md).

# SynapseTick

Tiket konser dan festival: beli online, masuk dengan QR yang berganti tiap 30 detik, lalu jajan di venue tanpa uang tunai.

| Bagian | Teknologi |
| --- | --- |
| `codingan/backend/` | Node.js, Express, Prisma 7, MySQL atau MariaDB |
| `codingan/frontend/` | Next.js 14, Tailwind, three.js |
| `codingan/mobile/` | Flutter (petugas gerbang dan kasir booth) |
| `DOCS/` dan `perancangan/` | Skenario demo, API, perancangan dan diagram |

## Menjalankan

Butuh Node.js 20.19 atau lebih baru (disarankan 22) dan MySQL/MariaDB (XAMPP bisa dipakai). Buat database kosong bernama `synapsetick`.

**Terminal 1, API** (`http://localhost:3001`)

```bash
cd codingan/backend
npm install
npm run setup        # membuat .env; sesuaikan DATABASE_URL bila perlu
npm run db:deploy
npm run db:seed
npm run dev
```

**Terminal 2, web** (`http://localhost:3000`)

```bash
cd codingan/frontend
npm install
npm run dev
```

Web langsung mengarah ke API di `localhost:3001`. Untuk alamat lain, salin `.env.example` menjadi `.env.local` lalu ubah.

**Aplikasi staf** (opsional): lihat [`codingan/mobile/README.md`](codingan/mobile/README.md).

> Database dari versi lama tidak kompatibel. Kosongkan dulu sebelum `npm run db:deploy`.

## Akun demo

Password semua akun: `demo1234`. Halaman masuk juga punya tombol satu klik selama mode simulasi.

| Email | Peran |
| --- | --- |
| `pengunjung@demo.com` | Pembeli, sudah punya tiket hari ini dan saldo |
| `organizer@demo.com` | Penyelenggara |
| `staff@demo.com` | Petugas gerbang |
| `vendor@demo.com` | Kasir booth |
| `admin@demo.com` | Admin platform |
| `teman@demo.com` | Penerima transfer tiket |

Semua event, artis, dan tempat di data demo adalah fiktif.

**Jalankan ulang data demo di hari presentasi** dengan `npm run db:reset` (menghapus seluruh isi database). Jadwal dihitung dari waktu seed, jadi event "hari ini" kedaluwarsa bila datanya dibuat kemarin.

Urutan presentasi ada di [`DOCS/DEMO.md`](DOCS/DEMO.md).

## Fitur

- **Pemilih kursi 3D** (three.js): stadion malam tiga tingkat yang bisa diputar, klik blok untuk melihat baris dan kursi, klik kursi untuk melihat pemandangan dari kursi itu, lalu pilih dan pesan. Kursi tidak bisa terjual dua kali dan dilepas lagi bila pesanan tidak dibayar.
- Katalog, pencarian, hitung mundur penjualan, ruang antrean, kode promo, tiket ditahan 10 menit.
- QR tiket bertanda tangan HMAC yang berganti tiap 30 detik; transfer tiket mematikan QR lama.
- Gerbang online dan offline, satu tiket hanya lolos sekali.
- Saldo jajan: QR bayar sekali pakai atau nomor gelang (batas Rp200.000 per tap).
- Organizer: buat dan tayangkan event, promo, petugas, booth, analitik, batal event dengan pengembalian dana, pencairan.
- Admin: ringkasan platform dan persetujuan pencairan.

## Tes

Tes integrasi memakai database terpisah yang akan dikosongkan (`TEST_DATABASE_URL`). Siapkan sekali:

```bash
# PowerShell
$env:DATABASE_URL="mysql://root:@localhost:3306/synapsetick_test"; npx prisma migrate deploy; Remove-Item Env:DATABASE_URL
# macOS atau Linux
DATABASE_URL="mysql://root:@localhost:3306/synapsetick_test" npx prisma migrate deploy
```

Lalu `npm test` di `codingan/backend/`. Logika gerbang di aplikasi staf diuji dengan `flutter test` di `codingan/mobile/`.

## Sebelum dipakai sungguhan

- [ ] `NODE_ENV=production`, `JWT_SECRET` baru, `WEB_ORIGIN` diisi domain web.
- [ ] Database dengan password sendiri, bukan `root` kosong, dan ada cadangan rutin.
- [ ] API dan web di belakang HTTPS. Kamera browser hanya jalan lewat HTTPS atau localhost.
- [ ] `PAYMENT_MODE=midtrans` dengan kunci asli, dan URL notifikasi Midtrans diarahkan ke `/api/payments/midtrans/notification`. Uji dulu di sandbox.
- [ ] Jangan jalankan data demo. Seed menolak jalan di produksi kecuali `SEED_DEMO=true`.
- [ ] Jalankan satu instance API, atau ganti pembatas laju di memori dengan penyimpanan bersama.

Denah kursi saat ini diisi lewat seed (konser "Malam Cakrawala"); formulir organizer belum bisa membuat denah sendiri, event buatan organizer memakai kategori tiket biasa.

Yang belum ada: email bukti beli, lupa password, unggah gambar poster (pakai URL), pembacaan chip NFC, penarikan saldo oleh pembeli, dan penyelesaian dana ke vendor.

## Pembuat

Nesya Kirani Nurroffi, [github.com/nsyakiraninurroffi](https://github.com/nsyakiraninurroffi/synapse-tick)

# Panduan Demo SynapseTick

## Persiapan (sekali saja)
1. XAMPP: nyalakan MySQL.
2. `cd codingan/backend` lalu `npm install` dan `npm run setup` (generate Prisma, buat tabel, isi data demo: 22 event dengan tanggal relatif terhadap hari ini + 1 event stadion 3D).
3. `cd ../frontend` lalu `npm install`.
4. Dari root proyek jalankan `.\START_SYSTEM.bat`, buka http://localhost:3000.

Jalankan `npm run seed:all` lagi di folder backend kapan saja untuk menyegarkan tanggal event ke depan (tanggal seed selalu dihitung dari hari ini).

## Akun demo (password: password123)
- pengunjung@synapsetick.com  : membeli tiket
- organizer@synapsetick.com   : membuat event, promo, penarikan dana
- staff@synapsetick.com       : scan tiket di gerbang
- admin@synapsetick.com       : verifikasi dan monitoring
- vendor@synapsetick.com      : panel vendor

## Alur demo yang disarankan (sekitar 5 menit)
1. Landing: tunjukkan stadion 3D, filter kategori, pencarian.
2. Klik "Pilih kursi di stadion 3D": pilih blok, baris, kursi, lihat pemandangan dari kursi, lalu "Beli kursi ini".
3. Login sebagai pengunjung, terapkan kode promo, lanjut ke checkout dan bayar (mode simulasi).
4. Tiket Saya: buka tiket, tampilkan QR dinamis.
5. Login sebagai staff, Dashboard Staff, mode "Barcode Gun / Manual", tempel token QR, hasilnya "granted".
6. Login sebagai organizer: buat event baru, event langsung muncul di katalog pengunjung.
7. Login sebagai admin: ringkasan platform.

## Catatan
- Pembayaran memakai mode simulasi (tanpa kunci Midtrans). Ubah ke Snap asli dengan mengisi kunci Midtrans di `.env` backend.
- Denah kursi 3D dibuat lewat seed (`seed-stadium.js`); form organizer belum membuat denah kursi.

# Panduan Demo SynapseTick

## Persiapan (sekali saja)
1. XAMPP: nyalakan MySQL.
2. `cd codingan/backend` lalu `npm install` dan `npm run setup` (generate Prisma, buat tabel, isi data demo: 22 event dengan tanggal relatif terhadap hari ini + 1 event stadion 3D).
3. `cd ../frontend` lalu `npm install`.
4. Dari root proyek jalankan `.\START_SYSTEM.bat`, buka http://localhost:3000.

Untuk mengosongkan SEMUA data (user, tiket, transaksi, event) lalu mengisi ulang data demo yang segar, jalankan `npm run reset:demo` di folder backend (hentikan backend dulu; perintah ini menghapus semua data).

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

## Tema tampilan
Web punya mode gelap (bawaan) dan mode terang. Tombol matahari/bulan ada di bilah atas, pilihan tersimpan di browser. Gayanya kaca buram halus dengan garis tipis dan satu aksen koral #FF6F59. Stadion 3D ikut tema: siang di mode terang, malam di mode gelap, lengkap dengan penonton di kursi terjual. Di beranda, stadion bisa digeser, disorot per blok, dan diklik untuk langsung memilih kursi. Huruf: Barlow Condensed (judul), Hanken Grotesk (teks), Caveat (catatan tulisan tangan), semua dipasang lewat npm. Mode terang dan kaca buram hanya untuk web; aplikasi Flutter, email, PDF tiket, dan landing.html masih memakai tema gelap koral.

## Tarik dana
Pengajuan penarikan penyelenggara tersimpan di database dan saldonya dihitung di server, sehingga muncul di dasbor Admin untuk disetujui.

## Aplikasi mobile (Flutter)
Folder `codingan/mobile`. Jalankan `flutter pub get`, `flutter analyze`, lalu `flutter run`. Beranda pengunjung dan dasbor organizer sudah mengambil data asli dari backend (tiket, saldo, katalog event, analitik). Alamat backend diatur di `lib/constants/api_constants.dart` (ADB reverse atau IP Wi-Fi laptop). Kursi stadion 3D dibeli lewat web.

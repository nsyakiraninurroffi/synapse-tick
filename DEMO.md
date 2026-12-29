# Panduan Demo SynapseTick

## Persiapan (sekali saja)
1. XAMPP: nyalakan MySQL.
2. `cd codingan/backend` lalu `npm install` dan `npm run setup` (generate Prisma, buat tabel, isi data demo: 22 event dengan tanggal relatif terhadap hari ini + 1 event stadion 3D).
3. `cd ../frontend` lalu `npm install`.
4. Dari root proyek jalankan `.\START_DEMO.bat`, buka http://localhost:3000.

Untuk mengosongkan SEMUA data (user, tiket, transaksi, event) lalu mengisi ulang data demo yang segar, jalankan `npm run reset:demo` di folder backend (hentikan backend dulu; perintah ini menghapus semua data).

Jalankan `npm run seed:all` lagi di folder backend kapan saja untuk menyegarkan tanggal event ke depan (tanggal seed selalu dihitung dari hari ini). Perintah ini juga mengganti foto event bawaan dengan poster ilustrasi.

## Pembayaran Midtrans (Sandbox)
Popup dan server Midtrans sungguhan, uangnya uang tes. Sekali saja per komputer:

1. Daftar atau masuk di https://dashboard.sandbox.midtrans.com, buka Settings > Access Keys.
2. `cd codingan/backend` lalu `npm run midtrans`, tempel Server Key dan Client Key. Skrip menyimpannya di `backend/.env` dan mengujinya ke Midtrans.
3. Restart backend. Di jendela backend muncul `Pembayaran: Midtrans Sandbox`.

Saat demo: tekan bayar, pilih metode di popup Midtrans, lalu selesaikan di https://simulator.sandbox.midtrans.com
- QRIS / GoPay: klik kanan gambar QR, salin alamat gambarnya, tempel di simulator QRIS.
- Virtual account: salin nomor VA ke simulator bank yang sesuai.
- Kartu: 4811 1111 1111 1114, masa berlaku bulan/tahun mendatang, CVV 123, OTP 112233.

Status pembayaran ditanyakan server langsung ke Midtrans, jadi tetap jalan di localhost tanpa webhook. Butuh internet.
Kembali ke simulasi: `npm run midtrans -- off`.

## Deskripsi acara dengan Gemini
Sekali saja per komputer (butuh internet):

1. Buat API key di https://aistudio.google.com/apikey
2. `cd codingan/backend` lalu `npm run gemini`, tempel kuncinya. Skrip mengujinya dan menyimpannya di `backend/.env`.
3. Restart backend.

Saat demo: masuk sebagai organizer, Buat Event Baru, isi nama, lalu tekan `Buat dengan Gemini`. Hasilnya bisa diedit sebelum diterbitkan.

Chat asisten Tika memakai kunci yang sama: buka halaman depan sebagai tamu atau pengunjung, tekan `Tanya Tika`, lalu tanya misalnya `Ada acara apa saja?`.

## Akun demo (password: password123)
- pengunjung@synapsetick.com  : membeli tiket
- organizer@synapsetick.com   : membuat event, promo, penarikan dana
- staff@synapsetick.com       : scan tiket di gerbang
- admin@synapsetick.com       : verifikasi dan monitoring
- vendor@synapsetick.com      : panel vendor

## Alur demo yang disarankan (sekitar 5 menit)
1. Landing: tunjukkan stadion 3D, filter kategori, pencarian.
2. Klik "Pilih kursi di stadion 3D": pilih blok, baris, kursi, lihat pemandangan dari kursi, lalu "Beli kursi ini".
3. Login sebagai pengunjung, terapkan kode promo, lanjut ke checkout dan bayar lewat popup Midtrans.
4. Tiket Saya: buka tiket, tampilkan QR dinamis.
5. Login sebagai staff (langsung ke Scan Tiket), mode "Barcode Gun / Manual", tempel ID tiket (tombol salin di halaman tiket), hasilnya "granted". Lalu buka "Riwayat Masuk".
6. Login sebagai organizer: buat event baru, event langsung muncul di katalog pengunjung.
7. Login sebagai admin: ringkasan platform.

## Catatan
- Tanpa kunci Midtrans, pembayaran berjalan sebagai simulasi berlabel "Mode Simulasi".
- Aplikasi Flutter belum membuka popup Midtrans, jadi beli dan top up saat demo Midtrans dilakukan di web.
- Denah kursi 3D dibuat lewat seed (`seed-stadium.js`); form organizer belum membuat denah kursi.

## Tema tampilan
Web punya mode gelap (bawaan) dan mode terang. Tombol matahari/bulan ada di bilah atas, pilihan tersimpan di browser. Gayanya kaca buram halus dengan garis tipis dan satu aksen koral #FF6F59. Stadion 3D ikut tema: siang di mode terang, malam di mode gelap, lengkap dengan penonton di kursi terjual. Di beranda, stadion bisa digeser, disorot per blok, dan diklik untuk langsung memilih kursi. Huruf: Barlow Condensed (judul), Hanken Grotesk (teks), Caveat (catatan tulisan tangan), semua dipasang lewat npm. Mode terang dan kaca buram hanya untuk web; aplikasi Flutter, email, PDF tiket, dan landing.html masih memakai tema gelap koral.

## Tarik dana
Pengajuan penarikan penyelenggara tersimpan di database dan saldonya dihitung di server, sehingga muncul di dasbor Admin untuk disetujui.

## Aplikasi mobile (Flutter)
Folder `codingan/mobile`. Jalankan `flutter pub get`, `flutter analyze`, lalu `flutter run`. Beranda pengunjung dan dasbor organizer sudah mengambil data asli dari backend (tiket, saldo, katalog event, analitik). Alamat backend diatur di `lib/constants/api_constants.dart` (ADB reverse atau IP Wi-Fi laptop). Kursi stadion 3D dibeli lewat web.

## Aturan yang berlaku di sistem
- Beli tiket: wajib centang persetujuan, akun harus punya NIK, usia minimal dicek dari NIK, batas tiket per akun. Di gerbang tampil NIK tersamar untuk dicocokkan dengan KTP.
- Paket organizer: berlaku 30 hari, diperpanjang manual, perpanjang menambah masa aktif, naik paket bayar selisih sisa hari, turun paket setelah masa habis, lewat masa kembali Gratis.
- Buat event: poster diunggah dari galeri (maks 5 MB), link Google Maps venue opsional. Peta butuh internet.

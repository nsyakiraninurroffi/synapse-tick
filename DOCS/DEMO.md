# Skenario demo (sekitar 7 menit)

**Persiapan.** Jalankan `npm run db:reset` di `codingan/backend/`, lalu API dan web. Siapkan jendela browser biasa dan beberapa jendela privat (atau profil berbeda), karena satu jendela hanya bisa satu akun.

| No | Akun | Lakukan | Yang ditunjukkan |
| --- | --- | --- | --- |
| 1 | Tanpa login | Buka halaman depan, buka Langit Senja Festival | Katalog, hitung mundur gerbang, Early Bird sudah habis |
| 2 | Pembeli | Pilih VIP, 2 tiket, promo `SENJA10`, pesan, bayar | Nama per tiket, potongan harga, tiket ditahan 10 menit |
| 3 | Pembeli | Buka tiket VIP | QR berganti tiap 30 detik. Tekan "Salin kode (khusus demo)" |
| 4 | Petugas gate | Tempel kode, periksa, lalu periksa lagi | "Silakan masuk", kemudian "Sudah dipakai". Layar pembeli ikut berubah |
| 5 | Pembeli | Saldo, "Tampilkan QR bayar", salin kode | Kode bayar 90 detik, sekali pakai |
| 6 | Kasir booth | Pilih menu, tempel kode | Saldo pembeli langsung berkurang |
| 7 | Pembeli | Event "Malam Cakrawala", Pilih kursi. Putar stadion, klik blok 2xx, klik satu kursi, lalu "Pilih kursi ini", pilih satu lagi, Lanjut, Pesan | Pemandangan dari kursi, kursi terjual berwarna gelap, harga per tingkat, nomor kursi di tiket |
| 7b | Pembeli | Event "Pagi Berisik", masuk antrean | Ruang antrean war tiket |
| 8 | Pembeli | Transfer satu tiket ke `teman@demo.com` | QR lama mati |
| 9 | Organizer | Ringkasan Langit Senja, lalu buat event baru dan tayangkan | Analitik penjualan dan gate |
| 10 | Organizer lalu Admin | Ajukan pencairan, setujui | Alur uang dari ujung ke ujung |

Dengan HP sebagai pemindai, arahkan kamera aplikasi staf ke QR di layar laptop. Tombol salin kode tidak diperlukan.

**Kalau ada yang macet:** muat ulang halaman. Bila data sudah berantakan, `npm run db:reset` mengembalikan semuanya.

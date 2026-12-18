# SynapseTick Staf (Flutter)

Aplikasi untuk petugas gerbang, organizer, dan kasir booth.

```bash
flutter pub get
flutter run                                                  # emulator Android
flutter run --dart-define=API_URL=http://192.168.1.10:3001/api   # HP asli, ganti dengan IP laptop
flutter test
```

Alamat server juga bisa diubah dari layar masuk.

## Gerbang

1. Masuk sebagai petugas, pilih event, lalu tekan **Unduh data offline** selagi ada internet.
2. Saat sinyal hilang, pemindaian tetap jalan memakai data unduhan.
3. Begitu online, tekan **Kirim pemindaian offline**. Server menolak tiket yang ternyata sudah masuk lewat gerbang lain.

Batasan: dua perangkat yang sama-sama offline bisa meloloskan tiket yang sama. Pakai satu perangkat per jalur untuk satu kategori tiket, atau jaga koneksi di gerbang.

## Booth

Pembayaran selalu butuh internet. Untuk gelang, ketik atau tempel nomor gelang (pembacaan chip NFC belum ada).

## Produksi

Pakai API `https`, lalu hapus `android:usesCleartextTraffic="true"` di `android/app/src/main/AndroidManifest.xml`.

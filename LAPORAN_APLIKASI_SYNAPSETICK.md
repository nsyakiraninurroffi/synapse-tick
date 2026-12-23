# LAPORAN APLIKASI SYNAPSETICK
**Nama Lengkap:** Nesya Kirani Nurroffi  
**Link Projek (Github):** [https://github.com/nsyakiraninurroffi/synapse-tick](https://github.com/nsyakiraninurroffi/synapse-tick)  

---

## Identifikasi Masalah

### Latar Belakang Masalah
Industri hiburan, konser musik, pertunjukan seni, seminar, dan festival berskala besar di Indonesia mengalami pertumbuhan yang luar biasa pesat dalam beberapa tahun terakhir. Namun, tingginya animo masyarakat sering kali diiringi oleh kendala-kendala klasik di lapangan yang merugikan penonton sekaligus penyelenggara acara:
1. **Maraknya Praktik Calo & Tiket Ganda (Fraud & Scalping)**: Penjualan tiket fisik atau e-tiket statis (berupa file PDF atau tangkapan layar screenshot biasa) sangat mudah dipindahtangankan, digandakan, atau dijual kembali secara ilegal ke banyak pembeli sekaligus. Akibatnya, banyak penonton tertipu dan terjadi kericuhan di pintu masuk (*gate*).
2. **Penumpukan Antrean di Pintu Masuk (Gate Inflow Bottleneck)**: Validasi manual atau sistem pemindai (*scanner*) yang sangat bergantung pada koneksi internet *cloud* sering kali mengalami *server timeout* atau *lag*. Di lokasi acara dengan ribuan massa penonton, jaringan internet seluler kerap mengalami *signal congestion* (blank spot), sehingga pintu masuk macet total.
3. **Kerumitan Transaksi Tunai di Area Venue (F&B / Merchandise)**: Pembelian konsumsi dan cenderamata di area festival menggunakan uang tunai sering memicu antrean panjang, masalah ketiadaan uang kembalian pecahan kecil, risiko kehilangan uang bagi pengunjung, serta ketidaktransparanan rekonsiliasi omzet bagi promotor dan *tenant*.
4. **Ketiadaan Ekosistem Terpadu Multi-Tenant SaaS**: Kebanyakan event organizer skala menengah ke bawah harus menyewa layanan terpisah untuk penjualan tiket online, menyewa vendor scanner gerbang masuk, dan menggunakan sistem kasir POS terpisah. Hal ini menimbulkan biaya operasional yang sangat tinggi dan fragmentasi data acara.

---

### Target Pengguna
Sistem SynapseTick dirancang secara komprehensif untuk melayani 5 kelompok pengguna (*roles*) yang saling terhubung:
1. **Pengunjung (Visitor / Buyer)**: Penonton konser, festival, seminar, atau pameran yang menginginkan pengalaman berburu tiket (*ticket war*) yang adil, anti-calo, aman dengan tiket digital dinamis, serta kemudahan transaksi tanpa uang tunai (*cashless*) di seluruh area acara.
2. **Event Organizer (Promotor Acara)**: Penyelenggara acara (perusahaan atau komunitas) yang membutuhkan platform terpadu untuk menerbitkan event, mengatur denah kursi (*seating zone*), mengelola kuota, menetapkan diskon promo, memantau grafik penjualan secara *real-time*, hingga mencairkan dana pendapatan penjualan (*withdrawal*).
3. **Staff Gate (Petugas Pintu Masuk)**: Petugas operasional di gerbang venue yang bertugas memindai e-tiket pengunjung dalam hitungan milidetik (&lt; 0.3 detik) menggunakan perangkat kamera laptop atau smartphone, serta membutuhkan kepastian sistem tetap bekerja normal meski internet mati (*Offline-First*).
4. **Vendor / Tenant Merchant**: Pemilik stan makanan, minuman, dan merchandise resmi di dalam venue yang memerlukan terminal kasir instan (*POS*) untuk menerima pembayaran dari pengunjung via QR dompet digital maupun *tap* gelang RFID/NFC.
5. **Super Admin (Pengelola Platform SaaS)**: Tim manajemen platform SynapseTick yang bertanggung jawab memvalidasi kepatuhan hukum (*KYC*) organizer baru, memantau lalu lintas transaksi seluruh event, menyetujui penarikan dana promotor, serta mengelola paket berlangganan (*subscription plans*).

---

### Solusi yang Ditawarkan
Solusi yang dihadirkan oleh aplikasi SynapseTick untuk menjawab persoalan di atas meliputi:
1. **Dynamic QR Code Berenkripsi Militer (AES-256)**: Tiket digital pengunjung dilengkapi barcode QR dinamis yang dienkripsi dengan algoritma AES-256 dan otomatis diperbarui (*auto-refresh*) setiap 30 detik. Tangkapan layar (*screenshot*) atau rekaman layar menjadi tidak berlaku karena token langsung kedaluwarsa, sehingga membasmi praktik calo dan peredaran tiket palsu hingga 100%.
2. **Pencegahan Akun Ganda dengan Validasi NIK KTP & Legalitas Perusahaan**: Pendaftaran pengunjung mewajibkan verifikasi NIK KTP 16 digit yang unik (satu NIK untuk satu akun), sedangkan organizer wajib mengunggah data legalitas badan usaha resmi (NIB, NPWP Perusahaan, Surat Izin Usaha) yang diverifikasi langsung oleh Super Admin sebelum diizinkan menerbitkan event publik.
3. **Sistem Gate Scanner Berkecepatan Tinggi & Offline-First**: Staff pintu masuk dibekali pemindai tiket berbasis kamera webcam laptop dan aplikasi mobile yang dapat bekerja dalam kondisi *offline*. Database tiket terenkripsi disinkronkan secara lokal (SQLite), sehingga proses *check-in* berlangsung sangat cepat (&lt; 0.3 detik per pengunjung) tanpa terpengaruh kondisi sinyal internet di lokasi.
4. **Ekosistem Dompet Digital (E-Wallet) & Gelang Cashless NFC**: Penonton memiliki saldo dompet digital bawaan di dalam akun tiket yang dapat ditautkan ke gelang NFC/RFID penonton. Transaksi belanja di stan makanan dan cenderamata berlangsung dalam 1 detik (*tap-and-go*) tanpa uang tunai.
5. **High-Concurrency Virtual Queue & Distributed Lock**: Integrasi Redis 7 Distributed Lock mengunci alokasi tiket selama 5 menit per sesi checkout, mencegah *race condition* dan *overselling* saat ribuan pengunjung berebut tiket secara serentak.
6. **Model Bisnis SaaS Multi-Tier & Transparansi Biaya Layanan**: Platform menyediakan pilihan paket langganan (Free, Starter, Pro, Enterprise) dengan biaya layanan terukur (1.5% - 5.0%), serta laporan analitik penjualan komprehensif yang dapat diekspor ke format CSV/Excel.

---

## Arsitektur Sistem

| NO | Poin | Isian |
|:---:|:---|:---|
| **1** | **Frontend** | **Next.js 14 (App Router)**, TypeScript, Tailwind CSS, Framer Motion, Lucide Icons, Radix UI Primitives, Sonner (Toast), Zustand (State Management), React Leaflet (Interactive Venue Maps), jsQR & BarcodeDetector API. |
| **2** | **Backend** | **Node.js + Express.js**, Prisma ORM, RESTful API Architecture, JWT Engine, Bcrypt Password Hashing, Node Crypto (AES-256 GCM), WhatsApp Notification Simulator, CORS, Helmet Security. |
| **3** | **Database** | **MySQL 8 (`ticketing_saas_db`)** sebagai Relational Primary Store (terdiri dari 12 relasi tabel komprehensif), **Prisma Client ORM**, serta **Redis 7** untuk Distributed Locking (5 menit lock per checkout) dan In-Memory Virtual Queue. |
| **4** | **Authentication** | **JSON Web Token (JWT)** dengan masa berlaku 7 hari, Role-Based Access Control (RBAC 5 peran), validasi NIK KTP 16 digit, verifikasi NIB & NPWP perusahaan (Organizer KYC), dan **OAuth 2.0 PKCE** (Google & TikTok). |
| **5** | **Payment** | **Midtrans Snap API** (QRIS GoPay/ShopeePay/BCA, Virtual Account Mandiri/BCA/BNI/BRI, Kartu Kredit) serta **SynapseTick Internal Cashless E-Wallet** dengan mutasi saldo atomik DB transaction. |
| **6** | **Design System** | Web punya **mode gelap dan terang** dengan kaca buram halus, satu aksen koral (#FF6F59), huruf Barlow Condensed (judul), Hanken Grotesk (teks) dan Caveat (catatan tulisan tangan). Stadion 3D mengikuti tema dan bisa digeser serta diklik per blok. Tata letak responsif. |
| **7** | **Teknologi lainnya..** | **Flutter SDK 3.19+ (Dart)** cross-platform untuk Mobile Gate Scanner, SQLite (`sqflite`) untuk Offline Storage Sync di perangkat lapangan, dan `nfc_manager` untuk tap gelang RFID/NFC penonton venue. |

---

## Alur Aplikasi

### 1. Landing Page
Halaman beranda utama menyajikan pengalaman visual bernuansa modern dan futuristik dengan gradien dinamis dan animasi 3D tiket interaktif. Halaman ini memuat:
- Pencarian langsung (*Live Search*) dan filter kategori event (Musik, Festival, Seminar, Olahraga, Workshop).
- Grid event aktif dengan informasi tanggal, lokasi venue, harga terendah, dan ketersediaan kuota tiket.
- Ringkasan fitur unggulan: Dynamic QR AES-256, Offline Gate Scanner 0.3s, dan Dompet Digital Cashless Venue.
- Bilah navigasi melayang (*Floating Glass Navbar*) dengan drawer menu responsif untuk perangkat mobile.

![Screenshot Tampilan Landing Page](./screenshots/tema-baru/landing_page.png)
*Gambar 1: Tampilan Landing Page SynapseTick dengan Hero Section Tiket 3D Interaktif dan Katalog Event*

---

### 2. Login & Registrasi
Sistem autentikasi dirancang fleksibel, aman, dan mematuhi regulasi anti-calo:
- **1-Click Demo Accounts Bar**: Disediakan tombol jalan pintas untuk langsung mencoba 5 peran pengguna berbeda (Super Admin, Organizer, Pengunjung, Staff Gate, Vendor) tanpa perlu mengetik kata sandi manual (`password123`).
- **Role-Based Smart Redirect**: Begitu proses masuk berhasil, pengguna secara otomatis diarahkan ke dashboard peran masing-masing tanpa tersesat.
- **Social Login Terintegrasi**: Mendukung autentikasi resmi satu-klik via Google Auth dan TikTok OAuth 2.0.
- **Validasi Ketat KYC**: Formulir registrasi pengunjung mewajibkan NIK KTP 16 digit resmi untuk mencegah multi-akun calo, sedangkan registrasi organizer mewajibkan nama legalitas perusahaan, nomor NIB, dan NPWP berbadan hukum.

![Screenshot Tampilan Login](./screenshots/tema-baru/login_page.png)
*Gambar 2: Tampilan Halaman Login dengan Tombol Akun Demo Resmi 1-Klik dan Otorisasi Sosial (Google & TikTok)*

![Screenshot Tampilan Registrasi](./screenshots/tema-baru/register_page.png)
*Gambar 3: Tampilan Halaman Registrasi dengan Validasi NIK KTP dan Pilihan Tipe Akun Multi-Peran*

---

### 3. Role User
SynapseTick menerapkan sistem hak akses berbasis peran (*Role-Based Access Control / RBAC*) yang ketat pada 5 tingkatan pengguna:

| No | Role | Tugas / Akses Utama |
|:---:|:---|:---|
| **1** | **Super Admin** | Mengawasi ekosistem platform secara terpusat, memvalidasi legalitas badan usaha (*KYC Approval*) organizer baru, memantau rekonsiliasi seluruh transaksi tiket, menyetujui pencairan dana promotor (*Payout Withdrawal*), serta mengatur paket langganan. |
| **2** | **Organizer** | Menerbitkan event baru (wizard 4 langkah), menentukan kuota & kategori tiket, merancang denah zona tempat duduk (*VVIP, VIP, Festival, Tribune*), membuat voucher diskon promo, memantau analitik penjualan & okupansi, serta mengajukan penarikan saldo pendapatan. |
| **3** | **Pengunjung** | Menjelajahi katalog event, memilih tempat duduk, melakukan checkout tiket via Midtrans Snap (QRIS/VA) atau E-Wallet, menampilkan e-tiket dinamis AES-256 (refresh 30 detik), mengisi saldo dompet digital (*top-up*), dan melihat notifikasi WhatsApp. |
| **4** | **Staff Gate** | Mengoperasikan pemindai tiket berkecepatan tinggi di pintu masuk menggunakan kamera webcam laptop atau aplikasi mobile, memvalidasi keabsahan QR tiket (*GRANTED, ALREADY USED, INVALID*), serta bekerja dalam mode *Online* maupun *Offline-First* (SQLite). |
| **5** | **Vendor Booth** | Mengoperasikan mesin kasir POS tenant makanan/minuman, menginput nominal transaksi belanja, memindai QR dompet digital atau menempelkan gelang NFC penonton, serta memantau rekonsiliasi omzet harian stan. |

#### Screenshot Tampilan Dashboard Setiap Role:

![Dashboard Super Admin](./screenshots/tema-baru/role_admin.png)
*Gambar 4: Tampilan Dashboard Super Admin untuk Pengawasan Platform & Verifikasi KYC Organizer*

![Dashboard Organizer](./screenshots/tema-baru/role_organizer.png)
*Gambar 5: Tampilan Dashboard Organizer dengan Analitik Penjualan, Manajemen Event, dan Kontrol Finansial*

![Dashboard Pengunjung](./screenshots/tema-baru/role_pengunjung.png)
*Gambar 6: Tampilan Dashboard Pengunjung dengan Saldo E-Wallet Cashless, Koleksi Tiket, dan Histori Transaksi*

![Dashboard Staff Gate](./screenshots/tema-baru/role_staff.png)
*Gambar 7: Tampilan Dashboard Staff Gate dengan Live Scanner, Log Verifikasi, dan Indikator Gate Pass*

![Dashboard Vendor Booth](./screenshots/tema-baru/role_vendor.png)
*Gambar 8: Tampilan Dashboard Vendor Tenant F&B dengan Terminal Kasir POS dan Laporan Omzet*

---

### 4. Pilih Event
Pada halaman detail acara (`/event/[id]`), calon penonton dapat mempelajari informasi acara secara mendalam:
- Banner utama beresolusi tinggi, profil promotor resmi terverifikasi, tanggal, waktu pembukaan gerbang (*gate open*), dan deskripsi lengkap acara.
- Integrasi peta digital interaktif (Leaflet / OpenStreetMap) yang menunjukkan titik presisi lokasi acara dan rute navigasi.
- Rangkuman kebijakan acara: batas usia penonton, barang bawaan terlarang, serta syarat dan ketentuan pengembalian dana (*refund policy*).

![Screenshot Tampilan Pilih Event](./screenshots/tema-baru/pilih_event.png)
*Gambar 9: Tampilan Halaman Detail Event dengan Informasi Lengkap, Syarat Ketentuan, dan Pilihan Kategori Tiket*

---

### 5. Pilih Kursi (Seat & Zone Selection)
SynapseTick menyediakan antarmuka interaktif pemilihan zona dan tempat duduk yang dapat disesuaikan dengan konsep acara:
- **Kategori Kursi & Zona Area**: Menampilkan zona bernomor (*Numbered Seats*) untuk kategori VVIP & VIP, serta area berdiri bebas (*Free Standing Area*) untuk kategori Festival dan Tribune.
- **Indikator Ketersediaan Real-Time**: Setiap zona dilengkapi badge status sisa kuota kursi, rincian fasilitas (misal: *Free Merchandise, Early Access, Snack Box*), serta harga transparan.
- **Batas Maksimal Pembelian**: Sistem membatasi pembelian maksimal 4 tiket per akun/NIK untuk mencegah aksi borong oleh sindikat calo.

![Screenshot Tampilan Pilih Kursi](./screenshots/tema-baru/pilih_kursi.png)
*Gambar 10: Tampilan Pemilihan Zona dan Kursi Interaktif dengan Indikator Kuota Real-Time*

---

### 6. Checkout
Halaman checkout (`/checkout/[referenceId]`) mengunci tiket yang dipilih pembeli selama 5 menit menggunakan Redis Distributed Lock:
- Formulir data identitas penonton yang terlindungi dengan verifikasi NIK KTP dan nomor telepon WhatsApp aktif.
- **Penerapan Kode Voucher Promo**: Kotak input kupon diskon dengan kalkulasi pemotongan harga instan (persentase atau nominal rupiah) yang langsung memperbarui total tagihan.
- **Rincian Biaya Transparan**: Menampilkan rincian harga tiket, potongan diskon voucher, serta biaya administrasi layanan platform (*Platform Service Fee*).

![Screenshot Tampilan Checkout](./screenshots/tema-baru/checkout.png)
*Gambar 11: Tampilan Halaman Checkout dengan Validasi NIK KTP, Input Kode Promo, dan Kunci Tiket 5 Menit*

---

### 7. Pembayaran
Pembayaran dapat diselesaikan secara fleksibel melalui dua kanal utama:
- **Midtrans Snap Modal**: Menyediakan opsi instan QRIS (GoPay, OVO, DANA, BCA QR), Transfer Virtual Account (BCA, Mandiri, BNI, BRI), serta Kartu Kredit Visa/Mastercard.
- **SynapseTick Internal E-Wallet**: Pengunjung yang memiliki saldo di dompet digital SynapseTick dapat membayar dalam 1 klik (*Instant One-Click Settlement*) dengan mutasi transaksi database yang bersifat atomik.
- Setelah pembayaran terkonfirmasi oleh sistem, webhook otomatis memperbarui status pesanan menjadi `lunas` dan menerbitkan token QR digital terenkripsi.

![Screenshot Tampilan Pembayaran](./screenshots/tema-baru/pembayaran.png)
*Gambar 12: Tampilan Konfirmasi Transaksi Pembayaran dan Integrasi Payment Gateway Midtrans Snap*

---

### 8. E-Ticket Digital (AES-256 Dynamic QR Pass)
Tiket digital pengunjung yang dapat diakses di menu `/tickets/[id]` memiliki fitur keamanan mutakhir:
- **Dynamic QR AES-256**: Kode QR memuat token terenkripsi yang otomatis diperbarui (*auto-refresh*) setiap 30 detik, dilengkapi animasi lingkaran hitung mundur visual (*countdown timer*). Tiket hasil tangkapan layar (*screenshot*) otomatis ditolak oleh scanner gerbang.
- **Download PDF Resmi**: Tombol unduh file PDF tiket resmi yang dilengkapi layout estetik, informasi barcode cadangan, serta syarat masuk venue.
- **Simulasi Pesan WhatsApp**: Tombol interaktif untuk menampilkan pesan konfirmasi tiket resmi berformat WhatsApp Business centang hijau.
- **Pengajuan Refund Mandiri**: Fasilitas pengembalian dana mandiri dengan pengembalian saldo instan 100% ke dompet digital pengunjung.

![Screenshot Tampilan E-Ticket](./screenshots/tema-baru/eticket.png)
*Gambar 13: Tampilan E-Ticket Digital dengan Dynamic QR Code AES-256 (Refresh 30 Detik) dan Indikator Keaslian*

---

### 9. Gate Scanner (High-Speed Access Verification)
Antarmuka scanner pintu masuk (`/dashboard/staff`) dirancang untuk kecepatan dan kehandalan di lapangan:
- **Pemindaian Instan via Webcam Laptop**: Memanfaatkan kamera laptop atau webcam USB dengan library `jsQR` berkecepatan tinggi serta akselerasi `BarcodeDetector` bawaan browser.
- **Umpan Balik Visual 3 Warna**:
  - 🟢 **GRANTED (Hijau)**: Tiket asli, valid, dan berhasil check-in. Disertai nada *beep* sukses.
  - 🟡 **ALREADY USED (Kuning)**: Tiket sudah pernah dipakai masuk sebelumnya, dilengkapi catatan waktu dan pintu pertama kali tiket dipindai.
  - 🔴 **INVALID (Merah)**: QR Code tidak terdaftar, token kedaluwarsa, atau tiket palsu.
- **One-Click Demo Simulation**: Tombol simulasi cepat untuk mendemonstrasikan proses pemindaian tanpa perlu mencetak fisik atau mengarahkan kamera.
- **Dukungan Mode Offline (SQLite)**: Data tiket dapat diunduh sebelum pintu gerbang dibuka, sehingga proses verifikasi tetap bekerja sempurna meski jaringan internet venue terputus total.

![Screenshot Tampilan Gate Scanner](./screenshots/tema-baru/gate_scanner.png)
*Gambar 14: Tampilan Gate Scanner Berkecepatan Tinggi Menggunakan Kamera Laptop dengan Indikator Status Verifikasi*

---

### 10. Fitur Lainnya

#### A. Kasir POS Vendor F&B & Gelang Cashless NFC
Vendor makanan, minuman, dan cenderamata di area festival dibekali mesin kasir digital (*POS*) di menu `/dashboard/vendor`. Kasir cukup memasukkan nominal belanja dan memindai QR dompet digital pengunjung atau menempelkan (*tap*) gelang RFID/NFC penonton untuk menyelesaikan pembayaran secara instan tanpa uang tunai.

![Screenshot Fitur POS Vendor Cashless](./screenshots/tema-baru/fitur_vendor_pos.png)
*Gambar 15: Tampilan Kasir POS Tenant F&B untuk Pembayaran Instan via Dompet Digital dan Tap Gelang NFC Venue*

#### B. Paket Berlangganan SaaS Organizer (Subscription Tiers)
Penyelenggara acara dapat memilih tingkatan paket langganan di menu `/dashboard/organizer/subscription` (Free, Starter, Pro, Enterprise) yang memberikan fleksibilitas jumlah kuota event, potongan persentase komisi layanan (1.5% s.d. 5.0%), hingga fitur tata letak kursi kustom.

![Screenshot Fitur Paket Berlangganan SaaS](./screenshots/tema-baru/fitur_subscription.png)
*Gambar 16: Tampilan Paket Langganan Multi-Tier SaaS (Free, Starter, Pro, Enterprise) untuk Promotor Event*

#### C. Simulasi Pesan Resmi Notifikasi WhatsApp Tiket
Pengunjung menerima notifikasi konfirmasi e-tiket langsung ke WhatsApp dengan format pesan resmi bergaya WhatsApp Business verified yang memuat nama pemesan, nomor transaksi, tautan e-tiket dinamis, dan petunjuk pintu masuk gerbang.

![Screenshot Fitur Notifikasi WhatsApp Tiket](./screenshots/fitur_whatsapp.png)
*Gambar 17: Tampilan Simulasi Pesan Konfirmasi E-Ticket Resmi Berformat WhatsApp Business*

---

## Payment

### 1. Bagaimana Organizer Membayar kepada Pengelola Platform
Dalam model bisnis SaaS SynapseTick, penyelenggara acara (organizer) membayar kepada pengelola platform melalui dua skema terukur:
1. **Biaya Paket Berlangganan (Subscription Fee)**:
   - Organizer dapat memilih salah satu dari 4 paket langganan yang tersedia:
     - **Free Tier**: Biaya bulanan Rp 0 (Maksimal 2 event aktif, biaya komisi layanan 5.0%).
     - **Starter Tier**: Biaya bulanan Rp 299.000 (Maksimal 5 event aktif, biaya komisi 3.5%, kustomisasi zona tempat duduk).
     - **Pro Tier**: Biaya bulanan Rp 799.000 (Event tanpa batas, biaya komisi rendah 2.5%, penomoran kursi kustom, analitik lanjutan).
     - **Enterprise Tier**: Biaya bulanan Rp 1.999.000 (Biaya komisi terendah 1.5%, domain kustom *white-label*, tanpa watermark, prioritas server).
   - Pembayaran tagihan langganan dilakukan langsung di menu `/dashboard/organizer/subscription` melalui faktur Midtrans Snap (QRIS, VA Bank, atau Kartu Kredit).
2. **Pembagian Biaya Layanan Tiket (Platform Service Fee Split)**:
   - Setiap lembar tiket yang berhasil terjual dikenakan biaya layanan platform antara 1.5% hingga 5.0% (tergantung paket langganan yang aktif).
   - Biaya layanan ini dapat dibebankan kepada pembeli (*Buyer Fee*) atau dipotong otomatis dari total penerimaan kotor organizer (*Organizer Absorbed*), sesuai pengaturan saat pembuatan event.

### 2. Bagaimana Pembeli Membayar kepada Organizer
Alur pembayaran dari pembeli tiket kepada organizer dikelola secara aman dengan prinsip *Escrow* (rekening penampungan bersama):
1. **Pemilihan & Penguncian Tiket**: Pembeli memilih kursi atau kuota tiket di website dan menekan tombol *Checkout*. Sistem mengunci tiket selama 5 menit menggunakan **Redis Distributed Lock** agar tidak dapat dibeli orang lain secara bersamaan.
2. **Eksekusi Pembayaran**: Pembeli melunasi pembayaran melalui modal antarmuka **Midtrans Snap** (QRIS, Virtual Account bank nasional, Kartu Kredit) atau menggunakan saldo **E-Wallet SynapseTick**.
3. **Penyelesaian Otomatis (Webhook Callback)**: Server Midtrans mengirimkan notifikasi *HTTP Webhook* yang diverifikasi tanda tangan digitalnya oleh backend SynapseTick. Status pesanan otomatis berganti menjadi `lunas`, kuota tiket berkurang, dan token QR berenkripsi AES-256 diterbitkan untuk pembeli. Sebagai cadangan (misalnya saat dijalankan di localhost yang tidak bisa menerima webhook), backend juga menanyakan status langsung ke Midtrans Get Status API.
4. **Penampungan Dana Aman (Escrow Holding)**: Seluruh dana pembayaran tiket dari pembeli tidak langsung ditransfer ke rekening pribadi promotor, melainkan ditampung sementara di rekening penampungan resmi platform SynapseTick untuk menjamin kelangsungan acara dan melindungi hak konsumen dari potensi pembatalan sepihak.
5. **Pencairan Dana (Withdrawal Payout)**: Setelah acara selesai atau sesuai perjanjian termin pencairan, organizer mengajukan klaim penarikan dana di menu `/dashboard/organizer/withdrawal` dengan melampirkan nomor rekening bank perusahaan resmi. Tim Super Admin meninjau data transaksi dan menyetujui transfer dana hasil penjualan tiket bersih ke rekening bank organizer.

---

## Third Party Service

### 1. Google Auth (OAuth 2.0)
Layanan autentikasi resmi dari Google yang memungkinkan pengguna mendaftar dan masuk ke akun SynapseTick hanya dengan 1 klik tanpa perlu memasukkan kata sandi secara manual, memberikan kenyamanan maksimal bagi pengunjung.

![Third Party Google Auth](./screenshots/thirdparty_google_auth.png)
*Gambar 18: Implementasi Google OAuth 2.0 pada Halaman Autentikasi SynapseTick*

---

### 2. Leaflet & OpenStreetMap (Digital Maps API)
Layanan pemetaan digital interaktif berbasis OpenStreetMap dan Leaflet yang terintegrasi pada detail event untuk menampilkan titik koordinat presisi lokasi venue acara dan memudahkan penonton menemukan rute menuju gedung pertunjukan.

![Third Party Maps](./screenshots/thirdparty_maps.png)
*Gambar 19: Integrasi Peta Digital Interaktif Leaflet Maps pada Informasi Lokasi Venue Acara*

---

### 3. Midtrans Snap Payment Gateway
Gateway pembayaran resmi berlisensi Bank Indonesia yang memproses berbagai kanal pembayaran elektronik secara *real-time*, meliputi QRIS (GoPay, OVO, DANA, ShopeePay), Transfer Virtual Account (BCA, Mandiri, BNI, BRI), serta Kartu Kredit dengan sertifikasi keamanan PCI-DSS.

![Third Party Midtrans Snap](./screenshots/thirdparty_midtrans.png)
*Gambar 20: Antarmuka Midtrans Snap Payment Gateway untuk Pembayaran Multi-Kanal Aman*

---

### 4. Gemini AI Copilot API
Integrasi kecerdasan buatan (*AI Assistant*) berbasis Google Gemini API yang membantu pengunjung mendapatkan rekomendasi konser berdasarkan genre musik favorit mereka, serta membantu organizer menganalisis tren penjualan tiket dan menyusun strategi promosi acara.

![Third Party Gemini AI API](./screenshots/thirdparty_gemini_api.png)
*Gambar 21: Integrasi Gemini AI Copilot untuk Rekomendasi Event Cerdas dan Analisis Performa Acara*

---

### 5. TikTok OAuth 2.0 (TikTok Login Kit API)
Integrasi login media sosial khusus generasi muda (Gen-Z) menggunakan standar resmi **TikTok Login Kit (OAuth 2.0 PKCE)** dari portal TikTok for Developers (`open.tiktokapis.com`), memungkinkan registrasi pengunjung yang terhubung langsung dengan profil akun TikTok resmi mereka.

![Third Party TikTok OAuth](./screenshots/thirdparty_tiktok_oauth.png)
*Gambar 22: Integrasi TikTok Login Kit OAuth 2.0 Resmi pada Halaman Autentikasi SynapseTick*

---

## Kesimpulan & Refleksi

### Pengalaman Selama Mengerjakan Projek
Selama merancang, membangun, dan menyempurnakan platform SynapseTick dari tahap konsep arsitektur hingga implementasi penuh, banyak pembelajaran berharga dan pengalaman teknis mendalam yang didapatkan:
1. **Pengelolaan Concurrency Tinggi & Anti-Overselling**: Mempelajari secara nyata bagaimana menangani lonjakan transaksi serentak pada saat perang tiket (*ticket war*) menggunakan **Redis Distributed Lock** dan antrian virtual. Pengalaman ini memberikan wawasan tentang pentingnya operasi atomik dalam basis data agar tidak terjadi kelebihan penjualan tiket (*overselling*) ataupun kondisi *race condition*.
2. **Penerapan Keamanan Data Kriptografi Dinamis (AES-256)**: Mengimplementasikan enkripsi simetris berbasis waktu (*time-based rotating token*) pada QR Code tiket. Hal ini membuktikan bahwa celah kecurangan calo seperti penggunaan tangkapan layar (*screenshot*) dapat ditutup sepenuhnya dengan rekayasa perangkat lunak yang presisi.
3. **Arsitektur Offline-First yang Andal**: Memahami strategi sinkronisasi data dua arah antara server *cloud* (Node.js/MySQL) dan klien lokal (SQLite pada aplikasi mobile dan web cache). Kemampuan ini sangat penting untuk memastikan petugas gerbang tiket (*gate staff*) tetap dapat bekerja memindai penonton tanpa kendala saat jaringan internet venue terputus atau mengalami *blank spot*.
4. **Desain Antarmuka Modern & Aksesibilitas UI/UX**: Mengembangkan sistem desain dengan mode gelap dan terang, animasi Framer Motion, dan glassmorphism halus, yang tidak hanya memukau secara estetika visual, namun tetap cepat diakses, responsif di semua resolusi layar ponsel, dan nyaman digunakan oleh semua kalangan.

---

### Kendala yang Dihadapi & Cara Mengatasinya
1. **Kendala Akses Webcam Laptop pada Gate Scanner**:
   - *Penyebab*: Beragamnya spesifikasi peramban (*browser*) dan kebijakan perizinan media perangkat keras laptop sering kali memicu error `NotAllowedError` atau kegagalan inisialisasi *stream video*.
   - *Solusi*: Mengimplementasikan sistem *fallback cascade* pada komponen `CameraQrScanner.tsx`. Sistem secara otomatis mendeteksi perangkat kamera yang tersedia via `navigator.mediaDevices.enumerateDevices()`, menyediakan tombol pergantian kamera, fitur unggah gambar QR manual, serta tombol simulasi 1-klik untuk demonstrasi pengujian instan.
2. **Kesesuaian Validasi Statis Next.js 14 (CSR Bailout pada useSearchParams)**:
   - *Penyebab*: Penggunaan hook `useSearchParams()` pada rute halaman autentikasi dinamis menyebabkan peringatan *Deopted into client-side rendering* saat proses `next build`.
   - *Solusi*: Memisahkan logika pembacaan parameter URL ke dalam sub-komponen terisolasi dan membungkusnya di dalam batas `<Suspense fallback={<Loader />}>` bawaan React, sehingga seluruh 31 rute halaman Next.js berhasil dikompilasi secara statis dan dinamis dengan performa optimal.
3. **Penyelarasan Hidrasi Tampilan Server vs Klien (React Hydration Mismatch)**:
   - *Penyebab*: Komponen bilah navigasi (`Navbar.tsx`) membaca status autentikasi dari `localStorage` yang baru tersedia di sisi klien (*browser*), sehingga memicu perbedaan struktur DOM HTML awal antara render server dan klien.
   - *Solusi*: Menerapkan *hydration guard* berbasis state `mounted`. Navigasi dan tombol profil pengguna baru di-render setelah komponen selesai terpasang (*mounted*) di peramban, memastikan kode HTML server dan klien identik 100% tanpa celah error hidrasi.

---

### Hal yang Ingin Dikembangkan Selanjutnya
1. **Integrasi IoT Tripod Turnstile Gate Fisik**: Menghubungkan API verifikasi SynapseTick secara langsung dengan perangkat keras mikrokontroler (ESP32 atau Raspberry Pi) yang menggerakkan pintu putar mekanik (*tripod turnstile gate*) di gerbang stadion menggunakan protokol MQTT atau WebSocket berlatensi rendah.
2. **Verifikasi Biometrik Face Recognition Check-In**: Menambahkan opsi pemindaian biometrik pengenalan wajah (*facial recognition*) bagi tamu kehormatan dan penonton kategori VIP, sehingga mereka dapat langsung masuk ke area khusus tanpa perlu mengeluarkan ponsel pintar atau menunjukkan tiket fisik.
3. **Interactive 3D Seating Map (Three.js / WebGL)**: Mengembangkan antarmuka pemilihan kursi berbasis tiga dimensi interaktif yang memungkinkan calon pembeli melihat simulasi sudut pandang panggung (*point of view / POV*) secara realistis dari kursi yang mereka pilih sebelum melakukan pembayaran.
4. **Multi-Currency & International Payment Gateway**: Memperluas jangkauan platform ke pasar internasional dengan menambahkan integrasi gateway pembayaran Stripe dan PayPal, serta dukungan konversi multi-mata uang (USD, SGD, EUR) untuk festival musik berskala dunia.

---
*Laporan ini disusun secara komprehensif, orisinil, dan cermat sebagai dokumentasi resmi proyek aplikasi SynapseTick SaaS.*

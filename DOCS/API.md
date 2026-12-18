# API

Dasar: `/api`. Jawaban berhasil `{ "data": ... }`, gagal `{ "error": { "message": "..." } }`. Token dikirim lewat `Authorization: Bearer <token>`. Uang dalam rupiah bulat.

| Metode dan path | Peran | Guna |
| --- | --- | --- |
| `GET /meta` | publik | Mode pembayaran dan biaya layanan |
| `POST /auth/register`, `POST /auth/login`, `GET /auth/me` | publik | Akun |
| `GET /events`, `GET /events/:id` | publik | Katalog (`seated: true` bila memakai kursi bernomor) |
| `GET /events/:id/seats` | publik | Denah, jumlah kursi kosong per blok, dan daftar kursi terjual (`blok:baris:nomor`) |
| `POST /events/:id/queue` | pengunjung | Antrean |
| `POST /orders/quote`, `POST /orders` (`{typeId, holderNames}` untuk tiket biasa, `{eventId, seats:[{section,row,number}], holderNames}` untuk kursi bernomor), `GET /orders`, `GET /orders/:code` | pengunjung | Pesanan |
| `POST /orders/:code/pay`, `/sync`, `/cancel` | pengunjung | Pembayaran |
| `POST /payments/midtrans/notification` | Midtrans | Webhook bertanda tangan |
| `GET /tickets`, `GET /tickets/:id`, `GET /tickets/:id/code`, `POST /tickets/:id/transfer` | pengunjung | Tiket dan QR |
| `GET /wallet`, `GET /wallet/pay-code`, `POST /wallet/topups`, `PUT /wallet/wristband` | pengunjung | Saldo |
| `GET /gate/events`, `POST /gate/scan`, `GET /gate/events/:id/stats` | staff, organizer | Gerbang |
| `GET /gate/events/:id/manifest`, `POST /gate/sync` | staff, organizer | Mode offline |
| `GET /vendor/booths`, `POST /vendor/booths/:id/charge`, `/items`, `GET /vendor/booths/:id/sales` | vendor | Booth |
| `/organizer/events`, `/organizer/finance`, `/organizer/payouts` | organizer | Kelola event dan dana |
| `GET /admin/overview`, `POST /admin/payouts/:id` | admin | Platform |

Rincian isi permintaan ada di berkas `*.routes.js` pada `codingan/backend/src/modules/`, divalidasi dengan zod.

**Kursi bernomor.** Event dengan `layout` memakai tabel `Seat`; kolom `ticketId` unik sehingga basis data sendiri menolak penjualan ganda. Pesanan mengklaim kursi dengan `UPDATE ... WHERE ticketId IS NULL` dalam satu transaksi: bila satu kursi gagal, seluruh pesanan dibatalkan (409). Pesanan yang kedaluwarsa atau dibatalkan melepas kursinya.

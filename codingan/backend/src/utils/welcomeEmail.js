/**
 * Email selamat datang SynapseTick, dikirim sekali saat akun baru dibuat.
 * Desainnya berbentuk tiket: Deep Aubergine, Marigold, warna pastel, dan maskot Tika.
 * Memakai tabel dan style inline karena Gmail membuang CSS modern dan SVG.
 */
const path = require('path');
const nodemailer = require('nodemailer');

const AUBERGINE = '#3A0F34';
const MARIGOLD = '#EAAA00';
const LATAR = '#EFEAF2';
const PASTEL = ['#FDF1CE', '#FBE4EC', '#E9E4F8'];
const FONT = "'Hanken Grotesk','Segoe UI',Helvetica,Arial,sans-serif";
const JUDUL = "'Barlow Condensed','Arial Narrow','Segoe UI',Arial,sans-serif";

const siap = () => {
  const { GMAIL_USER: user, GMAIL_APP_PASSWORD: pass } = process.env;
  return Boolean(user && pass && user !== 'youremail@gmail.com');
};

// Alamat akun demo (@synapsetick.com) bukan milik kita, jadi tidak dikirimi.
const bisaDikirimi = (email) => Boolean(email) && !/@synapsetick\.(com|id)$/i.test(email);

const aman = (teks) => String(teks).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

const isiPeran = (role, web) => {
  if (role === 'organizer') {
    return {
      tombol: ['Buat acara pertamamu', `${web}/events/create`],
      langkah: [
        ['📝', 'Buat acara', 'Isi nama, tanggal, lokasi, dan kategori tiketnya.'],
        ['✨', 'Dibantu Gemini', 'Deskripsi acara bisa ditulis lewat satu tombol.'],
        ['📊', 'Pantau penjualan', 'Semua angkanya ada di dashboard organizer.'],
      ],
    };
  }
  if (role === 'vendor' || role === 'staff') {
    return {
      tombol: ['Masuk ke SynapseTick', `${web}/login`],
      langkah: [['👋', 'Akunmu sudah aktif', 'Masuk untuk membuka halaman kerjamu.']],
    };
  }
  return {
    tombol: ['Cari acara seru', `${web}/events`],
    langkah: [
      ['🪪', 'Lengkapi NIK', 'Cukup sekali, sebelum beli tiket pertamamu.'],
      ['🎟️', 'Pilih acaranya', 'Tentukan kategori atau kursi, lalu bayar.'],
      ['📱', 'Tunjukkan QR', 'E-tiketmu menunggu di menu Tiket Saya.'],
    ],
  };
};

// Sobekan tiket: dua setengah lingkaran di tepi, dihubungkan garis putus-putus.
const sobekan = `
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#FFFFFF;">
  <tr>
    <td width="14"><div style="width:14px;height:28px;background:${LATAR};border-radius:0 14px 14px 0;font-size:0;">&nbsp;</div></td>
    <td style="padding:0 8px;"><div style="border-top:2px dashed #CDBFD3;font-size:0;line-height:0;">&nbsp;</div></td>
    <td width="14"><div style="width:14px;height:28px;background:${LATAR};border-radius:14px 0 0 14px;font-size:0;">&nbsp;</div></td>
  </tr>
</table>`;

const susun = ({ nama, email, role }) => {
  const web = (process.env.FRONTEND_URL || 'http://localhost:3000').replace(/\/$/, '');
  const depan = String(nama || '').trim().split(/\s+/)[0] || 'kamu';
  const { tombol: [label, tautan], langkah } = isiPeran(role, web);
  const tanggal = new Intl.DateTimeFormat('id-ID', { dateStyle: 'long', timeZone: 'Asia/Jakarta' }).format(new Date());

  const kartu = langkah
    .map(
      ([ikon, judul, teks], i) => `
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin-bottom:10px;background:${PASTEL[i % PASTEL.length]};border-radius:18px;">
        <tr>
          <td width="66" align="center" style="padding:14px 0 14px 8px;"><div style="width:46px;height:46px;line-height:46px;border-radius:23px;background:#FFFFFF;font-size:22px;">${ikon}</div></td>
          <td style="padding:14px 16px 14px 8px;font:14px/1.5 ${FONT};color:#54425F;"><strong style="font-size:16px;color:${AUBERGINE};">${judul}</strong><br>${teks}</td>
        </tr>
      </table>`,
    )
    .join('');

  const html = `<!doctype html>
<html lang="id">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="light"></head>
<body style="margin:0;padding:0;background:${LATAR};">
<div style="display:none;max-height:0;overflow:hidden;">Yeay, akunmu sudah jadi! Tika sudah nungguin di dalam.</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${LATAR};">
<tr><td align="center" style="padding:28px 14px;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:520px;">
    <tr><td align="center" style="padding-bottom:16px;font:700 24px ${JUDUL};color:${AUBERGINE};">Synapse<span style="color:#C08A00;">Tick</span></td></tr>

    <tr><td style="background:${AUBERGINE};border-radius:28px 28px 0 0;font-size:0;line-height:0;">
      <img src="cid:tika" width="520" alt="Tika, maskot SynapseTick, melambaikan tangan" style="display:block;width:100%;height:auto;border:0;border-radius:28px 28px 0 0;">
    </td></tr>

    <tr><td align="center" style="background:#FFFFFF;padding:28px 30px 8px;">
      <div style="font:700 38px/1.1 ${JUDUL};color:${AUBERGINE};">Halo, ${aman(depan)}! 👋</div>
      <div style="margin-top:10px;font:16px/1.65 ${FONT};color:#54425F;">Yeay, akunmu sudah jadi. Aku <strong>Tika</strong>, teman nonton barumu di SynapseTick. Senang banget kamu gabung!</div>
    </td></tr>

    <tr><td style="background:#FFFFFF;">${sobekan}</td></tr>

    <tr><td style="background:#FFFFFF;padding:2px 30px 4px;">
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
        <tr>
          <td valign="top" style="font:13px/1.6 ${FONT};color:#8A7A91;">Tiket masuk atas nama<br><strong style="font-size:17px;color:${AUBERGINE};">${aman(nama)}</strong></td>
          <td valign="top" align="right" style="font:13px/1.6 ${FONT};color:#8A7A91;">Gabung sejak<br><strong style="font-size:17px;color:${AUBERGINE};">${tanggal}</strong></td>
        </tr>
      </table>
    </td></tr>

    <tr><td style="background:#FFFFFF;">${sobekan}</td></tr>

    <tr><td style="background:#FFFFFF;border-radius:0 0 28px 28px;padding:8px 24px 30px;">
      <div style="padding:0 6px 14px;font:700 22px ${JUDUL};color:${AUBERGINE};" align="center">Mulai dari sini, yuk</div>
      ${kartu}
      <table role="presentation" cellpadding="0" cellspacing="0" style="margin:18px auto 0;">
        <tr><td style="background:${MARIGOLD};border-radius:999px;">
          <a href="${tautan}" style="display:inline-block;padding:15px 38px;font:700 16px ${FONT};color:${AUBERGINE};text-decoration:none;">${label}</a>
        </td></tr>
      </table>
      <div align="center" style="margin-top:22px;font:15px/1.6 ${FONT};color:#54425F;">Sampai ketemu di depan panggung 💜<br><strong style="color:${AUBERGINE};">Tika</strong></div>
    </td></tr>

    <tr><td align="center" style="padding:20px 24px 0;font:12px/1.7 ${FONT};color:#76687E;">
      Email ini dikirim ke ${aman(email)} karena akun SynapseTick dibuat dengan alamat ini.<br>
      Bukan kamu? Abaikan saja email ini.<br>Proyek sekolah, pembayaran masih mode uji coba.
    </td></tr>
  </table>
</td></tr>
</table>
</body>
</html>`;

  const text = [
    `Halo, ${depan}! Selamat datang di SynapseTick.`,
    ...langkah.map(([, judul, teks]) => `- ${judul}: ${teks}`),
    `${label}: ${tautan}`,
  ].join('\n');

  return { subject: `Yeay, ${depan}! Kamu resmi gabung di SynapseTick 🎟️`, html, text };
};

/** Tidak pernah melempar error: pendaftaran tidak boleh gagal gara-gara email. */
const kirimSelamatDatang = async (user) => {
  if (!siap() || !bisaDikirimi(user.email)) return { success: false };
  try {
    const transporter = nodemailer.createTransport({
      service: 'gmail',
      auth: { user: process.env.GMAIL_USER, pass: process.env.GMAIL_APP_PASSWORD },
    });
    await transporter.sendMail({
      from: `"Tika dari SynapseTick" <${process.env.GMAIL_USER}>`,
      to: user.email,
      ...susun(user),
      attachments: [{ filename: 'tika-halo.png', path: path.join(__dirname, '..', '..', 'assets', 'tika-halo.png'), cid: 'tika' }],
    });
    console.log('[Email] Selamat datang terkirim.');
    return { success: true };
  } catch (error) {
    console.error('[Email] Selamat datang gagal:', error.message);
    return { success: false, reason: error.message };
  }
};

module.exports = { kirimSelamatDatang, susun };

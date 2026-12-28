/**
 * Email selamat datang SynapseTick, dikirim sekali saat akun baru dibuat.
 * Desainnya berbentuk tiket: Deep Aubergine, Marigold, Ice Silver, dan maskot Tika.
 * Memakai tabel dan style inline karena Gmail membuang CSS modern dan SVG.
 */
const path = require('path');
const nodemailer = require('nodemailer');

const AUBERGINE = '#3A0F34';
const MARIGOLD = '#EAAA00';
const SILVER = '#DDE3E8';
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
        ['Buat acara', 'Isi nama, tanggal, lokasi, dan kategori tiket.'],
        ['Dibantu Gemini', 'Deskripsi acara bisa ditulis lewat satu tombol.'],
        ['Pantau penjualan', 'Semua angka ada di dashboard organizer.'],
      ],
    };
  }
  if (role === 'vendor' || role === 'staff') {
    return {
      tombol: ['Masuk ke SynapseTick', `${web}/login`],
      langkah: [['Akunmu aktif', 'Masuk untuk membuka halaman kerjamu.']],
    };
  }
  return {
    tombol: ['Cari acara', `${web}/events`],
    langkah: [
      ['Lengkapi NIK', 'Sekali saja, sebelum membeli tiket pertamamu.'],
      ['Pilih acaranya', 'Tentukan kategori atau kursi, lalu bayar di checkout.'],
      ['Tunjukkan QR', 'E-tiketmu tersimpan di menu Tiket Saya.'],
    ],
  };
};

const susun = ({ nama, email, role }) => {
  const web = (process.env.FRONTEND_URL || 'http://localhost:3000').replace(/\/$/, '');
  const depan = String(nama || '').trim().split(/\s+/)[0] || 'kamu';
  const { tombol: [label, tautan], langkah } = isiPeran(role, web);
  const tanggal = new Intl.DateTimeFormat('id-ID', { dateStyle: 'long', timeZone: 'Asia/Jakarta' }).format(new Date());

  const baris = langkah
    .map(
      ([judul, teks]) => `
        <tr>
          <td width="26" valign="top" style="padding:0 0 16px;"><div style="width:10px;height:10px;margin-top:6px;border-radius:3px;background:${MARIGOLD};"></div></td>
          <td style="padding:0 0 16px;font:15px/1.55 ${FONT};color:#54425F;"><strong style="color:${AUBERGINE};">${judul}</strong><br>${teks}</td>
        </tr>`,
    )
    .join('');

  const html = `<!doctype html>
<html lang="id">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="light"></head>
<body style="margin:0;padding:0;background:${SILVER};">
<div style="display:none;max-height:0;overflow:hidden;">Akunmu sudah jadi. Ini tiket masuk pertamamu ke SynapseTick.</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${SILVER};">
<tr><td align="center" style="padding:32px 14px;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:520px;">
    <tr><td style="background:${AUBERGINE};border-radius:20px 20px 0 0;padding:28px 32px 30px;" align="center">
      <div style="font:700 22px ${JUDUL};color:#FFFFFF;">Synapse<span style="color:${MARIGOLD};">Tick</span></div>
      <img src="cid:tika" width="96" height="96" alt="Tika, maskot SynapseTick" style="display:block;margin:18px auto 10px;border:0;">
      <div style="font:700 36px/1.1 ${JUDUL};color:#FFFFFF;">Selamat datang, ${aman(depan)}!</div>
      <div style="margin-top:10px;font:15px/1.6 ${FONT};color:#E8DCE6;">Aku Tika. Senang kamu ikut. Sampai ketemu di barisan paling seru.</div>
    </td></tr>

    <tr><td style="background:${MARIGOLD};padding:16px 32px;">
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
        <tr>
          <td style="font:13px/1.5 ${FONT};color:${AUBERGINE};">Atas nama<br><strong style="font-size:16px;">${aman(nama)}</strong></td>
          <td align="right" style="font:13px/1.5 ${FONT};color:${AUBERGINE};">Bergabung<br><strong style="font-size:16px;">${tanggal}</strong></td>
        </tr>
      </table>
    </td></tr>

    <tr><td style="background:#FFFFFF;border-top:3px dashed ${AUBERGINE};border-radius:0 0 20px 20px;padding:28px 32px 30px;">
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0">${baris}</table>
      <table role="presentation" cellpadding="0" cellspacing="0" style="margin:8px auto 0;">
        <tr><td style="background:${AUBERGINE};border-radius:12px;">
          <a href="${tautan}" style="display:inline-block;padding:14px 30px;font:700 16px ${FONT};color:#FFFFFF;text-decoration:none;">${label}</a>
        </td></tr>
      </table>
    </td></tr>

    <tr><td align="center" style="padding:20px 24px 0;font:12px/1.6 ${FONT};color:#5E5568;">
      Email ini dikirim ke ${aman(email)} karena akun SynapseTick dibuat dengan alamat ini.<br>
      Bukan kamu? Abaikan saja email ini.<br>Proyek sekolah, pembayaran masih mode uji coba.
    </td></tr>
  </table>
</td></tr>
</table>
</body>
</html>`;

  const text = [
    `Selamat datang di SynapseTick, ${depan}!`,
    ...langkah.map(([judul, teks]) => `- ${judul}: ${teks}`),
    `${label}: ${tautan}`,
  ].join('\n');

  return { subject: `Selamat datang, ${depan}! Tiket masukmu ke SynapseTick`, html, text };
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
      attachments: [{ filename: 'tika.png', path: path.join(__dirname, '..', '..', 'assets', 'tika.png'), cid: 'tika' }],
    });
    console.log('[Email] Selamat datang terkirim.');
    return { success: true };
  } catch (error) {
    console.error('[Email] Selamat datang gagal:', error.message);
    return { success: false, reason: error.message };
  }
};

module.exports = { kirimSelamatDatang, susun };

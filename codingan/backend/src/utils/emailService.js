const nodemailer = require('nodemailer');
const { format } = require('date-fns');
const { generateTicketPDF } = require('./pdfTicketGenerator');

// =============================================
//  SYNAPSETICK — EMAIL SERVICE (Nodemailer)
//  SMTP: Gmail App Password or any SMTP provider
// =============================================

const createTransporter = () => {
  return nodemailer.createTransport({
    service: 'gmail',
    auth: {
      user: process.env.GMAIL_USER,
      pass: process.env.GMAIL_APP_PASSWORD,
    },
  });
};

/**
 * Format currency to IDR
 */
const formatRupiah = (amount) =>
  `Rp ${Number(amount).toLocaleString('id-ID')}`;

/**
 * Generate Google Calendar link from event data
 */
const generateCalendarLink = (event) => {
  const startDate = new Date(event.tanggal);
  const endDate = new Date(startDate.getTime() + 3 * 60 * 60 * 1000); // +3 hours

  const formatDate = (d) =>
    d.toISOString().replace(/[-:]/g, '').split('.')[0] + 'Z';

  const params = new URLSearchParams({
    action: 'TEMPLATE',
    text: event.namaEvent,
    dates: `${formatDate(startDate)}/${formatDate(endDate)}`,
    details: `Tiket Event: ${event.namaEvent}\nDibeli via SynapseTick`,
    location: event.lokasi,
  });

  return `https://calendar.google.com/calendar/render?${params.toString()}`;
};

/**
 * Build premium HTML email template for ticket receipt
 */
const buildReceiptHTML = ({ ticket, event, seat, user }) => {
  const eventDate = new Date(event.tanggal);
  const formattedDate = eventDate.toLocaleDateString('id-ID', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
  const formattedTime = eventDate.toLocaleTimeString('id-ID', {
    hour: '2-digit',
    minute: '2-digit',
  });
  const calendarLink = generateCalendarLink(event);
  const ticketPageLink = `${process.env.FRONTEND_URL || 'http://localhost:3000'}/tickets/${ticket.id}`;

  return `
<!DOCTYPE html>
<html lang="id">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>E-Ticket Konfirmasi — SynapseTick</title>
  <style>
    @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800;900&display=swap');
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body { font-family: 'Inter', -apple-system, BlinkMacSystemFont, sans-serif; background: #0B0D14; color: #F1F5F9; }
    .wrapper { max-width: 600px; margin: 0 auto; padding: 32px 16px; }
    .header { text-align: center; padding: 32px 0 24px; }
    .logo { display: inline-flex; align-items: center; gap: 10px; text-decoration: none; }
    .logo-icon { width: 44px; height: 44px; background: linear-gradient(135deg, #eaaa00, #cf9500); border-radius: 12px; display: inline-flex; align-items: center; justify-content: center; }
    .logo-text { font-size: 22px; font-weight: 900; background: linear-gradient(90deg, #f8c94a, #eaaa00); -webkit-background-clip: text; -webkit-text-fill-color: transparent; }
    .hero-badge { display: inline-block; background: rgba(234, 170, 0,0.15); border: 1px solid rgba(234, 170, 0,0.3); color: #f8c94a; font-size: 11px; font-weight: 700; letter-spacing: 1.5px; text-transform: uppercase; padding: 6px 16px; border-radius: 100px; margin-bottom: 16px; }
    .title { font-size: 28px; font-weight: 900; color: #F1F5F9; margin-bottom: 8px; }
    .subtitle { font-size: 14px; color: #94A3B8; }
    /* Ticket Card */
    .ticket-card { background: linear-gradient(135deg, #131622 0%, #1A1E30 100%); border: 1px solid rgba(234, 170, 0,0.3); border-radius: 24px; overflow: hidden; margin: 24px 0; box-shadow: 0 25px 50px rgba(0,0,0,0.5); }
    .ticket-header { background: linear-gradient(135deg, #0B1A2A, #131622); padding: 28px 32px; border-bottom: 1px solid rgba(255,255,255,0.08); }
    .event-name { font-size: 22px; font-weight: 900; color: white; margin-bottom: 4px; }
    .organizer { font-size: 12px; color: rgba(255,255,255,0.5); }
    .status-badge { display: inline-flex; align-items: center; gap: 6px; background: rgba(16,185,129,0.15); border: 1px solid rgba(16,185,129,0.3); color: #34D399; font-size: 12px; font-weight: 700; padding: 5px 14px; border-radius: 100px; margin-top: 12px; }
    .ticket-body { padding: 28px 32px; }
    .info-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 20px; margin-bottom: 24px; }
    .info-item label { display: block; font-size: 10px; font-weight: 700; letter-spacing: 1px; text-transform: uppercase; color: #64748B; margin-bottom: 4px; }
    .info-item .value { font-size: 15px; font-weight: 700; color: #F1F5F9; }
    .info-item .value.accent { color: #f8c94a; }
    .info-item .value.price { font-size: 18px; font-weight: 900; color: #f8c94a; }
    .divider { border: none; border-top: 1px dashed rgba(255,255,255,0.1); margin: 20px 0; }
    .meta-row { display: flex; align-items: center; gap: 8px; margin-bottom: 8px; font-size: 13px; color: #94A3B8; }
    .meta-icon { width: 16px; height: 16px; flex-shrink: 0; }
    /* CTA Buttons */
    .cta-section { padding: 0 32px 32px; }
    .btn-primary { display: block; text-align: center; background: linear-gradient(135deg, #eaaa00, #cf9500); color: #3a0f34; text-decoration: none; font-weight: 700; font-size: 15px; padding: 16px 24px; border-radius: 14px; margin-bottom: 12px; }
    .btn-calendar { display: block; text-align: center; background: rgba(255,255,255,0.05); border: 1px solid rgba(255,255,255,0.15); color: #94A3B8; text-decoration: none; font-weight: 600; font-size: 14px; padding: 14px 24px; border-radius: 14px; }
    .pdf-note { background: rgba(234, 170, 0,0.1); border: 1px solid rgba(234, 170, 0,0.25); border-radius: 12px; padding: 14px 18px; margin: 16px 0 24px; font-size: 12px; color: #CDF6FD; display: flex; align-items: center; gap: 10px; }
    /* Ticket Footer */
    .ticket-footer { background: rgba(255,255,255,0.03); border-top: 1px solid rgba(255,255,255,0.06); padding: 16px 32px; display: flex; justify-content: space-between; align-items: center; }
    .ticket-id { font-family: monospace; font-size: 10px; color: #475569; }
    .security-note { font-size: 10px; color: #475569; }
    /* Footer email */
    .email-footer { text-align: center; padding: 24px 0; }
    .email-footer p { font-size: 12px; color: #475569; margin-bottom: 4px; }
    .email-footer a { color: #eaaa00; text-decoration: none; }
  </style>
</head>
<body>
  <div class="wrapper">
    <!-- Logo Header -->
    <div class="header">
      <div class="logo">
        <div class="logo-icon">
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#3a0f34" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
            <path d="M2 9a3 3 0 0 1 0 6v2a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-2a3 3 0 0 1 0-6V7a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2Z"/>
          </svg>
        </div>
        <span class="logo-text">SynapseTick</span>
      </div>
      <div style="margin-top: 32px;">
        <span class="hero-badge">✅ Pembayaran Dikonfirmasi</span>
        <h1 class="title">Tiket Kamu Sudah Siap!</h1>
        <p class="subtitle">Halo <strong style="color:#F1F5F9;">${user.nama}</strong>, pembelian tiketmu telah berhasil. E-Ticket PDF resmi telah dilampirkan pada email ini. 🎟️</p>
      </div>
    </div>

    <!-- Main Ticket Card -->
    <div class="ticket-card">
      <!-- Header -->
      <div class="ticket-header">
        <p class="organizer">DIPERSEMBAHKAN OLEH ${event.organizer?.nama || 'SynapseTick Partner'}</p>
        <h2 class="event-name">${event.namaEvent}</h2>
        <span class="status-badge">
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3"><polyline points="20 6 9 17 4 12"></polyline></svg>
          TIKET RESMI — LUNAS
        </span>
      </div>

      <!-- Body -->
      <div class="ticket-body">
        <div class="info-grid">
          <div class="info-item">
            <label>Kategori Tiket</label>
            <span class="value accent">${seat.kategori}</span>
          </div>
          <div class="info-item">
            <label>Total Harga</label>
            <span class="value price">${formatRupiah(seat.harga)}</span>
          </div>
          <div class="info-item">
            <label>Nama Pemegang</label>
            <span class="value">${user.nama}</span>
          </div>
          <div class="info-item">
            <label>Email Terdaftar</label>
            <span class="value" style="font-size:13px;">${user.email}</span>
          </div>
        </div>

        <hr class="divider" />

        <div class="meta-row">
          <svg class="meta-icon" viewBox="0 0 24 24" fill="none" stroke="#eaaa00" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <rect x="3" y="4" width="18" height="18" rx="2" ry="2"></rect><line x1="16" y1="2" x2="16" y2="6"></line><line x1="8" y1="2" x2="8" y2="6"></line><line x1="3" y1="10" x2="21" y2="10"></line>
          </svg>
          ${formattedDate} · ${formattedTime} WIB
        </div>
        <div class="meta-row">
          <svg class="meta-icon" viewBox="0 0 24 24" fill="none" stroke="#eaaa00" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"></path><circle cx="12" cy="10" r="3"></circle>
          </svg>
          ${event.lokasi}
        </div>
        <div class="meta-row" style="margin-top: 12px; padding-top: 12px; border-top: 1px solid rgba(255,255,255,0.05);">
          <span style="font-size:11px; color:#64748B; font-family: monospace;">ID TIKET: ${ticket.id}</span>
        </div>

        <div class="pdf-note">
          📎 <strong>File Terlampir:</strong> E-Ticket PDF resolusi tinggi dengan QR Code terenkripsi telah dilampirkan pada email ini untuk Anda cetak atau simpan di HP.
        </div>
      </div>

      <!-- CTA Buttons -->
      <div class="cta-section">
        <a href="${ticketPageLink}" class="btn-primary">
          🎫 Buka E-Ticket & QR Code Dinamis
        </a>
        <a href="${calendarLink}" class="btn-calendar">
          📅 Tambahkan ke Google Calendar
        </a>
      </div>

      <!-- Footer -->
      <div class="ticket-footer">
        <span class="ticket-id">SYNAPSETICK-SECURE-ACCESS</span>
        <span class="security-note">🔐 QR HMAC-SHA256 Encrypted</span>
      </div>
    </div>

    <!-- Email Footer -->
    <div class="email-footer">
      <p>Email ini dikirim secara otomatis oleh <a href="${process.env.FRONTEND_URL || 'http://localhost:3000'}">SynapseTick</a>.</p>
      <p>Untuk bantuan, hubungi <a href="mailto:support@synapsetick.id">support@synapsetick.id</a></p>
      <p style="margin-top: 12px;">© ${new Date().getFullYear()} SynapseTick — Platform Tiket Event Premium</p>
    </div>
  </div>
</body>
</html>
  `.trim();
};

/**
 * Send ticket receipt email with PDF attachment after successful payment
 * @param {Object} params - { ticket, event, seat, user, transaction }
 */
const sendTicketReceipt = async ({ ticket, event, seat, user, transaction }) => {
  // Generate PDF buffer
  let pdfBuffer = null;
  try {
    pdfBuffer = await generateTicketPDF({ ticket, event, seat, user, transaction });
  } catch (pdfErr) {
    console.warn('[EmailService] Failed to generate PDF attachment:', pdfErr.message);
  }

  if (!process.env.GMAIL_USER || !process.env.GMAIL_APP_PASSWORD || process.env.GMAIL_USER === 'youremail@gmail.com') {
    console.warn('[EmailService] Gmail credentials not configured or placeholder. Skipping live email send.');
    return { success: false, reason: 'credentials_missing', pdfBuffer };
  }

  // Akun demo memakai alamat yang bukan milik kita, jadi tidak dikirimi.
  if (/@synapsetick\.(com|id)$/i.test(user.email)) return { success: false, reason: 'akun_demo', pdfBuffer };

  try {
    const transporter = createTransporter();
    const html = buildReceiptHTML({ ticket, event, seat, user });

    const safeEventName = (event.namaEvent || 'Event').replace(/[^a-zA-Z0-9]/g, '_');
    const attachments = pdfBuffer ? [
      {
        filename: `SynapseTick-${safeEventName}-${ticket.id.slice(0, 8)}.pdf`,
        content: pdfBuffer,
        contentType: 'application/pdf',
      },
    ] : [];

    const info = await transporter.sendMail({
      from: `"SynapseTick" <${process.env.GMAIL_USER}>`,
      to: user.email,
      subject: `🎟️ E-Ticket Resmi: ${event.namaEvent} — SynapseTick`,
      html,
      attachments,
    });

    console.log(`[EmailService] Receipt with PDF sent to ${user.email} — MessageId: ${info.messageId}`);
    return { success: true, messageId: info.messageId, pdfBuffer };
  } catch (error) {
    console.error('[EmailService] Failed to send receipt:', error.message);
    return { success: false, reason: error.message, pdfBuffer };
  }
};

// =============================================
//  KYC NOTIFICATION EMAILS
// =============================================

/**
 * Build HTML email for KYC Approved notification
 */
const buildKycApprovedHTML = ({ user, companyName }) => {
  const dashboardUrl = `${process.env.FRONTEND_URL || 'http://localhost:3000'}/dashboard/organizer`;

  return `
<!DOCTYPE html>
<html lang="id">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Verifikasi KYC Disetujui — SynapseTick</title>
  <style>
    @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800;900&display=swap');
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body { font-family: 'Inter', -apple-system, sans-serif; background: #0F172A; color: #F1F5F9; }
    .wrapper { max-width: 600px; margin: 0 auto; padding: 32px 16px; }
    .header { text-align: center; padding: 32px 0 24px; }
    .logo { display: inline-flex; align-items: center; gap: 10px; }
    .logo-icon { width: 44px; height: 44px; background: linear-gradient(135deg, #eaaa00, #cf9500); border-radius: 12px; display: inline-flex; align-items: center; justify-content: center; }
    .logo-text { font-size: 22px; font-weight: 900; color: #f8c94a; }
    .hero-badge { display: inline-block; background: rgba(16,185,129,0.15); border: 1px solid rgba(16,185,129,0.3); color: #34D399; font-size: 11px; font-weight: 700; letter-spacing: 1.5px; text-transform: uppercase; padding: 6px 16px; border-radius: 100px; margin-bottom: 16px; }
    .title { font-size: 26px; font-weight: 900; color: #F1F5F9; margin-bottom: 8px; }
    .subtitle { font-size: 14px; color: #94A3B8; line-height: 1.6; }
    .content-card { background: linear-gradient(135deg, #0B1A2A 0%, #1E293B 100%); border: 1px solid rgba(16,185,129,0.3); border-radius: 20px; padding: 32px; margin: 24px 0; }
    .check-icon { width: 64px; height: 64px; background: rgba(16,185,129,0.15); border-radius: 16px; display: flex; align-items: center; justify-content: center; margin: 0 auto 20px; }
    .info-row { display: flex; justify-content: space-between; align-items: center; padding: 12px 0; border-bottom: 1px solid rgba(255,255,255,0.06); }
    .info-row:last-child { border-bottom: none; }
    .info-label { font-size: 12px; color: #64748B; font-weight: 600; text-transform: uppercase; letter-spacing: 0.5px; }
    .info-value { font-size: 14px; color: #F1F5F9; font-weight: 700; }
    .btn-primary { display: block; text-align: center; background: linear-gradient(135deg, #10B981, #059669); color: white; text-decoration: none; font-weight: 700; font-size: 15px; padding: 16px 24px; border-radius: 14px; margin-top: 24px; }
    .footer { text-align: center; padding: 24px 0; }
    .footer p { font-size: 12px; color: #475569; margin-bottom: 4px; }
    .footer a { color: #eaaa00; text-decoration: none; }
  </style>
</head>
<body>
  <div class="wrapper">
    <div class="header">
      <div class="logo">
        <div class="logo-icon">
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#3a0f34" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
            <path d="M2 9a3 3 0 0 1 0 6v2a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-2a3 3 0 0 1 0-6V7a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2Z"/>
          </svg>
        </div>
        <span class="logo-text">SynapseTick</span>
      </div>
      <div style="margin-top: 32px;">
        <span class="hero-badge">✅ KYC DISETUJUI</span>
        <h1 class="title">Selamat, Anda Terverifikasi!</h1>
        <p class="subtitle">
          Hei, <strong style="color:#F1F5F9;">${user.nama}</strong> — legalitas perusahaan Anda telah berhasil diverifikasi oleh tim Super Admin SynapseTick. 🎉
        </p>
      </div>
    </div>

    <div class="content-card">
      <div class="check-icon">
        <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="#34D399" stroke-width="2.5">
          <polyline points="20 6 9 17 4 12"></polyline>
        </svg>
      </div>
      <div class="info-row">
        <span class="info-label">Perusahaan</span>
        <span class="info-value">${companyName}</span>
      </div>
      <div class="info-row">
        <span class="info-label">Status</span>
        <span class="info-value" style="color: #34D399;">TERVERIFIKASI ✓</span>
      </div>
      <div class="info-row">
        <span class="info-label">Akses</span>
        <span class="info-value" style="color: #f8c94a;">Membuat Event Aktif</span>
      </div>

      <a href="${dashboardUrl}" class="btn-primary">
        🚀 Mulai Buat Event Pertamamu
      </a>
    </div>

    <div class="footer">
      <p>Email ini dikirim otomatis oleh <a href="${process.env.FRONTEND_URL || 'http://localhost:3000'}">SynapseTick</a>.</p>
      <p>Untuk bantuan, hubungi <a href="mailto:support@synapsetick.id">support@synapsetick.id</a></p>
      <p style="margin-top: 12px;">© ${new Date().getFullYear()} SynapseTick — Platform Tiket Event Premium</p>
    </div>
  </div>
</body>
</html>
  `.trim();
};

/**
 * Build HTML email for KYC Rejected notification
 */
const buildKycRejectedHTML = ({ user, companyName, rejectionReason }) => {
  const resubmitUrl = `${process.env.FRONTEND_URL || 'http://localhost:3000'}/dashboard/organizer`;

  return `
<!DOCTYPE html>
<html lang="id">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Verifikasi KYC Ditolak — SynapseTick</title>
  <style>
    @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800;900&display=swap');
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body { font-family: 'Inter', -apple-system, sans-serif; background: #0F172A; color: #F1F5F9; }
    .wrapper { max-width: 600px; margin: 0 auto; padding: 32px 16px; }
    .header { text-align: center; padding: 32px 0 24px; }
    .logo { display: inline-flex; align-items: center; gap: 10px; }
    .logo-icon { width: 44px; height: 44px; background: linear-gradient(135deg, #eaaa00, #cf9500); border-radius: 12px; display: inline-flex; align-items: center; justify-content: center; }
    .logo-text { font-size: 22px; font-weight: 900; color: #f8c94a; }
    .hero-badge { display: inline-block; background: rgba(239,68,68,0.15); border: 1px solid rgba(239,68,68,0.3); color: #F87171; font-size: 11px; font-weight: 700; letter-spacing: 1.5px; text-transform: uppercase; padding: 6px 16px; border-radius: 100px; margin-bottom: 16px; }
    .title { font-size: 26px; font-weight: 900; color: #F1F5F9; margin-bottom: 8px; }
    .subtitle { font-size: 14px; color: #94A3B8; line-height: 1.6; }
    .content-card { background: linear-gradient(135deg, #0B1A2A 0%, #1E293B 100%); border: 1px solid rgba(239,68,68,0.3); border-radius: 20px; padding: 32px; margin: 24px 0; }
    .alert-icon { width: 64px; height: 64px; background: rgba(239,68,68,0.15); border-radius: 16px; display: flex; align-items: center; justify-content: center; margin: 0 auto 20px; }
    .info-row { display: flex; justify-content: space-between; align-items: center; padding: 12px 0; border-bottom: 1px solid rgba(255,255,255,0.06); }
    .info-row:last-child { border-bottom: none; }
    .info-label { font-size: 12px; color: #64748B; font-weight: 600; text-transform: uppercase; letter-spacing: 0.5px; }
    .info-value { font-size: 14px; color: #F1F5F9; font-weight: 700; }
    .reason-box { background: rgba(239,68,68,0.08); border: 1px solid rgba(239,68,68,0.2); border-radius: 12px; padding: 16px; margin-top: 16px; }
    .reason-label { font-size: 11px; font-weight: 700; color: #F87171; text-transform: uppercase; letter-spacing: 1px; margin-bottom: 6px; }
    .reason-text { font-size: 14px; color: #FCA5A5; line-height: 1.5; }
    .btn-resubmit { display: block; text-align: center; background: linear-gradient(135deg, #eaaa00, #cf9500); color: #3a0f34; text-decoration: none; font-weight: 700; font-size: 15px; padding: 16px 24px; border-radius: 14px; margin-top: 24px; }
    .footer { text-align: center; padding: 24px 0; }
    .footer p { font-size: 12px; color: #475569; margin-bottom: 4px; }
    .footer a { color: #eaaa00; text-decoration: none; }
  </style>
</head>
<body>
  <div class="wrapper">
    <div class="header">
      <div class="logo">
        <div class="logo-icon">
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#3a0f34" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
            <path d="M2 9a3 3 0 0 1 0 6v2a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-2a3 3 0 0 1 0-6V7a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2Z"/>
          </svg>
        </div>
        <span class="logo-text">SynapseTick</span>
      </div>
      <div style="margin-top: 32px;">
        <span class="hero-badge">⚠️ KYC DITOLAK</span>
        <h1 class="title">Verifikasi Perlu Diperbaiki</h1>
        <p class="subtitle">
          Hei, <strong style="color:#F1F5F9;">${user.nama}</strong> — mohon maaf, pengajuan legalitas perusahaan Anda belum dapat disetujui saat ini.
        </p>
      </div>
    </div>

    <div class="content-card">
      <div class="alert-icon">
        <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="#F87171" stroke-width="2.5">
          <circle cx="12" cy="12" r="10"></circle>
          <line x1="15" y1="9" x2="9" y2="15"></line>
          <line x1="9" y1="9" x2="15" y2="15"></line>
        </svg>
      </div>
      <div class="info-row">
        <span class="info-label">Perusahaan</span>
        <span class="info-value">${companyName}</span>
      </div>
      <div class="info-row">
        <span class="info-label">Status</span>
        <span class="info-value" style="color: #F87171;">DITOLAK ✗</span>
      </div>

      <div class="reason-box">
        <p class="reason-label">Alasan Penolakan:</p>
        <p class="reason-text">${rejectionReason}</p>
      </div>

      <a href="${resubmitUrl}" class="btn-resubmit">
        📝 Perbaiki & Ajukan Ulang
      </a>
    </div>

    <div class="footer">
      <p>Email ini dikirim otomatis oleh <a href="${process.env.FRONTEND_URL || 'http://localhost:3000'}">SynapseTick</a>.</p>
      <p>Untuk bantuan, hubungi <a href="mailto:support@synapsetick.id">support@synapsetick.id</a></p>
      <p style="margin-top: 12px;">© ${new Date().getFullYear()} SynapseTick — Platform Tiket Event Premium</p>
    </div>
  </div>
</body>
</html>
  `.trim();
};

/**
 * Send KYC Approved email to Organizer
 * @param {Object} params - { user: { nama, email }, companyName }
 */
const sendKycApprovedEmail = async ({ user, companyName }) => {
  if (!process.env.GMAIL_USER || !process.env.GMAIL_APP_PASSWORD) {
    console.warn('[EmailService] Gmail credentials not configured. Skipping KYC approved email.');
    return { success: false, reason: 'credentials_missing' };
  }

  try {
    const transporter = createTransporter();
    const html = buildKycApprovedHTML({ user, companyName });

    const info = await transporter.sendMail({
      from: `"SynapseTick" <${process.env.GMAIL_USER}>`,
      to: user.email,
      subject: `✅ Selamat! Legalitas "${companyName}" Telah Diverifikasi — SynapseTick`,
      html,
    });

    console.log(`[EmailService] KYC Approved email sent to ${user.email} — MessageId: ${info.messageId}`);
    return { success: true, messageId: info.messageId };
  } catch (error) {
    console.error('[EmailService] Failed to send KYC approved email:', error.message);
    return { success: false, reason: error.message };
  }
};

/**
 * Send KYC Rejected email to Organizer
 * @param {Object} params - { user: { nama, email }, companyName, rejectionReason }
 */
const sendKycRejectedEmail = async ({ user, companyName, rejectionReason }) => {
  if (!process.env.GMAIL_USER || !process.env.GMAIL_APP_PASSWORD) {
    console.warn('[EmailService] Gmail credentials not configured. Skipping KYC rejected email.');
    return { success: false, reason: 'credentials_missing' };
  }

  try {
    const transporter = createTransporter();
    const html = buildKycRejectedHTML({ user, companyName, rejectionReason });

    const info = await transporter.sendMail({
      from: `"SynapseTick" <${process.env.GMAIL_USER}>`,
      to: user.email,
      subject: `⚠️ Verifikasi Legalitas "${companyName}" Perlu Diperbaiki — SynapseTick`,
      html,
    });

    console.log(`[EmailService] KYC Rejected email sent to ${user.email} — MessageId: ${info.messageId}`);
    return { success: true, messageId: info.messageId };
  } catch (error) {
    console.error('[EmailService] Failed to send KYC rejected email:', error.message);
    return { success: false, reason: error.message };
  }
};

module.exports = { sendTicketReceipt, generateCalendarLink, sendKycApprovedEmail, sendKycRejectedEmail, buildReceiptHTML };


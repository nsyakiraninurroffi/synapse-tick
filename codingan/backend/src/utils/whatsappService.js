/**
 * WhatsApp Gateway Service (Simulation & Delivery Hub)
 * SynapseTick Enterprise WhatsApp Business API
 * 
 * Provides automated, formatted, and interactive WhatsApp notifications for:
 * 1. E-Ticket confirmation upon successful purchase
 * 2. Gate check-in pass granted upon QR scan
 * 3. Instant refund confirmation upon ticket cancellation
 */

const fs = require('fs');
const path = require('path');
const prisma = require('../config/prisma');

// In-memory message store backed by runtime cache
let messageLog = [];

const SENDER_INFO = {
  name: 'SynapseTick Official',
  phone: '+62 811-9988-7766',
  badge: 'VERIFIED_BUSINESS',
  avatar: '/logo.png',
};

/**
 * Format currency to IDR
 */
const formatIDR = (num) => {
  return new Intl.NumberFormat('id-ID', {
    style: 'decimal',
    maximumFractionDigits: 0,
  }).format(num);
};

/**
 * Format date in Indonesian style
 */
const formatDateID = (date) => {
  try {
    const d = new Date(date);
    return d.toLocaleDateString('id-ID', {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    });
  } catch (_) {
    return String(date);
  }
};

/**
 * Format time in WIB
 */
const formatTimeID = (date) => {
  try {
    const d = new Date(date);
    return d.toLocaleTimeString('id-ID', {
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch (_) {
    return '19:00';
  }
};

/**
 * Send WhatsApp for Ticket Purchase Confirmation
 */
const sendTicketPurchaseWhatsApp = async ({ ticket, event, seat, user }) => {
  const recipientPhone = user?.noHp || '+62 812-3456-7890';
  const userName = user?.nama || 'Pengunjung';
  const eventTitle = event?.namaEvent || 'Event SynapseTick';
  const category = seat?.kategori || 'VIP / Regular';
  const price = seat?.harga ? formatIDR(seat.harga) : '0';
  const dateStr = event?.tanggal ? formatDateID(event.tanggal) : 'Segera Ditentukan';
  const timeStr = event?.tanggal ? formatTimeID(event.tanggal) : '19:00';
  const location = event?.lokasi || 'Venue Event';
  const ticketId = ticket?.id || 'SYNAPSE-TCK-001';
  const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:3000';
  const ticketUrl = `${frontendUrl}/tickets/${ticketId}`;

  const messageText = 
`🎟️ *KONFIRMASI E-TIKET RESMI — SYNAPSETICK* 🎟️
_Akun Bisnis Terverifikasi ✓_

Halo *${userName}*! Pembayaran Anda telah kami terima dan tiket Anda kini *AKTIF*.

📌 *Rincian Event:*
• Event: *${eventTitle}*
• Kategori: *${category}*
• Total Bayar: *Rp ${price}*
• Tanggal: *${dateStr}*
• Pukul: *${timeStr} WIB*
• Lokasi: *${location}*
• ID Tiket: \`${ticketId}\`

🔐 *Keamanan Tiket Dinamis:*
Tiket Anda dilindungi enkripsi dinamis AES-256 dan auto-refresh setiap 30 detik untuk menjamin keaslian & bebas calo.

📲 *Buka & Tunjukkan E-Tiket Anda:*
${ticketUrl}

_Harap tunjukkan QR Code pada tautan di atas kepada petugas Scanner di Gate Masuk. Sampai jumpa di venue!_`;

  const record = {
    id: `wa-${Date.now()}-${Math.random().toString(36).substr(2, 6)}`,
    type: 'ticket_purchase',
    title: 'Konfirmasi E-Tiket Resmi',
    sender: SENDER_INFO.name,
    senderPhone: SENDER_INFO.phone,
    senderBadge: SENDER_INFO.badge,
    recipientName: userName,
    recipientPhone,
    userId: user?.id || ticket?.userId,
    ticketId,
    eventTitle,
    category,
    messageText,
    actionUrl: ticketUrl,
    actionLabel: 'Buka E-Tiket 🎟️',
    status: 'delivered',
    createdAt: new Date().toISOString(),
  };

  messageLog.unshift(record);
  console.log(`[WhatsApp Gateway] Sent Ticket Purchase message to ${recipientPhone} (Ticket: ${ticketId})`);
  return record;
};

/**
 * Send WhatsApp for Gate Check-In Pass
 */
const sendGateCheckInWhatsApp = async ({ ticket, event, seat, user, staffName, gateName = 'Gate Utama (Fast Lane)' }) => {
  const recipientPhone = user?.noHp || '+62 812-3456-7890';
  const userName = user?.nama || 'Pengunjung';
  const eventTitle = event?.namaEvent || 'Event SynapseTick';
  const category = seat?.kategori || 'VIP / Regular';
  const ticketId = ticket?.id || 'SYNAPSE-TCK-001';
  const checkInTime = formatTimeID(new Date());

  const messageText = 
`🚪 *GATE PASS GRANTED — SELAMAT DATANG!* 🚪
_SynapseTick Access Control System ✓_

Halo *${userName}*!
Tiket Anda telah berhasil diverifikasi dan di-*Check-In* oleh petugas gate.

📋 *Detail Akses Masuk:*
• Event: *${eventTitle}*
• Pintu Masuk: *${gateName}*
• Kategori: *${category}*
• Waktu Masuk: *${checkInTime} WIB*
• Petugas Gate: *${staffName || 'Staff Scanner Gate A'}*

🏷️ *Pengambilan Gelang (Wristband):*
Silakan ambil gelang akses Anda di meja registrasi depan gate. Gelang wajib dikenakan selama acara berlangsung.

_Selamat menikmati pertunjukan dan jaga barang bawaan Anda!_`;

  const record = {
    id: `wa-${Date.now()}-${Math.random().toString(36).substr(2, 6)}`,
    type: 'gate_checkin',
    title: 'Check-In Gate Berhasil',
    sender: SENDER_INFO.name,
    senderPhone: SENDER_INFO.phone,
    senderBadge: SENDER_INFO.badge,
    recipientName: userName,
    recipientPhone,
    userId: user?.id || ticket?.userId,
    ticketId,
    eventTitle,
    category,
    messageText,
    actionUrl: null,
    actionLabel: null,
    status: 'delivered',
    createdAt: new Date().toISOString(),
  };

  messageLog.unshift(record);
  console.log(`[WhatsApp Gateway] Sent Gate Check-In message to ${recipientPhone} (Ticket: ${ticketId})`);
  return record;
};

/**
 * Send WhatsApp for Refund Processed
 */
const sendRefundWhatsApp = async ({ ticket, event, user, nominal, kategori }) => {
  const recipientPhone = user?.noHp || '+62 812-3456-7890';
  const userName = user?.nama || 'Pengunjung';
  const eventTitle = event?.namaEvent || 'Event SynapseTick';
  const category = kategori || ticket?.seat?.kategori || 'Tiket Event';
  const formattedNominal = formatIDR(nominal);
  const ticketId = ticket?.id || 'SYNAPSE-TCK-001';
  const processedTime = formatTimeID(new Date());

  const messageText = 
`💸 *REFUND BERHASIL DIPROSES — SYNAPSETICK* 💸
_SynapseTick Instant Wallet Refund ✓_

Halo *${userName}*!
Pengajuan pembatalan & refund untuk tiket Anda telah berhasil kami selesaikan.

📋 *Rincian Pengembalian Dana:*
• Event: *${eventTitle}*
• Kategori: *${category}*
• Nominal Refund: *Rp ${formattedNominal}* (100% Full Refund)
• Metode: *Saldo E-Wallet SynapseTick (Instan ⚡)*
• Status: *Lunas / Selesai*
• Waktu Proses: *${processedTime} WIB*

💰 Saldo E-Wallet Anda telah otomatis bertambah. Anda dapat menggunakannya untuk membeli tiket event lain atau ditarik kapan saja.

_Terima kasih telah mempercayai SynapseTick._`;

  const record = {
    id: `wa-${Date.now()}-${Math.random().toString(36).substr(2, 6)}`,
    type: 'refund_processed',
    title: 'Refund Tiket Berhasil',
    sender: SENDER_INFO.name,
    senderPhone: SENDER_INFO.phone,
    senderBadge: SENDER_INFO.badge,
    recipientName: userName,
    recipientPhone,
    userId: user?.id || ticket?.userId,
    ticketId,
    eventTitle,
    category,
    messageText,
    actionUrl: '/wallet',
    actionLabel: 'Cek Saldo Wallet 💳',
    status: 'delivered',
    createdAt: new Date().toISOString(),
  };

  messageLog.unshift(record);
  console.log(`[WhatsApp Gateway] Sent Refund Processed message to ${recipientPhone} (Ticket: ${ticketId})`);
  return record;
};

/**
 * Get messages by ticketId.
 * If none exist in memory, dynamically generate realistic historical messages for the ticket.
 */
const getMessagesByTicketId = async (ticketId) => {
  let matched = messageLog.filter((m) => m.ticketId === ticketId);

  if (matched.length === 0) {
    // Look up ticket from DB to synthesize authentic messages
    try {
      const ticket = await prisma.ticket.findUnique({
        where: { id: ticketId },
        include: {
          user: { select: { id: true, nama: true, email: true, noHp: true } },
          event: { select: { id: true, namaEvent: true, tanggal: true, lokasi: true } },
          seat: { select: { id: true, kategori: true, harga: true } },
          refundRequest: true,
        },
      });

      if (ticket) {
        // Purchase confirmation
        const purchaseMsg = await sendTicketPurchaseWhatsApp({
          ticket,
          event: ticket.event,
          seat: ticket.seat,
          user: ticket.user,
        });

        // If checked in, add gate message
        if (ticket.status === 'check_in') {
          await sendGateCheckInWhatsApp({
            ticket,
            event: ticket.event,
            seat: ticket.seat,
            user: ticket.user,
            staffName: 'Staff Scanner Gate 1',
          });
        }

        // If refunded, add refund message
        if (ticket.status === 'refunded' || ticket.refundRequest) {
          await sendRefundWhatsApp({
            ticket,
            event: ticket.event,
            user: ticket.user,
            nominal: ticket.seat?.harga ? parseFloat(ticket.seat.harga.toString()) : 150000,
            kategori: ticket.seat?.kategori,
          });
        }

        matched = messageLog.filter((m) => m.ticketId === ticketId);
      }
    } catch (err) {
      console.warn('[WhatsApp Gateway] Auto-synthesis error:', err.message);
    }
  }

  return matched;
};

/**
 * Get all messages for a user
 */
const getMessagesByUserId = async (userId) => {
  return messageLog.filter((m) => m.userId === userId);
};

module.exports = {
  SENDER_INFO,
  sendTicketPurchaseWhatsApp,
  sendGateCheckInWhatsApp,
  sendRefundWhatsApp,
  getMessagesByTicketId,
  getMessagesByUserId,
};

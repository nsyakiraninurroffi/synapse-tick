const PDFDocument = require('pdfkit');
const QRCode = require('qrcode');
const fs = require('fs');
const path = require('path');

// PDFKit hanya bisa memuat JPG dan PNG, jadi poster contoh (SVG) punya salinan JPG di backend/assets/posters.
const gambarAcara = (url = '') => {
  const bawaan = /^\/posters\/([\w-]+)\.svg$/.exec(url || '');
  const unggahan = /\/uploads\/banners\/([\w-]+\.(?:jpe?g|png))$/i.exec(url || '');
  const file = bawaan
    ? path.join(__dirname, '../../assets/posters', `${bawaan[1]}.jpg`)
    : unggahan && path.join(__dirname, '../../uploads/banners', unggahan[1]);
  return file && fs.existsSync(file) ? file : null;
};

/**
 * Format currency to IDR
 */
const formatRupiah = (amount) => `Rp ${Number(amount || 0).toLocaleString('id-ID')}`;

/**
 * Generate an ultra-aesthetic, elegant, Apple-inspired E-Ticket PDF Buffer
 * @param {Object} data - { ticket, event, seat, user, transaction }
 * @returns {Promise<Buffer>}
 */
const generateTicketPDF = async ({ ticket, event, seat, user, transaction }) => {
  return new Promise(async (resolve, reject) => {
    try {
      // 1. Generate High-Res QR Code Buffer
      const qrData = ticket.qrToken || `SYNAPSETICK-TICKET-${ticket.id}-${ticket.userId || user.id}`;
      const qrBuffer = await QRCode.toBuffer(qrData, {
        errorCorrectionLevel: 'H',
        type: 'png',
        margin: 1,
        width: 220,
        color: {
          dark: '#0F172A',
          light: '#FFFFFF',
        },
      });

      // 2. Initialize PDF Document (A4 portrait: 595.28 x 841.89 pt)
      const doc = new PDFDocument({
        size: 'A4',
        margin: 0,
        info: {
          Title: `E-Ticket - ${event.namaEvent} - SynapseTick`,
          Author: 'SynapseTick Platform',
          Subject: 'Official Event E-Ticket',
          Keywords: 'ticket, event, synapsetick, qrcode',
        },
      });

      const buffers = [];
      doc.on('data', (chunk) => buffers.push(chunk));
      doc.on('end', () => resolve(Buffer.concat(buffers)));
      doc.on('error', (err) => reject(err));

      const width = doc.page.width;
      const height = doc.page.height;

      // ── Background & Luxury Theme ──
      // Clean luxury dark-mode background (#0B0D14)
      doc.rect(0, 0, width, height).fill('#0B0D14');

      // Subtle ambient gradient orbs simulation (circles with low opacity)
      doc.save();
      doc.circle(80, 80, 160).fillOpacity(0.08).fill('#eaaa00');
      doc.circle(width - 60, 200, 180).fillOpacity(0.06).fill('#cf9500');
      doc.circle(width / 2, height - 100, 220).fillOpacity(0.05).fill('#eaaa00');
      doc.restore();

      // ── Header Bar ──
      const marginX = 40;
      let curY = 36;

      // SynapseTick Logo Mark (kotak cyan + huruf S)
      doc.save();
      doc.roundedRect(marginX, curY, 32, 32, 8).fill('#eaaa00');
      doc.fillColor('#3a0f34').fontSize(14).font('Helvetica-Bold')
         .text('S', marginX + 11, curY + 9);
      doc.restore();

      // Logo Text
      doc.fillColor('#FFFFFF').fontSize(18).font('Helvetica-Bold')
         .text('SynapseTick', marginX + 42, curY + 7);

      // Verified Access Pill (Top Right)
      const pillWidth = 145;
      const pillX = width - marginX - pillWidth;
      doc.save();
      doc.roundedRect(pillX, curY + 4, pillWidth, 24, 12).fill('#0B1A2A');
      doc.roundedRect(pillX, curY + 4, pillWidth, 24, 12).lineWidth(1).stroke('#1A8CA8');
      doc.fillColor('#A5B4FC').fontSize(8.5).font('Helvetica-Bold')
         .text('VERIFIED E-TICKET', pillX + 16, curY + 11);
      doc.restore();

      curY += 50;

      // ── Main Ticket Card ──
      const cardX = marginX;
      const cardW = width - (marginX * 2);
      const gambar = gambarAcara(event.bannerUrl || event.logoUrl);
      const tinggiGambar = gambar ? 96 : 0;
      const cardH = gambar ? 700 : 680;
      const cardY = curY;

      // Card Background with frosted glass feel (#131622)
      doc.save();
      doc.roundedRect(cardX, cardY, cardW, cardH, 20).fill('#131622');
      doc.roundedRect(cardX, cardY, cardW, cardH, 20).lineWidth(1.2).stroke('#272A3D');
      doc.restore();

      // Gambar acara di bagian atas kartu
      if (gambar) {
        doc.save();
        doc.roundedRect(cardX, cardY, cardW, cardH, 20).clip();
        doc.rect(cardX, cardY, cardW, tinggiGambar).clip();
        try {
          doc.image(gambar, cardX, cardY, { cover: [cardW, tinggiGambar], align: 'center', valign: 'center' });
        } catch (e) {
          console.warn('Gambar acara tidak bisa dimuat ke PDF:', e.message);
        }
        doc.restore();
      }
      const atas = cardY + tinggiGambar;

      // Card Header Header Accent Bar
      doc.save();
      doc.path(`M ${cardX} ${atas + 20} Q ${cardX} ${atas} ${cardX + 20} ${atas} L ${cardX + cardW - 20} ${atas} Q ${cardX + cardW} ${atas} ${cardX + cardW} ${atas + 20} L ${cardX + cardW} ${atas + 80} L ${cardX} ${atas + 80} Z`).fill('#1A1E30');
      doc.restore();

      // Organizer & Status
      let innerY = atas + 18;
      const organizerName = event.organizer?.nama || 'SynapseTick Official Partner';
      doc.fillColor('#94A3B8').fontSize(9).font('Helvetica')
         .text(`DIPERSEMBAHKAN OLEH ${organizerName.toUpperCase()}`, cardX + 24, innerY);

      // Status Badge (Right side of card header)
      doc.save();
      const statusPillW = 100;
      const statusPillX = cardX + cardW - statusPillW - 24;
      doc.roundedRect(statusPillX, innerY - 4, statusPillW, 20, 10).fill('#064E3B');
      doc.roundedRect(statusPillX, innerY - 4, statusPillW, 20, 10).lineWidth(1).stroke('#059669');
      doc.fillColor('#34D399').fontSize(8).font('Helvetica-Bold')
         .text('LUNAS · RESMI', statusPillX + 14, innerY + 2);
      doc.restore();

      innerY += 22;

      // Event Title
      doc.fillColor('#FFFFFF').fontSize(20).font('Helvetica-Bold')
         .text(event.namaEvent, cardX + 24, innerY, { width: cardW - 48, ellipsis: true });

      innerY = atas + 98;

      // ── Event Information Grid (2 Columns) ──
      const col1X = cardX + 24;
      const col2X = cardX + (cardW / 2) + 10;
      const colW = (cardW / 2) - 34;

      // Format Dates
      const eventDate = new Date(event.tanggal);
      const days = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
      const months = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
      const formattedDate = `${days[eventDate.getDay()]}, ${eventDate.getDate()} ${months[eventDate.getMonth()]} ${eventDate.getFullYear()}`;
      const timeString = `${event.jamBuka || '17:00'} - ${event.jamTutup || '23:00'} WIB`;

      // Helper for info cell
      const drawInfoCell = (x, y, label, val, valColor = '#FFFFFF', isBold = true) => {
        doc.fillColor('#64748B').fontSize(8).font('Helvetica-Bold').text(label.toUpperCase(), x, y);
        doc.fillColor(valColor).fontSize(11).font(isBold ? 'Helvetica-Bold' : 'Helvetica').text(val, x, y + 13, { width: colW, ellipsis: true });
      };

      // Row 1: Tanggal & Waktu
      drawInfoCell(col1X, innerY, 'Tanggal Acara', formattedDate);
      drawInfoCell(col2X, innerY, 'Waktu / Jam Operasional', timeString);

      innerY += 42;

      // Row 2: Lokasi & Kategori Event
      drawInfoCell(col1X, innerY, 'Lokasi & Venue', event.lokasi);
      drawInfoCell(col2X, innerY, 'Jenis / Kategori Acara', (event.kategoriEvent || 'Konser Musik').toUpperCase(), '#f8c94a');

      innerY += 42;

      // Row 3: Tier Tiket & Harga
      const tierName = seat?.kategori || 'VIP Pass';
      const seatPrice = seat?.harga ? formatRupiah(seat.harga) : 'Free Pass';
      drawInfoCell(col1X, innerY, 'Kategori / Tier Tiket', tierName, '#F59E0B');
      drawInfoCell(col2X, innerY, 'Total Pembayaran', seatPrice, '#10B981');

      innerY += 50;

      // ── Perforation / Cut Line Divider with Notches ──
      const notchRadius = 14;
      doc.save();
      // Left notch cutout
      doc.circle(cardX, innerY, notchRadius).fill('#0B0D14');
      // Right notch cutout
      doc.circle(cardX + cardW, innerY, notchRadius).fill('#0B0D14');
      // Dashed line
      doc.moveTo(cardX + notchRadius + 6, innerY)
         .lineTo(cardX + cardW - notchRadius - 6, innerY)
         .lineWidth(1)
         .dash(6, { space: 4 })
         .stroke('#2E354B');
      doc.restore();

      innerY += 24;

      // ── Security & QR Code Section ──
      const qrBoxW = cardW - 48;
      const qrBoxH = 175;
      const qrBoxX = cardX + 24;
      const qrBoxY = innerY;

      // QR Container Box
      doc.save();
      doc.roundedRect(qrBoxX, qrBoxY, qrBoxW, qrBoxH, 14).fill('#0F121C');
      doc.roundedRect(qrBoxX, qrBoxY, qrBoxW, qrBoxH, 14).lineWidth(1).stroke('#222738');
      doc.restore();

      // Embed QR Code Image
      const qrSize = 135;
      const qrPosX = qrBoxX + 20;
      const qrPosY = qrBoxY + 20;
      doc.image(qrBuffer, qrPosX, qrPosY, { width: qrSize, height: qrSize });

      // QR Right Column Details
      const qrInfoX = qrPosX + qrSize + 22;
      const qrInfoW = qrBoxW - qrSize - 42;
      let qrTextY = qrBoxY + 20;

      doc.fillColor('#f8c94a').fontSize(8.5).font('Helvetica-Bold')
         .text('GATE ACCESS CONTROL', qrInfoX, qrTextY);
      qrTextY += 14;

      doc.fillColor('#FFFFFF').fontSize(12).font('Helvetica-Bold')
         .text('Scan di Pintu Masuk', qrInfoX, qrTextY);
      qrTextY += 16;

      doc.fillColor('#94A3B8').fontSize(8).font('Helvetica')
         .text('Tunjukkan QR Code ini pada layar HP atau cetak di kertas A4 saat melewati gate scanner 0.3s SynapseTick.', qrInfoX, qrTextY, { width: qrInfoW, lineGap: 2 });
      qrTextY += 34;

      // Dynamic Security Token Stamp
      doc.fillColor('#64748B').fontSize(7.5).font('Helvetica')
         .text('KODE TIKET UNIK:', qrInfoX, qrTextY);
      qrTextY += 10;
      doc.fillColor('#F1F5F9').fontSize(9).font('Courier-Bold')
         .text(ticket.id, qrInfoX, qrTextY);
      qrTextY += 16;

      doc.fillColor('#10B981').fontSize(8).font('Helvetica-Bold')
         .text('TOKEN QR TERENKRIPSI · ANTI-CALO AKTIF', qrInfoX, qrTextY);

      innerY += qrBoxH + 20;

      // ── Attendee Details Card ──
      const attW = cardW - 48;
      const attX = cardX + 24;
      const attH = 68;

      doc.save();
      doc.roundedRect(attX, innerY, attW, attH, 10).fill('#181C2B');
      doc.restore();

      const attCol1 = attX + 16;
      const attCol2 = attX + (attW / 3) + 10;
      const attCol3 = attX + ((attW / 3) * 2) + 10;

      doc.fillColor('#64748B').fontSize(7.5).font('Helvetica-Bold').text('NAMA PEMEGANG', attCol1, innerY + 14);
      doc.fillColor('#FFFFFF').fontSize(10).font('Helvetica-Bold').text(user.nama, attCol1, innerY + 27, { width: (attW / 3) - 10, ellipsis: true });

      doc.fillColor('#64748B').fontSize(7.5).font('Helvetica-Bold').text('EMAIL AKUN', attCol2, innerY + 14);
      doc.fillColor('#FFFFFF').fontSize(10).font('Helvetica').text(user.email, attCol2, innerY + 27, { width: (attW / 3) - 10, ellipsis: true });

      doc.fillColor('#64748B').fontSize(7.5).font('Helvetica-Bold').text('NO. REFERENSI TRX', attCol3, innerY + 14);
      const refNumber = transaction?.referenceId || `ST-${ticket.id.slice(0, 8).toUpperCase()}`;
      doc.fillColor('#f8c94a').fontSize(10).font('Courier-Bold').text(refNumber, attCol3, innerY + 27, { width: (attW / 3) - 10, ellipsis: true });

      innerY += attH + 16;

      // ── Important Terms & Notes ──
      doc.fillColor('#64748B').fontSize(7.5).font('Helvetica-Bold')
         .text('SYARAT & KETENTUAN UTAMA:', cardX + 24, innerY);
      innerY += 12;

      const terms = [
        '1. Tiket ini merupakan tiket resmi yang sah dan terdaftar pada database keamanan gate SynapseTick.',
        '2. Satu tiket berlaku hanya untuk satu orang pengunjung sesuai kategori yang tertera.',
        '3. Harap membawa identitas asli (KTP / SIM / Kartu Pelajar) untuk proses pencocokan data jika diminta oleh petugas.',
        '4. Dilarang memindahtangankan, memperjualbelikan dengan harga melebihi batas, atau menyalin QR Code tiket ini.',
      ];

      doc.fillColor('#94A3B8').fontSize(7.5).font('Helvetica');
      for (const t of terms) {
        doc.text(t, cardX + 24, innerY, { width: cardW - 48, lineGap: 1.5 });
        innerY += 12;
      }

      // ── Footer Security Hash & Watermark ──
      const footerY = height - 42;
      doc.fillColor('#475569').fontSize(7).font('Courier')
         .text(`SYNAPSETICK DIGITAL SECURITY SYSTEM · HASH: ${Buffer.from(ticket.id).toString('base64').slice(0, 24)} · ISSUED: ${new Date().toISOString()}`, 0, footerY, { align: 'center', width });

      // Paket Pro ke atas boleh menghapus tulisan platform per event.
      if (!event?.hideWatermark) {
        doc.fillColor('#334155').fontSize(7).font('Helvetica')
           .text('© 2026 SynapseTick Platform. Hak Cipta Dilindungi Undang-Undang.', 0, footerY + 11, { align: 'center', width });
      }

      // Finalize document
      doc.end();
    } catch (err) {
      reject(err);
    }
  });
};

module.exports = { generateTicketPDF };

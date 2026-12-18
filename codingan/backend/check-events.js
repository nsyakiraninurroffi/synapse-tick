const prisma = require('./src/config/prisma');

async function main() {
  const events = await prisma.event.findMany({
    select: {
      id: true,
      namaEvent: true,
      kategoriEvent: true,
      lokasi: true,
      tanggal: true,
      isPublished: true,
      seats: { select: { id: true, kategori: true, harga: true, kuota: true } }
    }
  });
  console.log('COUNT:', events.length);
  console.log(JSON.stringify(events.map(e => ({
    id: e.id,
    nama: e.namaEvent,
    kategori: e.kategoriEvent,
    lokasi: e.lokasi,
    seatsCount: e.seats.length,
    isPublished: e.isPublished
  })), null, 2));
  process.exit(0);
}

main().catch(err => {
  console.error('Error:', err.message);
  process.exit(1);
});

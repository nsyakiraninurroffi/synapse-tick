// Memasang ilustrasi poster yang sesuai dengan acara contoh.
// Aman dijalankan kapan saja: tidak menghapus data, dan banner unggahan organizer tidak ditimpa.
const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

// [potongan nama acara, nama file di frontend/public/posters]
const POSTER = [
  ['Sheila on 7', 'sheila-on-7'],
  ['Dewa 19', 'dewa-19'],
  ['Hindia', 'hindia-nadin'],
  ['SynapseFest', 'synapsefest'],
  ['Jakarta Music Festival', 'synchronize-fest'],
  ['Synchronize Fest', 'synchronize-fest'],
  ['We The Fest', 'we-the-fest'],
  ['Java Jazz', 'java-jazz'],
  ['Timnas', 'timnas'],
  ['Persija', 'persija-persib'],
  ['Indonesia Open', 'badminton-open'],
  ['MPL Indonesia', 'mpl-esports'],
  ['Tech Summit', 'tech-summit'],
  ['TEDx', 'tedx-talk'],
  ['GIIAS', 'giias'],
  ['Coffee Week', 'coffee-week'],
  ['Barista', 'barista-workshop'],
  ['Art Jakarta', 'art-jakarta'],
  ['Sampek Engtay', 'sampek-engtay'],
  ['Laskar Pelangi', 'laskar-pelangi'],
  ['Raditya Dika', 'standup-raditya'],
  ['Pandji', 'standup-pandji'],
  ['Kuliner Nusantara', 'kuliner-nusantara'],
];

// Hanya gambar contoh (kosong, Unsplash, atau poster bawaan) yang boleh diganti.
const bisaDiganti = (url) => !url || url.includes('images.unsplash.com') || url.startsWith('/posters/');

async function main() {
  const events = await prisma.event.findMany({
    select: { id: true, namaEvent: true, logoUrl: true, bannerUrl: true },
  });

  let jumlah = 0;
  for (const event of events) {
    const cocok = POSTER.find(([kata]) => event.namaEvent.toLowerCase().includes(kata.toLowerCase()));
    if (!cocok || !bisaDiganti(event.bannerUrl) || !bisaDiganti(event.logoUrl)) continue;
    const url = `/posters/${cocok[1]}.svg`;
    await prisma.event.update({ where: { id: event.id }, data: { logoUrl: url, bannerUrl: url } });
    jumlah += 1;
  }
  console.log(`  ✅ Gambar acara contoh terpasang: ${jumlah} acara`);
}

main()
  .catch((e) => { console.error(e); process.exitCode = 1; })
  .finally(() => prisma.$disconnect());

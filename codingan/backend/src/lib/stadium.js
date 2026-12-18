/**
 * Denah stadion untuk pemilih kursi 3D.
 *
 * Denah disimpan di Event.layout sebagai data murni: web menggambarnya dalam 3D, server hanya perlu
 * tahu daftar kursinya. Setiap tingkat (tier) menunjuk satu kategori tiket (model Seat) lewat typeId,
 * sehingga harga dan kuota tetap diatur dari kategori seperti biasa.
 * Kode blok: <nomor tingkat><urutan 2 digit>, mis. 205 = tingkat 2, blok ke-5.
 */
const sectionCode = (tier, index) => `${tier.code}${String(index + 1).padStart(2, '0')}`;

/** Kunci kursi yang dipakai server dan web: "205:3:12" = blok 205, baris 3, kursi 12. */
const seatKey = (s) => `${s.section}:${s.row}:${s.number}`;

/** Tiga tingkat mengelilingi lapangan. typeIds = { lower, club, upper } berisi id kategori tiket. */
function stadiumLayout(typeIds, { sections = 20, stage = false } = {}) {
  // Panggung berdiri di sisi barat lapangan; tribun tepat di belakangnya tidak dijual.
  const behindStage = stage ? [9, 10, 11] : [];
  return {
    kind: 'stadium',
    stage,
    closedSections: behindStage,
    pitch: { width: 105, depth: 68 },
    ring: { a: 62, b: 44, exponent: 4 },
    tiers: [
      { key: 'lower', code: 1, name: 'Tribun Bawah', typeId: typeIds.lower, sections, rows: 8, perRow: 14, offset: 0, rowDepth: 0.9, rise: 0.5, baseHeight: 1.5 },
      { key: 'club', code: 2, name: 'Tribun Club', typeId: typeIds.club, sections, rows: 5, perRow: 14, offset: 11, rowDepth: 1.0, rise: 0.55, baseHeight: 7 },
      { key: 'upper', code: 3, name: 'Tribun Atas', typeId: typeIds.upper, sections, rows: 10, perRow: 16, offset: 20, rowDepth: 0.85, rise: 0.7, baseHeight: 12.5 },
    ],
  };
}

/** Semua kursi dalam layout, siap dimasukkan ke tabel SeatSlot. */
function seatsOf(layout) {
  const seats = [];
  for (const tier of layout.tiers) {
    for (let s = 0; s < tier.sections; s += 1) {
      if (layout.closedSections.includes(s)) continue;
      for (let row = 1; row <= tier.rows; row += 1) {
        for (let number = 1; number <= tier.perRow; number += 1) {
          seats.push({ categoryId: tier.typeId, section: sectionCode(tier, s), row, number });
        }
      }
    }
  }
  return seats;
}

const seatCount = (tier, layout) => tier.rows * tier.perRow * (tier.sections - layout.closedSections.length);

module.exports = { stadiumLayout, seatsOf, sectionCode, seatKey, seatCount };

/**
 * Denah stadion. Layout disimpan di Event.layout sebagai data murni; web menggambarnya dalam 3D,
 * server hanya perlu tahu daftar kursinya. Kode blok: <nomor tingkat><urutan 2 digit>, mis. 205.
 */
const sectionCode = (tier, index) => `${tier.code}${String(index + 1).padStart(2, '0')}`;

/** Tiga tingkat mengelilingi lapangan. Ukuran dalam meter. */
function stadiumLayout(typeIds, { sections = 20, stage = false } = {}) {
  // Panggung berdiri di sisi barat lapangan; tribun tepat di belakangnya tidak dijual.
  const behindStage = stage ? [9, 10, 11] : [];
  const layout = {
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
  return layout;
}

/** Semua kursi dalam layout, siap dimasukkan ke tabel Seat. */
function seatsOf(layout) {
  const seats = [];
  for (const tier of layout.tiers) {
    for (let s = 0; s < tier.sections; s += 1) {
      if (layout.closedSections.includes(s)) continue;
      for (let row = 1; row <= tier.rows; row += 1) {
        for (let number = 1; number <= tier.perRow; number += 1) {
          seats.push({ typeId: tier.typeId, section: sectionCode(tier, s), row, number });
        }
      }
    }
  }
  return seats;
}

const seatCount = (tier, layout) => tier.rows * tier.perRow * (tier.sections - layout.closedSections.length);

module.exports = { stadiumLayout, seatsOf, sectionCode, seatCount };

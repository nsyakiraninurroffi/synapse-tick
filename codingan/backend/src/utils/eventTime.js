// Event dianggap berakhir setelah tanggalSelesai (kalau ada), atau setelah tanggal mulai bila tidak ada tanggal selesai.
function eventEndsAt(event) {
  return new Date(event.tanggalSelesai || event.tanggal);
}

function hasEnded(event, now = new Date()) {
  return eventEndsAt(event) < now;
}

module.exports = { eventEndsAt, hasEnded };

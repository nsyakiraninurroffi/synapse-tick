/**
 * Tanya-jawab di terminal. `rahasia()` tidak menampilkan yang diketik atau ditempel,
 * supaya kunci tidak ikut tersalin atau ter-screenshot.
 */
const readline = require('readline');
const { Writable } = require('stream');

module.exports = () => {
  let sembunyi = false;
  const output = new Writable({
    write(chunk, encoding, done) {
      if (!sembunyi) process.stdout.write(chunk, encoding);
      done();
    },
  });
  const rl = readline.createInterface({ input: process.stdin, output, terminal: Boolean(process.stdin.isTTY) });
  rl.on('SIGINT', () => process.exit(130));
  const lines = rl[Symbol.asyncIterator]();

  const baca = async (label, rahasia) => {
    process.stdout.write(label);
    sembunyi = rahasia;
    const { value = '' } = await lines.next();
    sembunyi = false;
    const isi = value.replace(/["'\s]/g, '');
    if (rahasia) process.stdout.write(isi ? `(diterima ${isi.length} karakter, disembunyikan)\n` : '\n');
    return isi;
  };

  return {
    biasa: (label) => baca(label, false),
    rahasia: (label) => baca(label, true),
    tutup: () => rl.close(),
  };
};

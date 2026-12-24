/** Aturan anti-calo yang dicek server setiap kali orang membeli tiket. */

/** Tanggal lahir dari digit 7-12 NIK (DDMMYY; perempuan: DD + 40). */
const birthDateFromNik = (nik) => {
  if (!/^\d{16}$/.test(nik || '')) return null;
  let day = Number(nik.slice(6, 8));
  if (day > 40) day -= 40;
  const month = Number(nik.slice(8, 10));
  const yy = Number(nik.slice(10, 12));
  const year = yy <= new Date().getFullYear() % 100 ? 2000 + yy : 1900 + yy;
  const date = new Date(year, month - 1, day);
  return date.getMonth() === month - 1 ? date : null;
};

const ageOn = (birth, on) => {
  const age = on.getFullYear() - birth.getFullYear();
  const notYet = on.getMonth() < birth.getMonth()
    || (on.getMonth() === birth.getMonth() && on.getDate() < birth.getDate());
  return notYet ? age - 1 : age;
};

/** `null` bila boleh membeli, atau { code, message } berisi alasan penolakan. */
const purchaseBlock = (buyer, event) => {
  if (!buyer.nikKtp) {
    return { code: 'NIK_REQUIRED', message: 'Lengkapi NIK KTP dulu. Satu NIK hanya untuk satu akun.' };
  }
  if (event.minAge > 0) {
    const birth = birthDateFromNik(buyer.nikKtp);
    if (!birth || ageOn(birth, event.tanggal) < event.minAge) {
      return { code: 'AGE_RESTRICTED', message: `Event ini untuk usia ${event.minAge} tahun ke atas, dicek dari tanggal lahir di NIK.` };
    }
  }
  return null;
};

/** NIK disamarkan untuk dicocokkan petugas gerbang dengan KTP asli. */
const maskNik = (nik) => (nik ? `${nik.slice(0, 4)}••••••••${nik.slice(-4)}` : null);

module.exports = { birthDateFromNik, purchaseBlock, maskNik };

/**
 * Validator utility for Indonesian KYC (NIK KTP, NIB, NPWP)
 */

/**
 * Validates a 16-digit Indonesian NIK (Nomor Induk Kependudukan)
 * Checks:
 * 1. 16 digit format
 * 2. Valid Province Code (11 - 94)
 * 3. Valid Birthdate / Gender arithmetic (Women's birthdate = actual date + 40)
 * 4. Valid Month (01 - 12)
 *
 * @param {string} nik
 * @returns {{ valid: boolean, message?: string }}
 */
function validateNIK(nik) {
  if (!nik || typeof nik !== 'string') {
    return { valid: false, message: 'NIK KTP wajib diisi.' };
  }

  const cleanNik = nik.trim();

  if (!/^[0-9]{16}$/.test(cleanNik)) {
    return { valid: false, message: 'NIK KTP harus tepat 16 digit angka.' };
  }

  const kodeProvinsi = parseInt(cleanNik.substring(0, 2), 10);
  const tglLahir = parseInt(cleanNik.substring(6, 8), 10);
  const bulanLahir = parseInt(cleanNik.substring(8, 10), 10);

  // Kode provinsi Indonesia resmi berkisar antara 11 s.d. 94
  if (kodeProvinsi < 11 || kodeProvinsi > 94) {
    return { valid: false, message: 'Kode wilayah provinsi pada NIK tidak valid.' };
  }

  // Wanita: tanggal lahir + 40 (rentang 41 - 71), Pria: rentang 01 - 31
  const isWanita = tglLahir > 40;
  const realTanggal = isWanita ? tglLahir - 40 : tglLahir;

  if (realTanggal < 1 || realTanggal > 31) {
    return { valid: false, message: 'Tanggal lahir pada NIK tidak valid (1-31).' };
  }

  if (bulanLahir < 1 || bulanLahir > 12) {
    return { valid: false, message: 'Bulan lahir pada NIK tidak valid (01-12).' };
  }

  return { valid: true };
}

/**
 * Validates Indonesian NIB (Nomor Induk Berusaha)
 * @param {string} nib
 * @returns {{ valid: boolean, message?: string }}
 */
function validateNIB(nib) {
  if (!nib || typeof nib !== 'string') {
    return { valid: false, message: 'NIB perusahaan wajib diisi.' };
  }

  const cleanNib = nib.trim().replace(/[^0-9]/g, '');

  if (cleanNib.length < 9 || cleanNib.length > 20) {
    return { valid: false, message: 'Nomor Induk Berusaha (NIB) minimal 9-20 digit.' };
  }

  return { valid: true, cleanValue: cleanNib };
}

/**
 * Validates Indonesian NPWP (15 or 16 digit)
 * @param {string} npwp
 * @returns {{ valid: boolean, message?: string }}
 */
function validateNPWP(npwp) {
  if (!npwp || typeof npwp !== 'string') {
    return { valid: false, message: 'NPWP perusahaan wajib diisi.' };
  }

  const cleanNpwp = npwp.trim().replace(/[^0-9]/g, '');

  if (cleanNpwp.length !== 15 && cleanNpwp.length !== 16) {
    return { valid: false, message: 'NPWP perusahaan harus 15 atau 16 digit angka.' };
  }

  return { valid: true, cleanValue: cleanNpwp };
}

module.exports = {
  validateNIK,
  validateNIB,
  validateNPWP,
};

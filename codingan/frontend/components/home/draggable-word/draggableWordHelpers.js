// Fungsi bantu untuk DraggableWord.

/** Batas FPS: bila rata-rata FPS 2 detik pertama di bawah ini, huruf jadi statis. */
export const FALLBACK_FPS = 20;
/** Lama jendela pengukuran FPS (ms) setelah animasi pertama kali aktif. */
export const FPS_WINDOW_MS = 2000;
/** Batas ukuran font (px). */
export const MIN_FONT_PX = 28;
export const MAX_FONT_PX = 180;
/** Perkiraan lebar rata-rata satu huruf (dalam em) untuk Barlow Condensed 700. */
const AVG_CHAR_EM = 0.45;

/** Baca kondisi perangkat/preferensi pengguna (aman dipanggil di server: kembali ke default). */
export function readClientEnvironment() {
    if (typeof window === 'undefined') {
        return { prefersReducedMotion: false, saveData: false };
    }
    const prefersReducedMotion =
        typeof window.matchMedia === 'function' &&
        window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const saveData = Boolean(navigator.connection && navigator.connection.saveData);
    return { prefersReducedMotion, saveData };
}

/** Tentukan apakah fisika dimatikan (huruf statis) dan alasannya. */
export function evaluatePhysicsFallback(env) {
    if (env.forceStatic) return { isStatic: true, reason: 'forced' };
    if (env.prefersReducedMotion) return { isStatic: true, reason: 'reduced-motion' };
    if (env.saveData) return { isStatic: true, reason: 'save-data' };
    if (env.runtimeLowFps) return { isStatic: true, reason: 'low-fps' };
    return { isStatic: false, reason: '' };
}

/** Nilai awal ukuran font agar satu kata muat di lebar kontainer (disempurnakan lagi oleh pengukuran DOM). */
export function fitWordFontSizePx(availWidth, charCount) {
    const width = Math.max(120, Number(availWidth) || 0);
    const count = Math.max(1, Number(charCount) || 1);
    const px = Math.floor(width / (count * AVG_CHAR_EM));
    return Math.max(MIN_FONT_PX, Math.min(MAX_FONT_PX, px));
}

/** Evaluasi FPS setelah cukup lama diukur. Mengembalikan { evaluated, shouldFallback, fps }. */
export function evaluateFpsWindow(frames, activeMs) {
    if (activeMs < FPS_WINDOW_MS || frames < 10) {
        return { evaluated: false, shouldFallback: false, fps: 0 };
    }
    const fps = (frames * 1000) / activeMs;
    return { evaluated: true, shouldFallback: fps < FALLBACK_FPS, fps };
}

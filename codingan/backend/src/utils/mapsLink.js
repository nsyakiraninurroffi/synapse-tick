/** Ambil titik koordinat dari link Google Maps yang ditempel organizer. */

const GOOGLE_HOST = /^(?:(?:www|maps)\.)?google\.(?:com|co\.[a-z]{2}|[a-z]{2,3})(?:\.[a-z]{2})?$/i;
const SHORT_HOSTS = ['maps.app.goo.gl', 'goo.gl'];

const isMapsUrl = (url) => url.protocol === 'https:'
  && (GOOGLE_HOST.test(url.hostname) || SHORT_HOSTS.includes(url.hostname));

const valid = (lat, lng) => Math.abs(lat) <= 90 && Math.abs(lng) <= 180;

/** Titik pin (!3d!4d) diutamakan daripada pusat layar (@lat,lng). */
const coordsFromText = (text) => {
  let decoded = text;
  try { decoded = decodeURIComponent(text); } catch { /* pakai apa adanya */ }
  const patterns = [
    /!3d(-?\d+(?:\.\d+)?)!4d(-?\d+(?:\.\d+)?)/,
    /[?&](?:q|query|ll|destination)=(?:loc:)?\s*(-?\d+(?:\.\d+)?),\s*\+?(-?\d+(?:\.\d+)?)/,
    /\/(?:search|place|dir)\/(-?\d+\.\d+),\s*\+?(-?\d+\.\d+)/,
    /@(-?\d+\.\d+),(-?\d+\.\d+)/,
  ];
  for (const pattern of patterns) {
    const m = decoded.match(pattern);
    if (m && valid(Number(m[1]), Number(m[2]))) return { lat: Number(m[1]), lng: Number(m[2]) };
  }
  return null;
};

/**
 * @returns {Promise<{lat:number,lng:number}|null>} null kalau link tidak memuat titik.
 * @throws kalau bukan link Google Maps. Link pendek diikuti hanya ke alamat Google.
 */
const resolveMapsLink = async (link, fetcher = fetch) => {
  let url;
  try { url = new URL(String(link).trim()); } catch { url = null; }
  if (!url || !isMapsUrl(url)) throw new Error('Itu bukan link Google Maps (harus diawali https://).');

  for (let hop = 0; hop < 5; hop += 1) {
    const found = coordsFromText(url.href);
    if (found) return found;
    if (!SHORT_HOSTS.includes(url.hostname)) return null;
    const res = await fetcher(url.href, { redirect: 'manual', signal: AbortSignal.timeout(6000) });
    const next = res.headers.get('location');
    if (!next) return null;
    url = new URL(next, url);
    if (!isMapsUrl(url)) return null;
  }
  return null;
};

module.exports = { resolveMapsLink, coordsFromText };

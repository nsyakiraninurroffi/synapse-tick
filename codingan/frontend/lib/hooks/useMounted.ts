import { useEffect, useState } from 'react';

/** True setelah komponen terpasang di browser. Dipakai untuk teks yang bergantung pada sesi login
 *  (localStorage), supaya HTML server dan render pertama di browser sama persis. */
export function useMounted() {
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  return mounted;
}

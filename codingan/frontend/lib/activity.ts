/** Penghitung request yang sedang berjalan, dipakai bilah dan pesan "sedang memuat". */
export type Activity = { pending: number; saving: number };

let state: Activity = { pending: 0, saving: 0 };
const listeners = new Set<() => void>();

export function track(method: string | undefined, delta: 1 | -1) {
  const saving = (method || 'get').toLowerCase() === 'get' ? 0 : delta;
  state = { pending: Math.max(0, state.pending + delta), saving: Math.max(0, state.saving + saving) };
  listeners.forEach((l) => l());
}

export const subscribe = (l: () => void) => { listeners.add(l); return () => { listeners.delete(l); }; };
export const getActivity = () => state;

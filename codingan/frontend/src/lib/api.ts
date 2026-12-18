const BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001/api';
export const TOKEN_KEY = 'synapsetick.token';

export class ApiError extends Error {
  constructor(message: string, public status: number, public details?: { code?: string }) {
    super(message);
  }
}

export async function api<T = void>(path: string, options: { method?: string; body?: unknown } = {}): Promise<T> {
  const token = localStorage.getItem(TOKEN_KEY);
  let response: Response;
  try {
    response = await fetch(`${BASE}${path}`, {
      method: options.method ?? (options.body ? 'POST' : 'GET'),
      headers: { 'Content-Type': 'application/json', ...(token && { Authorization: `Bearer ${token}` }) },
      body: options.body ? JSON.stringify(options.body) : undefined,
    });
  } catch {
    throw new ApiError('Server tidak bisa dihubungi. Periksa koneksi lalu coba lagi.', 0);
  }
  const json = await response.json().catch(() => ({}));
  if (!response.ok) {
    if (response.status === 401 && token) {
      localStorage.removeItem(TOKEN_KEY);
      window.location.href = `/masuk?next=${encodeURIComponent(window.location.pathname)}`;
    }
    throw new ApiError(json.error?.message ?? 'Permintaan gagal.', response.status, json.error?.details);
  }
  return json.data as T;
}

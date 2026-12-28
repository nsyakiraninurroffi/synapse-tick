import axios from 'axios';
import { toast } from 'sonner';
import { track } from './activity';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001/api';

const api = axios.create({
  baseURL: API_URL,
  headers: { 'Content-Type': 'application/json' },
  timeout: 30000,
});

// Polling latar dan permintaan ke Gemini (punya indikator sendiri) tidak memunculkan indikator umum.
const quiet = (url?: string) => !!url && /notification|\/ai\//.test(url);

// Attach token to every request
api.interceptors.request.use((config) => {
  if (typeof window !== 'undefined') {
    const token = localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
  }
  if (!quiet(config.url)) track(config.method, 1);
  return config;
});

// Handle 401 globally
api.interceptors.response.use(
  (response) => {
    if (!quiet(response.config.url)) track(response.config.method, -1);
    return response;
  },
  (error) => {
    if (error.config && !quiet(error.config.url)) {
      track(error.config.method, -1);
      if (!error.response && !axios.isCancel(error)) {
        toast.error('Server tidak merespons. Pastikan backend menyala, lalu muat ulang halaman.', { id: 'server-mati' });
      }
    }
    if (error.response?.status === 401 && typeof window !== 'undefined') {
      const isLoginPath = window.location.pathname.startsWith('/login');
      if (!isLoginPath) {
        localStorage.removeItem('token');
        localStorage.removeItem('user');
        window.location.href = '/login';
      }
    }
    return Promise.reject(error);
  }
);

// Auth
export const authAPI = {
  register:     (data: any) => api.post('/auth/register', data),
  login:        (data: any) => api.post('/auth/login', data),
  getMe:        () => api.get('/auth/me'),
  updateProfile:(data: any) => api.put('/auth/profile', data),
  submitKycKtp: (data: { nikKtp: string }) => api.patch('/auth/nik', data),
};

// Events
export const eventAPI = {
  resolveMap: (url: string) => api.post('/events/resolve-map', { url }),
  getAll: (params?: any) => api.get('/events', { params }),
  getById: (id: string) => api.get(`/events/${id}`),
  create: (data: any) => api.post('/events', data),
  update: (id: string, data: any) => api.put(`/events/${id}`, data),
  delete: (id: string) => api.delete(`/events/${id}`),
  getMyEvents: () => api.get('/events/my'),
  togglePublish: (id: string) => api.patch(`/events/${id}/publish`),
  // Denah kursi 3D + kursi yang sudah terjual (hanya event dengan layout)
  getSeatMap: (id: string) => api.get(`/events/${id}/seat-map`),
};

// Tickets
export const ticketAPI = {
  book: (data: any) => api.post('/tickets/book', data),
  // Pesan kursi tertentu dari denah 3D; lanjut bayar di /checkout/:referenceId seperti biasa
  bookSeats: (data: { eventId: string; seats: { section: string; row: number; number: number }[]; promoCode?: string }) =>
    api.post('/tickets/book-seats', data),
  getMyTickets: () => api.get('/tickets/my'),
  getById: (id: string) => api.get(`/tickets/${id}`),
  checkQueue: (eventId: string) => api.get(`/tickets/queue/${eventId}`),
  refreshQr: (id: string) => api.post(`/tickets/${id}/refresh-qr`),
};

// Payment
export const paymentAPI = {
  // Midtrans Snap
  config: () => api.get('/payment/config'),
  createSnap: (referenceId: string) => api.post('/payment/create-snap', { referenceId }),
  verify: (referenceId: string) => api.post('/payment/verify', { referenceId }),

  // Legacy
  callback: (data: any) => api.post('/payment/callback', data),
  mockSuccess: (referenceId: string, metodePembayaran?: string) => api.post('/payment/mock-success', { referenceId, metodePembayaran }),
  checkStatus: (referenceId: string) => api.get(`/payment/status/${referenceId}`),
  topUp: (data: any) => api.post('/payment/topup', data),
  downloadTicketPdf: (ticketId: string) => api.get(`/payment/ticket-pdf/${ticketId}`, { responseType: 'blob' }),
};

// Gate
export const gateAPI = {
  verify: (qrToken: string) => api.post('/gate/verify', { qrToken }),
  history: () => api.get('/gate/history'),
  sync: (offlineLogs: any[]) => api.post('/gate/sync', { offlineLogs }),
  download: (eventId: string) => api.get(`/gate/download/${eventId}`),
};

// Upload
export const uploadAPI = {
  banner: (file: File) => {
    const form = new FormData();
    form.append('banner', file);
    return api.post('/uploads/banner', form, { headers: { 'Content-Type': 'multipart/form-data' }, timeout: 60000 });
  },
};

// Wallet
export const walletAPI = {
  getBalance: () => api.get('/wallet/balance'),
  getTransactions: (params?: any) => api.get('/wallet/transactions', { params }),
  updateNfc: (nfcUid: string) => api.put('/wallet/nfc', { nfcUid }),
};

// Vendor
export const vendorAPI = {
  pay: (data: any) => api.post('/vendors/pay', data),
  getTransactions: () => api.get('/vendors/transactions'),
  getByEvent: (eventId: string) => api.get(`/vendors/event/${eventId}`),
  register: (data: any) => api.post('/vendors/register', data),
};

// Analytics
export const analyticsAPI = {
  getDashboard: () => api.get('/analytics/dashboard'),
  getEventAnalytics: (eventId: string) => api.get(`/analytics/events/${eventId}`),
  exportCsv: (params?: { eventId?: string }) => api.get('/analytics/export/csv', { params, responseType: 'blob' }),
  exportPdf: (params?: { eventId?: string }) => api.get('/analytics/export/pdf', { params, responseType: 'blob' }),
};

// Promo Codes
export const promoAPI = {
  create: (data: any) => api.post('/promo', data),
  validate: (data: { kode: string; eventId: string; totalHarga: number }) => api.post('/promo/validate', data),
  getByEvent: (eventId: string) => api.get(`/promo/event/${eventId}`),
  delete: (id: string) => api.delete(`/promo/${id}`),
};

// Withdrawals (Pencairan Dana)
export const withdrawalAPI = {
  request: (data: any) => api.post('/withdrawals', data),
  getMyWithdrawals: (params?: any) => api.get('/withdrawals/my', { params }),
};

// KYC Verification (Pengunjung & Organizer)
export const kycAPI = {
  submitKtp: (data: { nikKtp: string; ktpPhotoUrl?: string }) => api.put('/auth/kyc-ktp', data),
  submitOrganizerLegal: (data: {
    namaPerusahaan: string;
    nib: string;
    npwpPerusahaan: string;
    dokumenLegalitasUrl?: string;
    alamatKantor?: string;
    penanggungJawab?: string;
    noTelpKantor?: string;
  }) => api.post('/auth/organizer-kyc', data),
  getOrganizerKyc: () => api.get('/auth/organizer-kyc'),
};

// Admin (Super Admin)
export const adminAPI = {
  getDashboard: () => api.get('/admin/dashboard'),
  getUsers: (params?: any) => api.get('/admin/users', { params }),
  getTransactions: (params?: any) => api.get('/admin/transactions', { params }),
  getAllWithdrawals: (params?: any) => api.get('/withdrawals/all', { params }),
  processWithdrawal: (id: string, data: { action: string; note?: string }) => api.put(`/withdrawals/${id}/approve`, data),
  getOrganizerKycList: (params?: any) => api.get('/admin/organizers/kyc', { params }),
  verifyOrganizerKyc: (id: string, data: { action: string; rejectionReason?: string }) => api.put(`/admin/organizers/${id}/verify-kyc`, data),
};

// SaaS Subscription & Tiering
export const subscriptionAPI = {
  getPlans: () => api.get('/subscription/plans'),
  getMyTier: () => api.get('/subscription/my-tier'),
  upgrade: (data: { targetTier: string; isInstant?: boolean }) => api.post('/subscription/upgrade', data),
  getBillingHistory: () => api.get('/subscription/billing-history'),
};

// AI Agent Copilot
export const aiAPI = {
  chat: (data: { message: string; history?: any[]; activePage?: string }) => api.post('/ai/chat', data),
  describeEvent: (data: { namaEvent: string; kategori: string; lokasi: string; tanggal: string; catatan: string }) =>
    api.post('/ai/event-description', data, { timeout: 70000 }),
  ask: (pesan: string, history: { dari: 'saya' | 'asisten'; teks: string }[]) =>
    api.post('/ai/assistant', { pesan, history }, { timeout: 70000 }),
  getTools: () => api.get('/ai/tools'),
  getKnowledge: () => api.get('/ai/knowledge'),
};

// Refund Tiket
export const refundAPI = {
  request: (data: { ticketId: string; alasan?: string; metodeRefund?: string }) => api.post('/refunds/request', data),
  getMyRefunds: () => api.get('/refunds/my-refunds'),
  getOrganizerRefunds: () => api.get('/refunds/organizer'),
};

// WhatsApp Gateway & Notifications
export const notificationAPI = {
  getTicketWhatsApp: (ticketId: string) => api.get(`/notifications/whatsapp/ticket/${ticketId}`),
  getMyWhatsApp: () => api.get('/notifications/whatsapp/my'),
  simulateResend: (ticketId: string, type?: string) => api.post('/notifications/whatsapp/simulate-resend', { ticketId, type }),
};

export default api;


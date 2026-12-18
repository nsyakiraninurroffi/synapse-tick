export type Role = 'pengunjung' | 'organizer' | 'staff' | 'vendor' | 'admin';
export interface User { id: string; name: string; email: string; role: Role }
export interface Meta { paymentMode: 'simulator' | 'midtrans'; midtransClientKey: string; midtransProduction: boolean; feePerTicket: number }

export type SalesState = 'upcoming' | 'on_sale' | 'sold_out' | 'ended' | 'cancelled';
export type Category = 'konser' | 'festival' | 'olahraga' | 'teater' | 'seminar' | 'lainnya';

export interface TicketType {
  id: string; name: string; description: string | null; price: number;
  benefits: string[]; color: string; remaining: number;
}

export interface EventBase {
  id: string; title: string; tagline: string | null; description: string; category: Category;
  lineup: string[]; venue: string; city: string; address: string | null;
  startsAt: string; doorsAt: string | null; salesStartAt: string; posterUrl: string | null;
  terms: string | null; minAge: number | null; maxPerUser: number; queueEnabled: boolean;
}

export interface PublicEvent extends EventBase {
  seated: boolean; organizerName: string; priceFrom: number | null; soldRatio: number; salesState: SalesState; ticketTypes: TicketType[];
}

export interface OwnedEvent extends EventBase {
  status: 'draft' | 'published' | 'cancelled';
  ticketTypes: (Omit<TicketType, 'remaining'> & { quota: number; reserved: number })[];
}

export interface Price { subtotal: number; discount: number; fee: number; total: number }

export interface Order extends Price {
  id: string; code: string; status: 'pending' | 'paid' | 'expired' | 'refunded';
  expiresAt: string; createdAt: string;
  event: { id: string; title: string; startsAt: string; venue: string; city: string; posterUrl: string | null };
  tickets: { id: string; holderName: string; status: string; type: { name: string; price: number }; seat: Seat | null }[];
}

export interface Seat { section: string; row: number; number: number }

export interface Ticket {
  id: string; holderName: string; status: 'pending' | 'active' | 'used' | 'void'; usedAt: string | null;
  orderCode: string | null;
  event: { id: string; title: string; startsAt: string; doorsAt: string | null; venue: string; city: string; address: string | null; posterUrl: string | null; terms: string | null };
  type: { name: string; color: string; price: number; benefits: string[] };
  seat: Seat | null;
}

/** Bentuk data event yang aman untuk publik. */
const EVENT_LENGTH_MS = 6 * 60 * 60 * 1000;

const endsAt = (event) => new Date(event.startsAt.getTime() + EVENT_LENGTH_MS);

function salesState(event, types, now = new Date()) {
  if (event.status === 'cancelled') return 'cancelled';
  if (now > endsAt(event)) return 'ended';
  if (now < event.salesStartAt) return 'upcoming';
  if (types.every((t) => t.reserved >= t.quota)) return 'sold_out';
  return 'on_sale';
}

function presentEvent({ ticketTypes = [], organizer, organizerId, layout, ...event }) {
  const types = [...ticketTypes].sort((a, b) => a.sortOrder - b.sortOrder);
  const quota = types.reduce((sum, t) => sum + t.quota, 0);
  const sold = types.reduce((sum, t) => sum + t.reserved, 0);
  return {
    ...event,
    seated: Boolean(layout),
    organizerName: organizer?.name,
    priceFrom: types.length ? Math.min(...types.map((t) => t.price)) : null,
    soldRatio: quota ? sold / quota : 0,
    salesState: salesState(event, types),
    ticketTypes: types.map(({ reserved, quota: total, eventId, ...t }) => ({
      ...t,
      remaining: Math.max(0, total - reserved),
    })),
  };
}

module.exports = { presentEvent, salesState, endsAt };

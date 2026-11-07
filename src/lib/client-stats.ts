type Visit = { client_id: string | null; status: string; starts_at: string; total_price: number | string };

/** Completed visits that already happened, for one client. */
export function clientStats<T extends Visit>(appointments: T[], clientId: string, now = new Date()) {
  const done = appointments.filter(
    (a) => a.client_id === clientId && a.status === "completed" && new Date(a.starts_at) <= now,
  );
  let last: string | null = null;
  let spent = 0;
  for (const a of done) {
    spent += Number(a.total_price);
    if (!last || new Date(a.starts_at) > new Date(last)) last = a.starts_at;
  }
  return { visits: done.length, spent, last };
}

/** Last 10 past visits (no future bookings, no reschedule placeholders), newest first. */
export function clientHistory<T extends Visit>(appointments: T[], clientId: string, now = new Date(), limit = 10) {
  return appointments
    .filter((a) => a.client_id === clientId && a.status !== "rescheduled" && new Date(a.starts_at) <= now)
    .sort((a, b) => new Date(b.starts_at).getTime() - new Date(a.starts_at).getTime())
    .slice(0, limit);
}

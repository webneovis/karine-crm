type Visit = { client_id: string | null; status: string; starts_at: string; total_price: number | string };

/** All appointments for one client; revenue includes completed appointments only. */
export function clientStats<T extends Visit>(appointments: T[], clientId: string, _now = new Date()) {
  const own = appointments.filter((a) => a.client_id === clientId);
  let last: string | null = null;
  let spent = 0;
  for (const a of own) {
    if (a.status === "completed") spent += Number(a.total_price || 0);
    if (!last || new Date(a.starts_at) > new Date(last)) last = a.starts_at;
  }
  return { visits: own.length, spent, last };
}

/** Last 10 appointments for one client, including planned future appointments, newest first. */
export function clientHistory<T extends Visit>(appointments: T[], clientId: string, _now = new Date(), limit = 10) {
  return appointments
    .filter((a) => a.client_id === clientId)
    .sort((a, b) => new Date(b.starts_at).getTime() - new Date(a.starts_at).getTime())
    .slice(0, limit);
}

import type { AppointmentFull } from "./types";

/** Statistics for completed appointments that included a specific service. */
export function serviceStats(appointments: readonly AppointmentFull[], serviceId: string, now = new Date()) {
  let completedCount = 0;
  let plannedCount = 0;
  let revenue = 0;
  let last: string | null = null;

  for (const a of appointments) {
    const matched = a.services.filter((s) => s.service_id === serviceId);
    if (matched.length === 0) continue;

    if (a.status === "planned" && new Date(a.starts_at) >= now) {
      plannedCount++;
    }

    if (a.status === "completed") {
      completedCount++;
      for (const s of matched) {
        revenue += Number(s.price || 0);
      }
      if (!last || new Date(a.starts_at) > new Date(last)) {
        last = a.starts_at;
      }
    }
  }

  return { completedCount, plannedCount, revenue, last };
}

/** Appointments that include the given service (excluding reschedule placeholders), newest first. */
export function serviceAppointments(appointments: readonly AppointmentFull[], serviceId: string) {
  return appointments
    .filter((a) => a.status !== "rescheduled" && a.services.some((s) => s.service_id === serviceId))
    .sort((a, b) => new Date(b.starts_at).getTime() - new Date(a.starts_at).getTime());
}

import type { AppointmentStatus } from "./types";

export const isCancellation = (status: string) => status === "cancelled_by_master" || status === "cancelled_by_client";
export const isCalendarAppointment = (status: string) => status === "planned" || status === "completed";
export function countAppointmentStatuses(appointments: readonly { status: string }[]) {
  return {
    planned: appointments.filter((a) => a.status === "planned").length,
    completed: appointments.filter((a) => a.status === "completed").length,
  };
}
export type CancellationFilter = "all" | "cancelled_by_master" | "cancelled_by_client";
export function filterCancellations<T extends { status: string }>(appointments: T[], filter: CancellationFilter): T[] {
  return appointments.filter((a) => isCancellation(a.status) && (filter === "all" || a.status === filter));
}
export function normalizeAppointmentStatus(status: string): AppointmentStatus {
  if (status === "confirmed") return "planned";
  if (status === "cancelled") return "cancelled_by_master";
  if (status === "archived") return "completed";
  if (status === "completed" || status === "cancelled_by_master" || status === "cancelled_by_client" || status === "rescheduled") return status;
  return "planned";
}
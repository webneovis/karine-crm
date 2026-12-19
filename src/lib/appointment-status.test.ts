import { test } from "node:test";
import assert from "node:assert/strict";
import { countAppointmentStatuses, filterCancellations, isCalendarAppointment, normalizeAppointmentStatus } from "./appointment-status";
import { groupCalendarAppointments, nextUpcomingAppointment } from "./calendar";
import { findConflict } from "./scheduling";
import type { AppointmentFull } from "./types";

const statuses = ["planned", "completed", "cancelled_by_master", "cancelled_by_client", "rescheduled"] as const;
const appointments = statuses.map((status, i) => ({ id: String(i), status, starts_at: new Date(2026, 9, 21, 10 + i).toISOString(), ends_at: new Date(2026, 9, 21, 11 + i).toISOString() })) as AppointmentFull[];
test("summary counts planned and completed separately, excluding cancellations and reschedules", () => {
  assert.deepEqual(countAppointmentStatuses([...appointments, appointments[0]!]), { planned: 2, completed: 1 });
  assert.deepEqual(countAppointmentStatuses([]), { planned: 0, completed: 0 });
});
test("journal includes only the two cancellation reasons", () => {
  assert.deepEqual(filterCancellations(appointments, "all").map((a) => a.status), ["cancelled_by_master", "cancelled_by_client"]);
});
test("master filter excludes client cancellations", () => {
  assert.deepEqual(filterCancellations(appointments, "cancelled_by_master").map((a) => a.id), ["2"]);
});
test("client filter excludes master cancellations", () => {
  assert.deepEqual(filterCancellations(appointments, "cancelled_by_client").map((a) => a.id), ["3"]);
});
for (const status of statuses) test(`calendar counts ${status} correctly`, () => {
  assert.equal(isCalendarAppointment(status), status === "planned" || status === "completed");
  assert.equal(groupCalendarAppointments(appointments.filter((a) => a.status === status)).get("2026-10-21")?.length ?? 0, status === "planned" || status === "completed" ? 1 : 0);
});
test("reschedule removes source count and adds planned destination once", () => {
  const source = appointments[0];
  assert.ok(source);
  const moved = [{ ...source, status: "rescheduled" }, { ...source, id: "new", starts_at: new Date(2026, 9, 22, 10).toISOString(), status: "planned" }] as AppointmentFull[];
  assert.equal(groupCalendarAppointments(moved).has("2026-10-21"), false);
  assert.equal(groupCalendarAppointments(moved).get("2026-10-22")?.length, 1);
});
test("countdown only selects planned appointments", () => {
  assert.equal(nextUpcomingAppointment(appointments, new Date(2026, 9, 21, 9))?.id, "0");
  assert.equal(nextUpcomingAppointment(appointments.slice(1), new Date(2026, 9, 21, 9)), null);
});
test("legacy statuses normalize without losing cancellation visibility", () => {
  assert.equal(normalizeAppointmentStatus("confirmed"), "planned");
  assert.equal(normalizeAppointmentStatus("cancelled"), "cancelled_by_master");
  assert.equal(normalizeAppointmentStatus("archived"), "completed");
});
test("cancelled and transferred originals do not block available times", () => {
  for (const a of appointments) {
    const result = findConflict({ start: new Date(a.starts_at), end: new Date(a.ends_at), appointments: [a], workDays: [], blocks: [] });
    assert.equal(result === null, !isCalendarAppointment(a.status));
  }
});
import { test } from "node:test";
import assert from "node:assert/strict";
import { formatCountdown, nextUpcomingAppointment } from "./calendar";
import type { AppointmentFull } from "./types";

const ap = (id: string, h: number, m: number, status = "planned") =>
  ({ id, status, starts_at: new Date(2026, 9, 20, h, m).toISOString(), services: [], client: null }) as unknown as AppointmentFull;

test("countdown formats full minutes", () => {
  assert.equal(formatCountdown(25 * 60000 + 59000), "25 мин.");
  assert.equal(formatCountdown(135 * 60000), "2 ч. 15 мин.");
  assert.equal(formatCountdown(60 * 60000), "1 ч.");
});

test("next appointment skips started, cancelled and completed", () => {
  const now = new Date(2026, 9, 20, 12, 0);
  const list = [ap("a", 11, 0), ap("b", 13, 0, "cancelled"), ap("c", 14, 0, "completed"), ap("d", 15, 0), ap("e", 14, 30)];
  assert.equal(nextUpcomingAppointment(list, now)?.id, "e");
  assert.equal(nextUpcomingAppointment(list, new Date(2026, 9, 20, 16, 0)), null);
});

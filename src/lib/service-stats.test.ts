import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { serviceStats } from "./service-stats";
import type { AppointmentFull, AppointmentStatus } from "./types";

const now = new Date("2026-10-22T12:00:00Z");

function makeAppt(
  status: AppointmentStatus,
  starts_at: string,
  services: Array<{ service_id: string | null; price: number }>,
): AppointmentFull {
  return {
    id: crypto.randomUUID(),
    client_id: "c1",
    comment: null,
    created_at: starts_at,
    ends_at: starts_at,
    legacy_status: null,
    location: "home",
    rescheduled_from_id: null,
    starts_at,
    status,
    total_duration: 60,
    total_price: services.reduce((s, x) => s + x.price, 0),
    updated_at: starts_at,
    user_id: "u1",
    client: null,
    services: services.map((s, idx) => ({
      id: `as-${idx}`,
      appointment_id: "a1",
      color: "#8aa6c1",
      created_at: starts_at,
      duration_min: 60,
      name: "Service",
      price: s.price,
      service_id: s.service_id,
      user_id: "u1",
    })),
  };
}

describe("service stats", () => {
  test("sums revenue from all completed appointments for the service", () => {
    const res = serviceStats(
      [
        makeAppt("completed", "2026-10-01T10:00:00Z", [
          { service_id: "s1", price: 800 },
          { service_id: "s2", price: 200 },
        ]),
        makeAppt("completed", "2026-10-30T10:00:00Z", [{ service_id: "s1", price: 950 }]),
        makeAppt("planned", "2026-10-25T10:00:00Z", [{ service_id: "s1", price: 700 }]),
        makeAppt("cancelled_by_client", "2026-10-05T10:00:00Z", [{ service_id: "s1", price: 600 }]),
      ],
      "s1",
      now,
    );

    assert.deepEqual(res, {
      completedCount: 2,
      plannedCount: 1,
      revenue: 1750,
      last: "2026-10-30T10:00:00Z",
    });
  });

  test("returns zero revenue when there are no completed appointments", () => {
    const res = serviceStats(
      [makeAppt("planned", "2026-10-25T10:00:00Z", [{ service_id: "s1", price: 700 }])],
      "s1",
      now,
    );

    assert.deepEqual(res, {
      completedCount: 0,
      plannedCount: 1,
      revenue: 0,
      last: null,
    });
  });
});

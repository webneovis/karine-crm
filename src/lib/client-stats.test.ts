import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { clientHistory, clientStats } from "./client-stats";

const now = new Date("2026-10-22T12:00:00Z");
const a = (status: string, starts_at: string, total_price = 100, client_id = "c1") => ({ status, starts_at, total_price, client_id });

describe("client stats", () => {
  test("counts all completed visits regardless of time", () => {
    const s = clientStats(
      [
        a("completed", "2026-10-01T10:00:00Z", 500),
        a("completed", "2026-10-10T10:00:00Z", 700),
        a("completed", "2026-10-30T10:00:00Z", 400),
        a("cancelled_by_client", "2026-10-15T10:00:00Z", 900),
        a("planned", "2026-10-30T10:00:00Z", 300),
        a("completed", "2026-10-05T10:00:00Z", 999, "c2"),
      ],
      "c1",
      now,
    );
    assert.deepEqual(s, { visits: 3, spent: 1600, last: "2026-10-30T10:00:00Z" });
  });
  test("no visits gives zero and no last date", () => {
    assert.deepEqual(clientStats([], "c1", now), { visits: 0, spent: 0, last: null });
  });
  test("history excludes future, newest first, max 10", () => {
    const list = Array.from({ length: 12 }, (_, i) => a("completed", `2026-09-${String(i + 1).padStart(2, "0")}T10:00:00Z`));
    list.push(a("planned", "2026-11-01T10:00:00Z"));
    const h = clientHistory(list, "c1", now);
    assert.equal(h.length, 10);
    assert.equal(h[0]!.starts_at, "2026-09-12T10:00:00Z");
  });
});

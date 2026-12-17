import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { breakTimeError, calendarDayKind, calendarDays, calendarMonthSummary, canAddCalendarAppointment, centeredWeekDays, groupCalendarAppointments, moveCalendar, scheduleAppointmentIntervals, toggleWorkDay, workHoursError } from "./calendar";
import { toDayKey } from "./format";
import type { AppointmentFull, WorkDay } from "./types";

describe("calendar rules", () => {
  test("has day, week, month and year ranges", () => {
    const date = new Date(2026, 9, 21);
    assert.deepEqual(calendarDays(date, "day").map(toDayKey), ["2026-10-21"]);
    const week = calendarDays(date, "week");
    assert.equal(week.length, 7);
    assert.equal(toDayKey(week[0] ?? date), "2026-10-19");
    assert.equal(toDayKey(week[6] ?? date), "2026-10-25");
    assert.equal(calendarDays(date, "month").length, 42);
    const year = calendarDays(date, "year");
    assert.equal(year.length, 12);
    assert.equal(toDayKey(year[0] ?? date), "2026-01-01");
    assert.equal(toDayKey(year[11] ?? date), "2026-12-01");
  });

  test("centers a rolling seven-day range on today across month boundaries", () => {
    const days = centeredWeekDays(new Date(2026, 11, 17, 16, 13));
    assert.deepEqual(days.map(toDayKey), [
      "2026-12-14",
      "2026-12-15",
      "2026-12-16",
      "2026-12-17",
      "2026-12-18",
      "2026-12-19",
      "2026-12-20",
    ]);
    assert.deepEqual(centeredWeekDays(new Date(2027, 0, 1)).map(toDayKey), [
      "2026-12-29",
      "2026-12-30",
      "2026-12-31",
      "2027-01-01",
      "2027-01-02",
      "2027-01-03",
      "2027-01-04",
    ]);
  });

  test("distinguishes saved working and nonworking dates without inventing a schedule", () => {
    const schedule = [{ day: "2026-10-19", is_working: true }, { day: "2026-10-20", is_working: false }];
    assert.equal(calendarDayKind("2026-10-19", schedule), "working");
    assert.equal(calendarDayKind("2026-10-20", schedule), "off");
    assert.equal(calendarDayKind("2026-10-21", schedule), "unscheduled");
  });

  test("first toggle changes unset to working", () => {
    assert.equal(calendarDayKind("2026-11-01", []), "unscheduled");
    assert.equal(toggleWorkDay("2026-11-01", []).is_working, true);
  });

  test("working toggles to off and off toggles back to working", () => {
    const day = toggleWorkDay("2026-11-01", []);
    const off = toggleWorkDay(day.day, [day as WorkDay]);
    assert.equal(off.is_working, false);
    assert.equal(toggleWorkDay(day.day, [off as WorkDay]).is_working, true);
  });

  test("toggles preserve hours and breaks without changing another day", () => {
    const schedule = [
      { day: "2026-11-01", is_working: true, start_time: "08:30:00", end_time: "17:45:00", break_start: "12:00:00", break_end: "12:30:00" },
      { day: "2026-11-02", is_working: false },
    ] as WorkDay[];
    const before = structuredClone(schedule);
    assert.deepEqual(toggleWorkDay("2026-11-01", schedule), { ...schedule[0], is_working: false });
    assert.deepEqual(schedule, before);
    assert.equal(calendarDayKind("2026-11-02", schedule), "off");
    assert.equal(calendarDayKind("2026-11-03", schedule), "unscheduled");
  });

  test("month grid aligns Mondays and includes every November date", () => {
    const dates = calendarDays(new Date(2026, 10, 1), "month");
    assert.equal(dates[0]?.getDay(), 1);
    assert.equal(toDayKey(dates[0] ?? new Date()), "2026-10-26");
    assert.equal(dates.filter((day) => day.getMonth() === 10).length, 30);
  });

  test("month navigation crosses years in both directions", () => {
    assert.equal(toDayKey(moveCalendar(new Date(2026, 11, 1), "month", 1)), "2027-01-01");
    assert.equal(toDayKey(moveCalendar(new Date(2027, 0, 1), "month", -1)), "2026-12-01");
  });

  test("counts only calendar appointments and sorts selected-day details by time", () => {
    const appointments = [
      { id: "late", starts_at: new Date(2026, 9, 19, 14).toISOString(), status: "planned" },
      { id: "early", starts_at: new Date(2026, 9, 19, 10).toISOString(), status: "completed" },
      { id: "cancelled", starts_at: new Date(2026, 9, 19, 12).toISOString(), status: "cancelled_by_master" },
      { id: "client-cancelled", starts_at: new Date(2026, 9, 19, 13).toISOString(), status: "cancelled_by_client" },
      { id: "rescheduled", starts_at: new Date(2026, 9, 19, 15).toISOString(), status: "rescheduled" },
      { id: "next", starts_at: new Date(2026, 9, 20, 10).toISOString(), status: "completed" },
    ] as AppointmentFull[];
    const days = groupCalendarAppointments(appointments);
    assert.deepEqual(days.get("2026-10-19")?.map((appointment) => appointment.id), ["early", "late"]);
    assert.equal(days.get("2026-10-20")?.length, 1);
    assert.equal(days.has("2026-10-21"), false);
  });

  test("moves each view by its period and clamps month ends", () => {
    const date = new Date(2026, 0, 31);
    assert.equal(toDayKey(moveCalendar(date, "day", 1)), "2026-02-01");
    assert.equal(toDayKey(moveCalendar(date, "week", -1)), "2026-01-24");
    assert.equal(toDayKey(moveCalendar(date, "month", 1)), "2026-02-28");
    assert.equal(toDayKey(moveCalendar(new Date(2026, 5, 15), "year", 1)), "2027-06-15");
    assert.equal(toDayKey(moveCalendar(new Date(2026, 5, 15), "year", -1)), "2025-06-15");
  });

  test("summarizes month appointments and working days for year view", () => {
    const appointments = [
      { id: "a1", starts_at: new Date(2026, 11, 2, 10).toISOString(), status: "planned" },
      { id: "a2", starts_at: new Date(2026, 11, 15, 12).toISOString(), status: "completed" },
      { id: "a3", starts_at: new Date(2026, 10, 20, 12).toISOString(), status: "planned" },
    ] as AppointmentFull[];
    const byDay = groupCalendarAppointments(appointments);
    const schedule = [
      { day: "2026-12-02", is_working: true },
      { day: "2026-12-03", is_working: false },
      { day: "2026-12-10", is_working: true },
      { day: "2026-11-20", is_working: true },
    ];
    assert.deepEqual(calendarMonthSummary(2026, 11, byDay, schedule), { appointments: 2, workingDays: 2 });
    assert.deepEqual(calendarMonthSummary(2026, 9, byDay, schedule), { appointments: 0, workingDays: 0 });
  });

  test("allows adding appointments only on today or future working days", () => {
    const schedule = [
      { day: "2026-10-18", is_working: true },
      { day: "2026-10-19", is_working: true },
      { day: "2026-10-20", is_working: false },
      { day: "2026-10-22", is_working: true },
    ];
    const today = "2026-10-19";
    assert.equal(canAddCalendarAppointment("2026-10-18", schedule, today), false);
    assert.equal(canAddCalendarAppointment("2026-10-17", schedule, today), false);
    assert.equal(canAddCalendarAppointment("2026-10-19", schedule, today), true);
    assert.equal(canAddCalendarAppointment("2026-10-20", schedule, today), false);
    assert.equal(canAddCalendarAppointment("2026-10-21", schedule, today), false);
    assert.equal(canAddCalendarAppointment("2026-10-22", schedule, today), true);
  });
});
import { timelineAppointments, timelinePosition } from "./calendar";

describe("schedule validators", () => {
  test("break cannot overlap an appointment, but may touch its boundary", () => {
    const appointments = [{ start_time: "14:00", end_time: "15:00" }];
    assert.equal(breakTimeError("13:30", "14:30", "10:00", "19:00", [], appointments), "Перерыв пересекается с записью.");
    assert.equal(breakTimeError("13:00", "14:00", "10:00", "19:00", [], appointments), null);
  });
  test("only occupied appointments on the selected day block breaks", () => {
    const appointments = [
      { starts_at: new Date(2026, 11, 2, 13).toISOString(), ends_at: new Date(2026, 11, 2, 14).toISOString(), status: "planned" },
      { starts_at: new Date(2026, 11, 2, 15).toISOString(), ends_at: new Date(2026, 11, 2, 16).toISOString(), status: "completed" },
      { starts_at: new Date(2026, 11, 2, 17).toISOString(), ends_at: new Date(2026, 11, 2, 18).toISOString(), status: "cancelled_by_client" },
      { starts_at: new Date(2026, 11, 3, 13).toISOString(), ends_at: new Date(2026, 11, 3, 14).toISOString(), status: "planned" },
    ] as AppointmentFull[];
    assert.deepEqual(scheduleAppointmentIntervals(appointments, "2026-12-02"), [{ start_time: "13:00", end_time: "14:00" }, { start_time: "15:00", end_time: "16:00" }]);
  });
  test("malformed break times are rejected", () => {
    assert.equal(breakTimeError("25:00", "26:00", "10:00", "19:00", []), "Укажите корректное время.");
  });
  test("work hours require start before end", () => {
    assert.equal(workHoursError("10:00", "19:00"), null);
    assert.equal(workHoursError("19:00", "10:00"), "Время окончания должно быть позже времени начала.");
    assert.equal(workHoursError("10:00", "10:00"), "Время окончания должно быть позже времени начала.");
    assert.equal(workHoursError("", "19:00"), "Укажите время начала и окончания рабочего дня.");
  });

  test("breaks stay inside work hours and never overlap", () => {
    assert.equal(breakTimeError("13:00", "14:00", "10:00", "19:00", []), null);
    assert.equal(breakTimeError("14:00", "13:00", "10:00", "19:00", []), "Время окончания перерыва должно быть позже времени начала.");
    assert.equal(breakTimeError("09:00", "10:30", "10:00", "19:00", []), "Перерыв должен быть в пределах рабочих часов.");
    assert.equal(breakTimeError("18:30", "20:00", "10:00", "19:00", []), "Перерыв должен быть в пределах рабочих часов.");
    const others = [{ start_time: "13:00", end_time: "14:00" }];
    assert.equal(breakTimeError("13:30", "15:00", "10:00", "19:00", others), "Перерыв пересекается с другим перерывом.");
    assert.equal(breakTimeError("14:00", "15:00", "10:00", "19:00", others), null);
  });
});

describe("daily timeline", () => {
  test("shows only the selected day's planned and completed appointments in chronological order", () => {
    const appointments = [
      { id: "today", starts_at: new Date(2026, 11, 17, 12).toISOString(), status: "planned" },
      { id: "future-late", starts_at: new Date(2026, 11, 18, 15).toISOString(), status: "completed" },
      { id: "future-early", starts_at: new Date(2026, 11, 18, 10).toISOString(), status: "planned" },
      { id: "cancelled", starts_at: new Date(2026, 11, 18, 11).toISOString(), status: "cancelled_by_client" },
      { id: "past", starts_at: new Date(2026, 11, 16, 9).toISOString(), status: "completed" },
    ] as AppointmentFull[];
    assert.deepEqual(timelineAppointments(appointments, "2026-12-17").map(a => a.id), ["today"]);
    assert.deepEqual(timelineAppointments(appointments, "2026-12-18").map(a => a.id), ["future-early", "future-late"]);
    assert.deepEqual(timelineAppointments(appointments, "2026-12-16").map(a => a.id), ["past"]);
    assert.deepEqual(timelineAppointments(appointments, "2026-12-19"), []);
  });
  test("13:26 sits proportionally between 13:00 and 14:00 and hides outside hours", () => {
    const pos = timelinePosition(13 * 60 + 26, 9 * 60, 18 * 60);
    assert.ok(pos !== null && Math.abs(pos - (266 / 540)) < 1e-9);
    assert.equal(timelinePosition(8 * 60, 9 * 60, 18 * 60), null);
    assert.equal(timelinePosition(19 * 60, 9 * 60, 18 * 60), null);
  });
});

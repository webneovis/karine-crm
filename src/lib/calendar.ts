import { addMonths, addYears } from "date-fns";
import { addDays, startOfMonth, startOfWeek, timeToMinutes, toDayKey } from "./format";
import type { AppointmentFull, WorkDay } from "./types";
import { isCalendarAppointment } from "./appointment-status";

export type CalendarView = "day" | "week" | "month" | "year";

export function calendarDays(date: Date, view: CalendarView): Date[] {
  if (view === "day") return [date];
  if (view === "year") {
    const year = date.getFullYear();
    return Array.from({ length: 12 }, (_, month) => new Date(year, month, 1));
  }
  const start = startOfWeek(view === "month" ? startOfMonth(date) : date);
  return Array.from({ length: view === "month" ? 42 : 7 }, (_, i) => addDays(start, i));
}

/** Seven consecutive dates with the given day in the middle. */
export function centeredWeekDays(date: Date): Date[] {
  return Array.from({ length: 7 }, (_, index) => addDays(date, index - 3));
}

export function moveCalendar(date: Date, view: CalendarView, direction: number): Date {
  if (view === "month") return addMonths(date, direction);
  if (view === "year") return addYears(date, direction);
  return addDays(date, direction * (view === "week" ? 7 : 1));
}

/** Appointment and working-day counts for a calendar month (0-based month index). */
export function calendarMonthSummary(
  year: number,
  month: number,
  appointmentsByDay: Map<string, AppointmentFull[]>,
  workDays: Pick<WorkDay, "day" | "is_working">[],
) {
  const prefix = `${year}-${String(month + 1).padStart(2, "0")}-`;
  let appointments = 0;
  for (const [dayKey, list] of appointmentsByDay) {
    if (dayKey.startsWith(prefix)) appointments += list.length;
  }
  let workingDays = 0;
  for (const entry of workDays) {
    if (entry.is_working && entry.day.startsWith(prefix)) workingDays++;
  }
  return { appointments, workingDays };
}

export function groupCalendarAppointments(appointments: AppointmentFull[]) {
  const map = new Map<string, AppointmentFull[]>();
  for (const appointment of appointments) {
    if (!isCalendarAppointment(appointment.status)) continue;
    const key = toDayKey(new Date(appointment.starts_at));
    const list = map.get(key) ?? [];
    list.push(appointment);
    map.set(key, list);
  }
  for (const list of map.values()) list.sort((a, b) => new Date(a.starts_at).getTime() - new Date(b.starts_at).getTime());
  return map;
}

export function calendarDayKind(day: string, workDays: Pick<WorkDay, "day" | "is_working">[]) {
  const schedule = workDays.find((entry) => entry.day === day);
  return schedule ? (schedule.is_working ? "working" : "off") : "unscheduled";
}

/** Whether a new appointment can be added from the calendar: requires a working schedule and not a past date. */
export function canAddCalendarAppointment(
  dayKey: string,
  workDays: Pick<WorkDay, "day" | "is_working">[],
  todayKey: string,
) {
  return dayKey >= todayKey && calendarDayKind(dayKey, workDays) === "working";
}

const DEFAULT_WORK_START_KEY = "karine_default_work_start";
const DEFAULT_WORK_END_KEY = "karine_default_work_end";

export function getDefaultWorkHours(): { start: string; end: string } {
  if (typeof window === "undefined") {
    return { start: "10:00", end: "19:00" };
  }
  return {
    start: window.localStorage.getItem(DEFAULT_WORK_START_KEY) || "10:00",
    end: window.localStorage.getItem(DEFAULT_WORK_END_KEY) || "19:00",
  };
}

export function setDefaultWorkHours(start: string, end: string) {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(DEFAULT_WORK_START_KEY, start);
  window.localStorage.setItem(DEFAULT_WORK_END_KEY, end);
}

/** Toggle only this day's state, preserving any saved hours and breaks. */
export function toggleWorkDay(day: string, workDays: WorkDay[]) {
  const saved = workDays.find((entry) => entry.day === day);
  const defaults = getDefaultWorkHours();
  return {
    day,
    is_working: saved ? !saved.is_working : true,
    start_time: saved?.start_time ?? defaults.start,
    end_time: saved?.end_time ?? defaults.end,
    break_start: saved?.break_start ?? null,
    break_end: saved?.break_end ?? null,
  };
}
/** Ошибка интервала рабочих часов или null, если интервал корректен. */
export function workHoursError(start: string, end: string): string | null {
  if (!start || !end) return "Укажите время начала и окончания рабочего дня.";
  if (timeToMinutes(end) <= timeToMinutes(start)) return "Время окончания должно быть позже времени начала.";
  return null;
}

/** Ошибка перерыва или null: конец позже начала, внутри рабочих часов, без пересечений. */
export function breakTimeError(
  start: string,
  end: string,
  workStart: string,
  workEnd: string,
  others: Array<{ start_time: string; end_time: string }>,
  appointments: Array<{ start_time: string; end_time: string }> = [],
): string | null {
  if (!start || !end) return "Укажите время начала и окончания перерыва.";
  if (![start, end, workStart, workEnd].every((time) => /^(?:[01]\d|2[0-3]):[0-5]\d(?::[0-5]\d)?$/.test(time))) return "Укажите корректное время.";
  const s = timeToMinutes(start);
  const e = timeToMinutes(end);
  if (e <= s) return "Время окончания перерыва должно быть позже времени начала.";
  if (s < timeToMinutes(workStart) || e > timeToMinutes(workEnd)) return "Перерыв должен быть в пределах рабочих часов.";
  for (const other of others) {
    if (s < timeToMinutes(other.end_time) && e > timeToMinutes(other.start_time)) return "Перерыв пересекается с другим перерывом.";
  }
  if (appointments.some((appointment) => s < timeToMinutes(appointment.end_time) && e > timeToMinutes(appointment.start_time))) return "Перерыв пересекается с записью.";
  return null;
}

export function scheduleAppointmentIntervals(appointments: AppointmentFull[], day: string) {
  const start = new Date(`${day}T00:00:00`);
  const end = new Date(start);
  end.setDate(end.getDate() + 1);
  const localTime = (date: Date) => `${String(date.getHours()).padStart(2, "0")}:${String(date.getMinutes()).padStart(2, "0")}`;
  return appointments.filter((appointment) => isCalendarAppointment(appointment.status) && new Date(appointment.starts_at) < end && new Date(appointment.ends_at) > start).map((appointment) => ({
    start_time: new Date(appointment.starts_at) <= start ? "00:00" : localTime(new Date(appointment.starts_at)),
    end_time: new Date(appointment.ends_at) >= end ? "24:00" : localTime(new Date(appointment.ends_at)),
  }));
}

/** Position (0..1) of a minute mark inside a working range, or null when outside it. */
export function timelinePosition(minute: number, startMin: number, endMin: number): number | null {
  if (endMin <= startMin || minute < startMin || minute > endMin) return null;
  return (minute - startMin) / (endMin - startMin);
}

/** Appointments that occupy time on the daily timeline (cancelled/archived excluded). */
export function timelineAppointments(appointments: AppointmentFull[], dayKey: string) {
  return groupCalendarAppointments(appointments).get(dayKey) ?? [];
}

/** Next today's appointment that hasn't started yet (skips cancelled/completed/archived). */
export function nextUpcomingAppointment(appointments: AppointmentFull[], now: Date) {
  const today = toDayKey(now);
  return appointments
    .filter((a) => a.status === "planned")
    .filter((a) => toDayKey(new Date(a.starts_at)) === today && new Date(a.starts_at).getTime() > now.getTime())
    .sort((a, b) => new Date(a.starts_at).getTime() - new Date(b.starts_at).getTime())[0] ?? null;
}

/** Full minutes left formatted as "2 ч. 15 мин.", "1 ч.", "25 мин." */
export function formatCountdown(ms: number) {
  const total = Math.max(0, Math.floor(ms / 60000));
  const h = Math.floor(total / 60);
  const m = total % 60;
  if (h && m) return `${h} ч. ${m} мин.`;
  if (h) return `${h} ч.`;
  return `${m} мин.`;
}

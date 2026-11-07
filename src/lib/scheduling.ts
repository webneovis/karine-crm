import type { AppointmentFull, TimeBlock, WorkDay } from "./types";
import { formatTime, minutesToTime, timeToMinutes, toDayKey } from "./format";

export type ConflictInput = {
  start: Date;
  end: Date;
  appointmentId?: string;
  appointments: AppointmentFull[];
  workDays: WorkDay[];
  blocks: TimeBlock[];
};

const BLOCKING_STATUSES = new Set(["planned", "completed"]);

/** Возвращает текст ошибки или null, если время свободно. */
export function findConflict({
  start,
  end,
  appointmentId,
  appointments,
  workDays,
  blocks,
}: ConflictInput): string | null {
  if (end <= start) return "Время окончания должно быть позже времени начала.";

  const dayKey = toDayKey(start);
  if (toDayKey(end) !== dayKey) {
    return "Запись не может переходить на следующий день.";
  }

  const workDay = workDays.find((d) => d.day === dayKey);
  const startMin = start.getHours() * 60 + start.getMinutes();
  const endMin = end.getHours() * 60 + end.getMinutes();

  if (workDay) {
    if (!workDay.is_working) {
      return "Этот день отмечен как выходной. Измените рабочий график, чтобы записать клиента.";
    }
    const from = timeToMinutes(workDay.start_time);
    const to = timeToMinutes(workDay.end_time);
    if (startMin < from || endMin > to) {
      return `Запись выходит за рабочее время (${minutesToTime(from)}–${minutesToTime(to)}).`;
    }
    if (workDay.break_start && workDay.break_end) {
      const bs = timeToMinutes(workDay.break_start);
      const be = timeToMinutes(workDay.break_end);
      if (startMin < be && endMin > bs) {
        return `Запись пересекается с перерывом (${minutesToTime(bs)}–${minutesToTime(be)}).`;
      }
    }
  }

  for (const block of blocks.filter((b) => b.day === dayKey)) {
    const bs = timeToMinutes(block.start_time);
    const be = timeToMinutes(block.end_time);
    if (startMin < be && endMin > bs) {
      return `Время занято нерабочим интервалом ${minutesToTime(bs)}–${minutesToTime(be)}${
        block.title ? ` (${block.title})` : ""
      }.`;
    }
  }

  for (const appt of appointments) {
    if (appt.id === appointmentId) continue;
    if (!BLOCKING_STATUSES.has(appt.status)) continue;
    const s = new Date(appt.starts_at);
    const e = new Date(appt.ends_at);
    if (start < e && end > s) {
      const name = appt.client
        ? `${appt.client.first_name} ${appt.client.last_name ?? ""}`.trim()
        : "другой клиент";
      return `Пересечение с записью ${formatTime(s)}–${formatTime(e)} (${name}).`;
    }
  }

  return null;
}

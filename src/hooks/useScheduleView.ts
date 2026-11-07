import { useEffect, useState } from "react";

export type ScheduleViewMode = "timeline" | "feed";

const STORAGE_KEY = "schedule-view-mode";

/** Выбранный способ отображения расписания (таймлайн/лента), сохраняется между сессиями. */
export function useScheduleView(): [ScheduleViewMode, (mode: ScheduleViewMode) => void] {
  const [mode, setMode] = useState<ScheduleViewMode>("timeline");

  useEffect(() => {
    const saved = window.localStorage.getItem(STORAGE_KEY);
    if (saved === "feed" || saved === "timeline") setMode(saved);
  }, []);

  const change = (next: ScheduleViewMode) => {
    setMode(next);
    window.localStorage.setItem(STORAGE_KEY, next);
  };

  return [mode, change];
}

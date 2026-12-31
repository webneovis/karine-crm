import type { Database } from "@/integrations/supabase/types";

export type Tables = Database["public"]["Tables"];
export type Profile = Tables["profiles"]["Row"];
export type ServiceCategory = Tables["service_categories"]["Row"];
export type Service = Tables["services"]["Row"];
export type Client = Tables["clients"]["Row"];
export type Appointment = Tables["appointments"]["Row"];
export type AppointmentService = Tables["appointment_services"]["Row"];
export type WorkDay = Tables["work_days"]["Row"];
export type TimeBlock = Tables["time_blocks"]["Row"];
export type Reminder = Tables["reminders"]["Row"];

export type AppointmentStatus = "planned" | "completed" | "cancelled_by_master" | "cancelled_by_client" | "rescheduled";
export type LashType = Database["public"]["Enums"]["lash_type"];

export type AppointmentFull = Omit<Appointment, "status"> & {
  status: AppointmentStatus;
  client: Client | null;
  services: AppointmentService[];
};

export const STATUS_LABELS: Record<AppointmentStatus, string> = {
  planned: "Запланирована",
  completed: "Завершена",
  cancelled_by_master: "Отменена мною",
  cancelled_by_client: "Отменена клиентом",
  rescheduled: "Перенесена",
};

export const STATUS_TONE: Record<AppointmentStatus, string> = {
  planned: "bg-zinc-200/80 text-zinc-700 dark:bg-zinc-700/60 dark:text-zinc-300",
  completed: "bg-success/15 text-success",
  cancelled_by_master: "bg-destructive/12 text-destructive",
  cancelled_by_client: "bg-orange-500/15 text-orange-500 dark:text-orange-400",
  rescheduled: "bg-warning/20 text-warning-foreground",
};

export const LASH_LABELS: Record<LashType, string> = {
  light: "Лёгкие",
  medium: "Средние",
  heavy: "Тяжёлые",
};

export const SERVICE_COLORS = [
  "#8aa6c1",
  "#8fbcae",
  "#c9a88f",
  "#c19bb0",
  "#9d9fc4",
  "#b3ab86",
  "#7f9ea3",
  "#c78f8f",
];

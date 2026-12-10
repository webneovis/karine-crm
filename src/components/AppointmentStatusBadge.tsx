import {
  CalendarClock,
  CheckCircle2,
  Repeat,
  UserX,
  XCircle,
  type LucideIcon,
} from "lucide-react";
import { STATUS_LABELS, STATUS_TONE, type AppointmentStatus } from "@/lib/types";
import { cn } from "@/lib/utils";

const STATUS_ICONS: Record<AppointmentStatus, LucideIcon> = {
  planned: CalendarClock,
  completed: CheckCircle2,
  cancelled_by_master: XCircle,
  cancelled_by_client: UserX,
  rescheduled: Repeat,
};

/** Compact circular icon badge representing an appointment status. */
export function AppointmentStatusBadge({
  status,
  compact = false,
  className,
}: {
  status: AppointmentStatus;
  compact?: boolean;
  className?: string;
}) {
  const Icon = STATUS_ICONS[status];
  const label = STATUS_LABELS[status];

  return (
    <span
      role="img"
      aria-label={label}
      title={label}
      className={cn(
        "inline-flex shrink-0 items-center justify-center rounded-full",
        compact ? "size-5" : "size-6",
        STATUS_TONE[status],
        className,
      )}
    >
      <Icon className={compact ? "size-3" : "size-3.5"} strokeWidth={2} />
    </span>
  );
}

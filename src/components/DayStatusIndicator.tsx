import { cn } from "@/lib/utils";

export function DayStatusIndicator({ kind }: { kind: "working" | "off" | "unscheduled" }) {
  return <span aria-hidden="true" data-day-indicator={kind} className={cn(
    "inline-block size-2 shrink-0 rounded-full",
    kind === "working" ? "bg-success" : kind === "off" ? "bg-destructive" : "border border-muted-foreground bg-transparent",
  )} />;
}
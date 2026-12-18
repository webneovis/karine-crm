import { cn } from "@/lib/utils";

export type DayStatusKind = "working" | "off" | "unscheduled";

export function dayStatusCellClasses(kind: DayStatusKind, selected: boolean) {
  return cn(
    kind === "working" && "border-success/30 bg-success/10 hover:bg-success/20",
    kind === "off" && "border-destructive/30 bg-destructive/10 hover:bg-destructive/20",
    kind === "unscheduled" && "border-border bg-background hover:bg-muted/40",
    selected && "ring-2 ring-inset ring-primary",
  );
}

export function todayStatusMarkerClasses(kind: DayStatusKind) {
  return cn(
    "ring-2 ring-inset",
    kind === "working" ? "ring-success" : kind === "off" ? "ring-destructive" : "ring-muted-foreground/50",
  );
}

export function DayStatusIndicator({ kind }: { kind: DayStatusKind }) {
  return <span aria-hidden="true" data-day-indicator={kind} className={cn(
    "inline-block size-2 shrink-0 rounded-full",
    kind === "working" ? "bg-success" : kind === "off" ? "bg-destructive" : "border border-muted-foreground bg-transparent",
  )} />;
}

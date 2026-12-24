import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { CalendarClock, Clock, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/PageHeader";
import { AppointmentStatusBadge } from "@/components/AppointmentStatusBadge";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import { RescheduleDialog } from "@/components/dialogs/RescheduleDialog";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { useAppointments, useDeleteAppointment, useProfile } from "@/lib/api";
import { formatDateShort, formatDuration, formatMoney, formatTime } from "@/lib/format";
import type { AppointmentFull } from "@/lib/types";
import { filterCancellations, type CancellationFilter } from "@/lib/appointment-status";

export const Route = createFileRoute("/_authenticated/archive")({
  head: () => ({ meta: [
    { title: "Журнал отмен — Karine CRM" },
    { name: "description", content: "Отменённые мастером и клиентами записи, удаление и перенос на свободное время." },
    { property: "og:title", content: "Журнал отмен — Karine CRM" },
    { property: "og:description", content: "Отменённые мастером и клиентами записи, удаление и перенос на свободное время." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
  ] }),
  component: CancellationJournal,
});

function CancellationJournal() {
  const { data: appointments = [], isPending, error } = useAppointments();
  const { data: profile } = useProfile();
  const del = useDeleteAppointment();
  const [filter, setFilter] = useState<CancellationFilter>("all");
  const [rescheduling, setRescheduling] = useState<AppointmentFull | null>(null);
  const allCount = filterCancellations(appointments, "all").length;
  const masterCount = filterCancellations(appointments, "cancelled_by_master").length;
  const clientCount = filterCancellations(appointments, "cancelled_by_client").length;
  const items = filterCancellations(appointments, filter).slice().reverse();
  return <div className="animate-rise">
    <PageHeader title="Журнал отмен" />
    <ToggleGroup
      type="single"
      value={filter}
      onValueChange={(v) => { if (v === "all" || v === "cancelled_by_master" || v === "cancelled_by_client") setFilter(v); }}
      className="mb-6 flex w-full flex-nowrap justify-start gap-2 overflow-x-auto pb-1 scroll-slim"
      aria-label="Причина отмены"
    >
      <ToggleGroupItem value="all" className="shrink-0 whitespace-nowrap">Все отменённые ({allCount})</ToggleGroupItem>
      <ToggleGroupItem value="cancelled_by_master" className="shrink-0 whitespace-nowrap">Отменено мною ({masterCount})</ToggleGroupItem>
      <ToggleGroupItem value="cancelled_by_client" className="shrink-0 whitespace-nowrap">Отменено клиентом ({clientCount})</ToggleGroupItem>
    </ToggleGroup>
    {isPending ? <p className="text-sm text-muted-foreground">Загрузка…</p> : error ? <p role="alert" className="text-sm text-destructive">Не удалось загрузить записи: {error.message}</p> : items.length === 0 ? <p className="py-12 text-center text-muted-foreground">Отменённых записей пока нет</p> :
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {items.map((a) => (
          <article
            key={a.id}
            className="flex min-w-0 flex-col gap-2.5 rounded-xl border border-border bg-card p-4 text-left shadow-sm"
            aria-label={`Отмена: ${a.client?.first_name ?? "Клиент"}`}
          >

            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="inline-flex shrink-0 items-center gap-1.5 rounded-md bg-muted/70 px-2 py-0.5 text-xs font-semibold tabular-nums text-foreground">
                <Clock className="size-3.5" />
                {formatDateShort(a.starts_at)} · {formatTime(a.starts_at)}–{formatTime(a.ends_at)}
              </span>
              <AppointmentStatusBadge status={a.status} />
            </div>

            <div className="min-w-0 space-y-1">
              <h2 className="break-words text-base font-semibold leading-snug text-foreground">
                {a.client ? `${a.client.first_name} ${a.client.last_name ?? ""}`.trim() : "Клиент удалён"}
              </h2>
              <p className="break-words text-xs leading-relaxed text-muted-foreground sm:text-sm">
                {a.services.map((s) => s.name).join(", ") || "Без услуги"}
              </p>
              {a.comment && (
                <p className="mt-1.5 rounded-md bg-muted/40 px-2.5 py-1.5 whitespace-pre-wrap break-words text-xs text-muted-foreground">
                  {a.comment}
                </p>
              )}
            </div>

            <div className="flex items-center justify-between gap-2 border-t border-border/60 pt-1.5">
              <span className="text-xs font-medium text-muted-foreground">
                {formatDuration(a.total_duration)}
              </span>
              <span className="text-sm font-semibold tabular-nums text-foreground">
                {formatMoney(Number(a.total_price), profile?.currency)}
              </span>
            </div>

            <div className="mt-auto flex flex-wrap gap-2 border-t border-border/60 pt-3">
              <Button variant="outline" size="sm" onClick={() => setRescheduling(a)}>
                <CalendarClock className="mr-1.5 size-4" />Перенести
              </Button>
              <ConfirmDialog
                trigger={
                  <Button variant="outline" size="sm" disabled={del.isPending}>
                    <Trash2 className="mr-1.5 size-4" />Удалить
                  </Button>
                }
                title="Удалить запись?"
                description="Будет удалена только эта запись. Другие записи клиента останутся без изменений."
                destructive
                confirmLabel="Удалить"
                onConfirm={async () => {
                  try { await del.mutateAsync(a.id); toast.success("Запись удалена"); }
                  catch (e) { toast.error("Не удалось удалить запись", { description: e instanceof Error ? e.message : "Попробуйте снова" }); }
                }}
              />
            </div>
          </article>
        ))}
      </div>}
    <RescheduleDialog appointment={rescheduling} onClose={() => setRescheduling(null)} />
  </div>;
}

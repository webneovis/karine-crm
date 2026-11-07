import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { CalendarClock, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { PageHeader, StatusBadge } from "@/components/PageHeader";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import { RescheduleDialog } from "@/components/dialogs/RescheduleDialog";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { useAppointments, useDeleteAppointment, useProfile } from "@/lib/api";
import { formatDateShort, formatMoney, formatTime } from "@/lib/format";
import { STATUS_LABELS, STATUS_TONE, type AppointmentFull } from "@/lib/types";
import { filterCancellations, type CancellationFilter } from "@/lib/appointment-status";

export const Route = createFileRoute("/_authenticated/archive")({
  head: () => ({ meta: [
    { title: "Журнал отмен — Lash CRM" },
    { name: "description", content: "Отменённые мастером и клиентами записи, удаление и перенос на свободное время." },
    { property: "og:title", content: "Журнал отмен — Lash CRM" },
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
  const items = filterCancellations(appointments, filter).slice().reverse();
  return <div className="animate-rise">
    <PageHeader title="Журнал отмен" />
    <ToggleGroup type="single" value={filter} onValueChange={(v) => { if (v === "all" || v === "cancelled_by_master" || v === "cancelled_by_client") setFilter(v); }} className="mb-6 flex flex-wrap justify-start gap-2" aria-label="Причина отмены">
      <ToggleGroupItem value="all">Все отменённые</ToggleGroupItem>
      <ToggleGroupItem value="cancelled_by_master">Отменено мною</ToggleGroupItem>
      <ToggleGroupItem value="cancelled_by_client">Отменено клиентом</ToggleGroupItem>
    </ToggleGroup>
    {isPending ? <p className="text-sm text-muted-foreground">Загрузка…</p> : error ? <p role="alert" className="text-sm text-destructive">Не удалось загрузить записи: {error.message}</p> : items.length === 0 ? <p className="py-12 text-center text-muted-foreground">Отменённых записей пока нет</p> :
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {items.map((a) => <article key={a.id} className="flex min-w-0 flex-col gap-3 rounded-lg border border-border bg-card p-4" aria-label={`Отмена: ${a.client?.first_name ?? "Клиент"}`}>
          <div className="flex flex-wrap items-start justify-between gap-2">
            <h2 className="min-w-0 break-words font-semibold">{a.client?.first_name} {a.client?.last_name}</h2>
            <StatusBadge className={STATUS_TONE[a.status]}>{STATUS_LABELS[a.status]}</StatusBadge>
          </div>
          <p className="break-words text-sm">{a.services.map((s) => s.name).join(", ") || "Без услуги"}</p>
          <div className="flex flex-wrap justify-between gap-2 text-sm">
            <span className="text-muted-foreground">{formatDateShort(a.starts_at)} · {formatTime(a.starts_at)}–{formatTime(a.ends_at)}</span>
            <span className="font-medium">{formatMoney(Number(a.total_price), profile?.currency)}</span>
          </div>
          {a.comment && <p className="whitespace-pre-wrap break-words text-sm text-muted-foreground">{a.comment}</p>}
          <div className="mt-auto flex flex-wrap gap-2 border-t border-border pt-3">
            <Button variant="outline" onClick={() => setRescheduling(a)}><CalendarClock className="size-4" />Перенести</Button>
            <ConfirmDialog trigger={<Button variant="ghost" disabled={del.isPending}><Trash2 className="size-4" />Удалить</Button>} title="Удалить запись?" description="Будет удалена только эта запись. Другие записи клиента останутся без изменений." destructive confirmLabel="Удалить" onConfirm={async () => {
              try { await del.mutateAsync(a.id); toast.success("Запись удалена"); }
              catch (e) { toast.error("Не удалось удалить запись", { description: e instanceof Error ? e.message : "Попробуйте снова" }); }
            }} />
          </div>
        </article>)}
      </div>}
    <RescheduleDialog appointment={rescheduling} onClose={() => setRescheduling(null)} />
  </div>;
}

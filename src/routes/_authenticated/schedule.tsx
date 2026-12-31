import { useEffect, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { ChevronLeft, ChevronRight, Clock, Coffee, Pencil, Plus, Sofa, Trash2 } from "lucide-react";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import { BreakDialog } from "@/components/dialogs/BreakDialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { PageHeader } from "@/components/PageHeader";
import { DayStatusIndicator } from "@/components/DayStatusIndicator";
import {
  useAppointments,
  useDeleteTimeBlock,
  useSaveWorkDay,
  useTimeBlocks,
  useWorkDays,
} from "@/lib/api";
import { formatDayTitle, startOfMonth, toDayKey, WEEKDAYS_SHORT } from "@/lib/format";
import { calendarDayKind, calendarDays, moveCalendar, scheduleAppointmentIntervals, toggleWorkDay, workHoursError } from "@/lib/calendar";
import type { TimeBlock, WorkDay } from "@/lib/types";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/schedule")({
  head: () => ({ meta: [
    { title: "График — Karine CRM" },
    { name: "description", content: "Рабочие дни, часы приёма и перерывы мастера." },
    { property: "og:title", content: "График — Karine CRM" },
    { property: "og:description", content: "Рабочие дни, часы приёма и перерывы мастера." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
  ] }),
  component: SchedulePage,
});

const KIND_LABELS = { working: "Рабочий", off: "Выходной", unscheduled: "Не задан" } as const;

function SchedulePage() {
  const { data: workDays = [], isPending: loading, isError, refetch } = useWorkDays();
  const { data: blocks = [] } = useTimeBlocks();
  const { data: appointments = [] } = useAppointments();
  const saveDay = useSaveWorkDay();
  const [month, setMonth] = useState(() => startOfMonth(new Date()));
  const [selected, setSelected] = useState<string | null>(null);
  const [blockedDayWarning, setBlockedDayWarning] = useState(false);

  const days = calendarDays(month, "month");
  const todayKey = toDayKey(new Date());
  const selectedWorkDay = workDays.find((entry) => entry.day === selected);
  const selectedKind = selected ? calendarDayKind(selected, workDays) : null;
  const selectedBlocks = blocks.filter((block) => block.day === selected);

  const changeMonth = (direction: number) => {
    setMonth(moveCalendar(month, "month", direction));
    setSelected(null);
  };

  const toggleDay = (day: string) => {
    if (calendarDayKind(day, workDays) === "working" && scheduleAppointmentIntervals(appointments, day).length > 0) {
      setBlockedDayWarning(true);
      return;
    }
    saveDay.mutate(toggleWorkDay(day, workDays), {
      onError: (error) => toast.error("Не удалось сохранить день", { description: error.message }),
    });
  };

  return (
    <div className="animate-rise">
      <PageHeader title="Рабочий график" />
      <div className="mb-4 flex items-center justify-between gap-2">
        <Button variant="outline" size="icon" aria-label="Предыдущий месяц" onClick={() => changeMonth(-1)}><ChevronLeft className="size-4" /></Button>
        <h2 className="min-w-0 text-center text-sm font-semibold capitalize sm:text-lg" aria-live="polite">{month.toLocaleDateString("ru-RU", { month: "long", year: "numeric" })}</h2>
        <Button variant="outline" size="icon" aria-label="Следующий месяц" onClick={() => changeMonth(1)}><ChevronRight className="size-4" /></Button>
      </div>
      {isError && <div role="alert" className="mb-4 flex flex-wrap items-center gap-3 text-sm text-destructive">Не удалось загрузить график.<Button variant="outline" onClick={() => refetch()}>Повторить</Button></div>}
      {loading && <p role="status" className="mb-4 text-sm text-muted-foreground">Загрузка графика…</p>}
      <div className="rounded-xl border border-border bg-card p-2 sm:p-3" aria-label="Календарь рабочего графика" aria-busy={loading}>
        <div className="mb-1 grid grid-cols-7 gap-1 text-center text-xs font-medium text-muted-foreground sm:gap-1.5">
          {WEEKDAYS_SHORT.map((weekday) => <div key={weekday} className="py-1.5">{weekday}</div>)}
        </div>
        <div className="grid grid-cols-7 gap-1 sm:gap-1.5">
          {days.map((day) => {
            const key = toDayKey(day);
            const kind = calendarDayKind(key, workDays);
            const inMonth = day.getMonth() === month.getMonth();
            return (
              <div
                key={key}
                data-day={key}
                data-day-kind={loading || isError ? "unknown" : kind}
                className={cn(
                  "flex min-h-16 min-w-0 flex-col items-center justify-between gap-1 rounded-lg border p-1 transition-colors sm:min-h-20 sm:p-1.5",
                  kind === "working" && "border-success/30 bg-success/10",
                  kind === "off" && "border-destructive/30 bg-destructive/10",
                  kind === "unscheduled" && "border-border bg-background",
                  !inMonth && "opacity-45",
                  selected === key && "ring-2 ring-inset ring-primary",
                )}
              >
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label={`Настройки дня: ${formatDayTitle(day)}`}
                  aria-pressed={selected === key}
                  disabled={loading || isError}
                  onClick={() => setSelected(selected === key ? null : key)}
                  className={cn("size-7 shrink-0 rounded-full text-xs font-semibold sm:size-8 sm:text-sm", key === todayKey && "bg-primary text-primary-foreground hover:bg-primary/90")}
                >
                  {day.getDate()}
                </Button>
                <Switch
                  checked={kind === "working"}
                  disabled={loading || isError}
                  aria-label={`Рабочий день: ${formatDayTitle(day)}, ${KIND_LABELS[kind]}`}
                  onCheckedChange={() => toggleDay(key)}
                  className={cn(
                    "origin-center scale-90 sm:scale-100",
                    kind === "working" && "data-[state=checked]:bg-success",
                    kind === "off" && "data-[state=unchecked]:bg-destructive",
                    kind === "unscheduled" && "border-input data-[state=unchecked]:bg-muted",
                  )}
                />
              </div>
            );
          })}
        </div>
      </div>
      {selected && selectedKind && (
        <div className="mt-4"><DayPanel
          day={selected}
          kind={selectedKind}
          workDay={selectedWorkDay}
          blocks={selectedBlocks}
          onSaveHours={(input) => saveDay.mutate(input, {
            onError: (error) => toast.error("Не удалось сохранить часы", { description: error.message }),
          })}
        /></div>
      )}
      <AlertDialog open={blockedDayWarning} onOpenChange={setBlockedDayWarning}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Нельзя сделать день выходным</AlertDialogTitle>
            <AlertDialogDescription>
              На этот день были запланированы записи, поэтому его нельзя сделать выходным!
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogAction onClick={() => setBlockedDayWarning(false)}>Понятно</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

function DayPanel({
  day,
  kind,
  workDay,
  blocks,
  onSaveHours,
}: {
  day: string;
  kind: "working" | "off" | "unscheduled";
  workDay: WorkDay | undefined;
  blocks: TimeBlock[];
  onSaveHours: (input: { day: string; is_working: boolean; start_time: string; end_time: string; break_start: string | null; break_end: string | null }) => void;
}) {
  const title = formatDayTitle(new Date(`${day}T12:00:00`));

  return (
    <section aria-label={`Настройки дня: ${title}`} className="rounded-xl border border-border bg-card p-4 sm:p-6">
      <div className="mb-6 grid grid-cols-[minmax(0,1fr)_auto] items-baseline gap-3">
        <h2 className="flex min-w-0 items-center gap-1.5 text-base font-semibold capitalize sm:text-lg"><span className="shrink-0"><DayStatusIndicator kind={kind} /></span><span className="min-w-0">{title}</span></h2>
        <span className="shrink-0 text-xs text-muted-foreground sm:text-sm">{KIND_LABELS[kind]}</span>
      </div>
      {kind === "off" && (
        <div className="flex flex-col items-center justify-center gap-2 rounded-lg bg-muted/40 px-4 py-6 text-center">
          <div className="flex size-10 items-center justify-center rounded-full bg-destructive/15 text-destructive">
            <Sofa className="size-5" />
          </div>
          <p className="text-sm font-medium text-foreground">В этот день ты отдыхаешь</p>
        </div>
      )}
      {kind === "unscheduled" && <p className="rounded-lg bg-muted/40 px-4 py-3 text-sm text-muted-foreground">Статус дня не задан. Переключите тоггл в ячейке дня, чтобы сделать его рабочим или выходным.</p>}
      {kind === "working" && workDay && <WorkingDaySettings workDay={workDay} blocks={blocks} onSaveHours={onSaveHours} />}
    </section>
  );
}

function WorkingDaySettings({
  workDay,
  blocks,
  onSaveHours,
}: {
  workDay: WorkDay;
  blocks: TimeBlock[];
  onSaveHours: (input: { day: string; is_working: boolean; start_time: string; end_time: string; break_start: string | null; break_end: string | null }) => void;
}) {
  const deleteBlock = useDeleteTimeBlock();
  const { data: appointments = [] } = useAppointments();
  const [hours, setHours] = useState({ start: workDay.start_time.slice(0, 5), end: workDay.end_time.slice(0, 5) });
  const [editing, setEditing] = useState<TimeBlock | "new" | null>(null);

  useEffect(() => {
    setHours({ start: workDay.start_time.slice(0, 5), end: workDay.end_time.slice(0, 5) });
  }, [workDay.day, workDay.start_time, workDay.end_time]);

  const hoursError = workHoursError(hours.start, hours.end);
  const changeHours = (patch: Partial<typeof hours>) => {
    const next = { ...hours, ...patch };
    setHours(next);
    if (!workHoursError(next.start, next.end)) {
      onSaveHours({ day: workDay.day, is_working: true, start_time: next.start, end_time: next.end, break_start: workDay.break_start, break_end: workDay.break_end });
    }
  };
  const sorted = [...blocks].sort((a, b) => a.start_time.localeCompare(b.start_time));
  const busy = scheduleAppointmentIntervals(appointments, workDay.day);
  const legacy = workDay.break_start && workDay.break_end ? [{ start_time: workDay.break_start, end_time: workDay.break_end }] : [];
  const editingBlock = editing === "new" ? null : editing;

  return (
    <div className="space-y-5 sm:space-y-6">
      <section>
        <div className="mb-4 flex items-center gap-2"><Clock className="size-4 shrink-0 text-muted-foreground sm:size-5" /><h3 className="text-sm font-semibold sm:text-base">Рабочие часы</h3></div>
        <div className="grid grid-cols-2 gap-3 sm:gap-4">
          <label className="block min-w-0 space-y-1.5 text-sm text-muted-foreground" htmlFor="work-start">Начало
            <Input id="work-start" type="time" className="h-11 min-w-0 rounded-lg bg-card text-base text-foreground shadow-soft md:text-base" value={hours.start} aria-invalid={Boolean(hoursError)} onChange={(event) => changeHours({ start: event.target.value })} />
          </label>
          <label className="block min-w-0 space-y-1.5 text-sm text-muted-foreground" htmlFor="work-end">Окончание
            <Input id="work-end" type="time" className="h-11 min-w-0 rounded-lg bg-card text-base text-foreground shadow-soft md:text-base" value={hours.end} aria-invalid={Boolean(hoursError)} onChange={(event) => changeHours({ end: event.target.value })} />
          </label>
        </div>
        {hoursError && <p role="alert" className="mt-2 text-xs text-destructive">{hoursError}</p>}
      </section>
      <section className="flex flex-col border-t border-border pt-5 sm:pt-6">
        <div className="mb-4 flex items-center gap-2"><Coffee className="size-4 shrink-0 text-muted-foreground sm:size-5" /><h3 className="text-sm font-semibold sm:text-base">Перерывы</h3></div>
        {sorted.length === 0 ? <p className="py-2 text-sm text-muted-foreground">Перерывов нет</p> : (
          <ul className="space-y-2">
            {sorted.map((block) => (
              <li key={block.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2 rounded-lg border border-border bg-background py-3 pl-3 pr-2 sm:pl-4">
                <div className="min-w-0"><p className="text-sm font-semibold tabular-nums sm:text-base">{block.start_time.slice(0, 5)}–{block.end_time.slice(0, 5)}</p>{block.title && <p className="mt-1 truncate text-sm text-muted-foreground" title={block.title}>{block.title}</p>}</div>
                <div className="flex shrink-0 gap-1">
                  <Button variant="ghost" size="icon" className="size-9" title="Редактировать перерыв" aria-label={`Редактировать перерыв ${block.start_time.slice(0, 5)}–${block.end_time.slice(0, 5)}`} onClick={() => setEditing(block)}><Pencil className="size-4" /></Button>
                  <ConfirmDialog
                    title="Удалить перерыв?"
                    description={`Перерыв ${block.start_time.slice(0, 5)}–${block.end_time.slice(0, 5)} будет удалён.`}
                    confirmLabel="Удалить"
                    destructive
                    onConfirm={() => deleteBlock.mutate(block.id, { onError: (err) => toast.error("Не удалось удалить перерыв", { description: err.message }) })}
                    trigger={<Button variant="ghost" size="icon" className="size-9 text-destructive hover:text-destructive" title="Удалить перерыв" aria-label={`Удалить перерыв ${block.start_time.slice(0, 5)}–${block.end_time.slice(0, 5)}`}><Trash2 className="size-4" /></Button>}
                  />
                </div>
              </li>
            ))}
          </ul>
        )}
        <Button className="mt-3 h-11 self-start rounded-lg px-4 text-sm sm:text-base" disabled={Boolean(hoursError)} onClick={() => setEditing("new")}><Plus className="size-4" />{sorted.length ? "Перерыв" : "Добавить"}</Button>
      </section>
      {editing && <BreakDialog
        key={editing === "new" ? "new" : editing.id}
        day={workDay.day}
        block={editingBlock}
        workStart={hours.start}
        workEnd={hours.end}
        others={[...legacy, ...blocks.filter((b) => b.id !== editingBlock?.id)]}
        appointments={busy}
        onClose={() => setEditing(null)}
      />}
    </div>
  );
}

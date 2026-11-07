import { useEffect, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { ChevronLeft, ChevronRight, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { PageHeader } from "@/components/PageHeader";
import { DayStatusIndicator } from "@/components/DayStatusIndicator";
import {
  useDeleteTimeBlock,
  useSaveTimeBlock,
  useSaveWorkDay,
  useTimeBlocks,
  useUpdateTimeBlock,
  useWorkDays,
} from "@/lib/api";
import { formatDayTitle, startOfMonth, toDayKey, WEEKDAYS_SHORT } from "@/lib/format";
import { breakTimeError, calendarDayKind, calendarDays, moveCalendar, toggleWorkDay, workHoursError } from "@/lib/calendar";
import type { TimeBlock, WorkDay } from "@/lib/types";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/schedule")({
  head: () => ({ meta: [
    { title: "График — Lash CRM" },
    { name: "description", content: "Рабочие дни, часы приёма и перерывы мастера." },
    { property: "og:title", content: "График — Lash CRM" },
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
  const saveDay = useSaveWorkDay();
  const [month, setMonth] = useState(() => startOfMonth(new Date()));
  const [selected, setSelected] = useState<string | null>(null);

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
        <div className="mt-4 border-t border-border pt-4"><DayPanel
          day={selected}
          kind={selectedKind}
          workDay={selectedWorkDay}
          blocks={selectedBlocks}
          onSaveHours={(input) => saveDay.mutate(input, {
            onError: (error) => toast.error("Не удалось сохранить часы", { description: error.message }),
          })}
        /></div>
      )}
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
    <section aria-label={`Настройки дня: ${title}`} className="rounded-xl border border-border bg-card p-4 sm:p-5">
      <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="flex items-center gap-1.5 text-lg font-semibold capitalize"><DayStatusIndicator kind={kind} />{title}</h2>
        <span className="text-xs text-muted-foreground">{KIND_LABELS[kind]}</span>
      </div>
      {kind === "off" && <p className="rounded-lg bg-muted/40 px-4 py-3 text-sm text-muted-foreground">В этот день выходной</p>}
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
  const saveBlock = useSaveTimeBlock();
  const [hours, setHours] = useState({ start: workDay.start_time.slice(0, 5), end: workDay.end_time.slice(0, 5) });
  const [newBreak, setNewBreak] = useState({ start: "13:00", end: "14:00", title: "" });

  useEffect(() => {
    setHours({ start: workDay.start_time.slice(0, 5), end: workDay.end_time.slice(0, 5) });
  }, [workDay.day, workDay.start_time, workDay.end_time]);

  const hoursError = workHoursError(hours.start, hours.end);
  const changeHours = (patch: Partial<typeof hours>) => {
    const next = { ...hours, ...patch };
    setHours(next);
    if (!workHoursError(next.start, next.end)) {
      onSaveHours({
        day: workDay.day,
        is_working: true,
        start_time: next.start,
        end_time: next.end,
        break_start: workDay.break_start,
        break_end: workDay.break_end,
      });
    }
  };

  const addError = breakTimeError(newBreak.start, newBreak.end, hours.start, hours.end, blocks);

  return (
    <div className="space-y-6">
      <div>
        <h3 className="mb-2 text-sm font-semibold">Рабочие часы</h3>
        <div className="flex flex-wrap items-end gap-3">
          <label className="space-y-1 text-sm">Начало
            <Input type="time" className="w-28" value={hours.start} onChange={(event) => changeHours({ start: event.target.value })} />
          </label>
          <label className="space-y-1 text-sm">Окончание
            <Input type="time" className="w-28" value={hours.end} onChange={(event) => changeHours({ end: event.target.value })} />
          </label>
        </div>
        {hoursError && <p role="alert" className="mt-2 text-xs text-destructive">{hoursError}</p>}
      </div>
      <div>
        <h3 className="mb-2 text-sm font-semibold">Перерывы</h3>
        {blocks.length === 0 && <p className="mb-3 text-sm text-muted-foreground">Перерывов нет</p>}
        <ul className="space-y-2">
          {blocks.map((block) => (
            <BreakRow key={block.id} block={block} workStart={hours.start} workEnd={hours.end} others={blocks.filter((other) => other.id !== block.id)} />
          ))}
        </ul>
        <form
          className="mt-3 flex flex-wrap items-end gap-2"
          onSubmit={(event) => {
            event.preventDefault();
            if (addError) return;
            saveBlock.mutate(
              { day: workDay.day, start_time: newBreak.start, end_time: newBreak.end, title: newBreak.title.trim() || null },
              { onError: (error) => toast.error("Не удалось добавить перерыв", { description: error.message }) },
            );
            setNewBreak({ start: "13:00", end: "14:00", title: "" });
          }}
        >
          <label className="space-y-1 text-xs text-muted-foreground">Начало
            <Input type="time" className="w-28" value={newBreak.start} onChange={(event) => setNewBreak({ ...newBreak, start: event.target.value })} />
          </label>
          <label className="space-y-1 text-xs text-muted-foreground">Окончание
            <Input type="time" className="w-28" value={newBreak.end} onChange={(event) => setNewBreak({ ...newBreak, end: event.target.value })} />
          </label>
          <label className="min-w-40 flex-1 space-y-1 text-xs text-muted-foreground">Причина
            <Input placeholder="Обед, личные дела…" value={newBreak.title} onChange={(event) => setNewBreak({ ...newBreak, title: event.target.value })} />
          </label>
          <Button type="submit" variant="outline" disabled={Boolean(addError)}><Plus className="mr-1 size-4" />Добавить</Button>
        </form>
        {addError && (newBreak.start || newBreak.end) && <p className="mt-2 text-xs text-muted-foreground">{addError}</p>}
      </div>
    </div>
  );
}

function BreakRow({
  block,
  workStart,
  workEnd,
  others,
}: {
  block: TimeBlock;
  workStart: string;
  workEnd: string;
  others: Array<{ start_time: string; end_time: string }>;
}) {
  const updateBlock = useUpdateTimeBlock();
  const deleteBlock = useDeleteTimeBlock();
  const [draft, setDraft] = useState({ start: block.start_time.slice(0, 5), end: block.end_time.slice(0, 5), title: block.title ?? "" });

  useEffect(() => {
    setDraft({ start: block.start_time.slice(0, 5), end: block.end_time.slice(0, 5), title: block.title ?? "" });
  }, [block.id, block.start_time, block.end_time, block.title]);

  const error = breakTimeError(draft.start, draft.end, workStart, workEnd, others);
  const change = (patch: Partial<typeof draft>) => {
    const next = { ...draft, ...patch };
    setDraft(next);
    if (!breakTimeError(next.start, next.end, workStart, workEnd, others)) {
      updateBlock.mutate(
        { id: block.id, day: block.day, start_time: next.start, end_time: next.end, title: next.title.trim() || null },
        { onError: (err) => toast.error("Не удалось сохранить перерыв", { description: err.message }) },
      );
    }
  };

  return (
    <li className="rounded-lg border border-border bg-background p-2 sm:p-3">
      <div className="flex flex-wrap items-end gap-2">
        <label className="space-y-1 text-xs text-muted-foreground">Начало
          <Input type="time" className="w-28" value={draft.start} onChange={(event) => change({ start: event.target.value })} />
        </label>
        <label className="space-y-1 text-xs text-muted-foreground">Окончание
          <Input type="time" className="w-28" value={draft.end} onChange={(event) => change({ end: event.target.value })} />
        </label>
        <label className="min-w-40 flex-1 space-y-1 text-xs text-muted-foreground">Причина
          <Input value={draft.title} onChange={(event) => change({ title: event.target.value })} />
        </label>
        <Button
          variant="ghost"
          size="icon"
          aria-label={`Удалить перерыв ${draft.start}–${draft.end}`}
          onClick={() => deleteBlock.mutate(block.id, {
            onError: (err) => toast.error("Не удалось удалить перерыв", { description: err.message }),
          })}
        >
          <Trash2 className="size-4" />
        </Button>
      </div>
      {error && <p role="alert" className="mt-2 text-xs text-destructive">{error}</p>}
    </li>
  );
}

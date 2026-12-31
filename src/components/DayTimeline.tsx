import { CalendarDays, CalendarOff, Clock, Coffee, Plus, Sofa } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { AppointmentStatusBadge } from "@/components/AppointmentStatusBadge";
import { DayStatusIndicator } from "@/components/DayStatusIndicator";
import { formatDayTitle, formatDuration, formatMoney, formatTime, minutesToTime, timeToMinutes, toDayKey, WEEKDAYS_SHORT } from "@/lib/format";
import { calendarDayKind, canAddCalendarAppointment, timelinePosition } from "@/lib/calendar";
import { STATUS_LABELS, type AppointmentFull, type TimeBlock, type WorkDay } from "@/lib/types";
import type { ScheduleViewMode } from "@/hooks/useScheduleView";
import { cn } from "@/lib/utils";

export const HOUR_PX = 88;
export const WEEK_HOUR_PX = 64;

export type TimelineBreak = { id: string; from: number; to: number; title: string };

const minutesOf = (d: Date) => d.getHours() * 60 + d.getMinutes();

/** Перерывы дня: устаревший одиночный перерыв из графика + нерабочие блоки с причиной. */
export function dayBreaks(schedule: WorkDay | undefined, blocks: TimeBlock[], dayKey: string): TimelineBreak[] {
  return [
    ...(schedule?.break_start && schedule?.break_end
      ? [{ id: "break", from: timeToMinutes(schedule.break_start), to: timeToMinutes(schedule.break_end), title: "Перерыв" }]
      : []),
    ...blocks
      .filter((b) => b.day === dayKey)
      .map((b) => ({ id: b.id, from: timeToMinutes(b.start_time), to: timeToMinutes(b.end_time), title: b.title || "Занято" })),
  ];
}

function BreakBlock({ b, top, height, compact }: { b: TimelineBreak; top: number; height: number; compact?: boolean }) {
  return (
    <div
      className={cn(
        "absolute inset-x-1 flex items-center gap-1.5 overflow-hidden rounded-md bg-muted/70 px-2 text-muted-foreground [background-image:repeating-linear-gradient(135deg,transparent,transparent_6px,var(--border)_6px,var(--border)_7px)]",
        compact ? "text-[10px]" : "text-xs",
      )}
      style={{ top, height }}
    >
      <Coffee className="size-3.5 shrink-0" />
      <span className="truncate">{b.title} · {minutesToTime(b.from)}–{minutesToTime(b.to)}</span>
    </div>
  );
}

function appointmentMeta(a: AppointmentFull, cur: string) {
  const clientName = a.client ? `${a.client.first_name} ${a.client.last_name ?? ""}`.trim() : "Клиент удалён";
  const servicesText = a.services.map((s) => s.name).join(", ") || "Без услуг";
  const timeRange = `${formatTime(a.starts_at)}–${formatTime(a.ends_at)}`;
  const durationText = formatDuration(a.total_duration);
  const priceText = formatMoney(Number(a.total_price), cur);
  return {
    clientName,
    servicesText,
    timeRange,
    durationText,
    priceText,
    summary: `${timeRange} · ${clientName} · ${servicesText} · ${durationText} · ${priceText} · ${STATUS_LABELS[a.status]}`,
  };
}

function TimePill({ timeRange }: { timeRange: string }) {
  return (
    <span className="inline-flex shrink-0 items-center rounded-md bg-muted/70 px-2 py-0.5 text-xs font-semibold tabular-nums text-foreground">
      {timeRange}
    </span>
  );
}

function AppointmentMetaFooter({
  leftText,
  priceText,
}: {
  leftText: string;
  priceText: string;
}) {
  return (
    <div className="flex items-center justify-between gap-2 border-t border-border/60 pt-1.5">
      <span className="text-xs font-medium text-muted-foreground">{leftText}</span>
      <span className="text-sm font-semibold tabular-nums text-foreground">{priceText}</span>
    </div>
  );
}

function AppointmentBlock({
  a, top, height, cur, compact, onPick,
}: {
  a: AppointmentFull; top: number; height: number; cur: string; compact?: boolean; onPick: (a: AppointmentFull) => void;
}) {
  const { clientName, servicesText, priceText, summary } = appointmentMeta(a, cur);
  const blockHeight = Math.max(height - 2, 20);

  if (compact) {
    return (
      <button
        type="button"
        onClick={() => onPick(a)}
        title={summary}
        className="group absolute inset-x-1 flex cursor-pointer flex-col justify-between overflow-hidden rounded-lg border border-border bg-card py-1.5 pl-3 pr-2 text-left shadow-sm transition-all hover:border-border/80 hover:bg-accent/35 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        style={{ top: top + 1, height: blockHeight }}
      >
        <span
          aria-hidden
          className={cn(
            "absolute inset-y-1.5 left-1 w-1 rounded-full",
            a.status === "planned" ? "border border-primary bg-transparent" : "bg-primary",
          )}
        />

        {blockHeight < 42 ? (
          <div className="flex h-full items-center justify-between gap-1.5">
            <span className="truncate text-[11px] font-semibold text-foreground">{clientName}</span>
            <span className="shrink-0 text-[10px] font-semibold tabular-nums text-foreground">{priceText}</span>
          </div>
        ) : blockHeight < 76 ? (
          <>
            <div className="flex items-center justify-between gap-1">
              <span className="truncate text-[11px] font-semibold text-foreground">{clientName}</span>
              <span className="shrink-0 text-[10px] font-semibold tabular-nums text-foreground">{priceText}</span>
            </div>
            <div className="flex items-center justify-between gap-1">
              <p className="truncate text-[10px] text-muted-foreground">{servicesText}</p>
              <AppointmentStatusBadge status={a.status} compact />
            </div>
          </>
        ) : (
          <div className="space-y-1">
            <div className="flex items-center justify-between gap-1">
              <AppointmentStatusBadge status={a.status} compact />
              <span className="shrink-0 text-[11px] font-semibold tabular-nums text-foreground">{priceText}</span>
            </div>
            <p className="truncate text-xs font-semibold leading-snug text-foreground">{clientName}</p>
            {blockHeight >= 96 && (
              <p className="line-clamp-2 text-[11px] leading-snug text-muted-foreground">{servicesText}</p>
            )}
          </div>
        )}
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={() => onPick(a)}
      title={summary}
      className={cn(
        "group absolute inset-x-1 flex cursor-pointer flex-col justify-between overflow-hidden rounded-xl border border-border bg-card pl-4 pr-3 text-left shadow-sm transition-all hover:border-border/80 hover:bg-accent/35 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
        blockHeight < 58 ? "py-1" : blockHeight < 96 ? "py-2" : "py-2.5",
      )}
      style={{ top: top + 1, height: blockHeight }}
    >
      <span
        aria-hidden
        className={cn(
          "absolute left-1.5 w-1 rounded-full",
          blockHeight < 52 ? "inset-y-1.5" : "inset-y-2.5",
          a.status === "planned" ? "border border-primary bg-transparent" : "bg-primary",
        )}
      />

      {blockHeight < 58 ? (
        <div className="flex h-full items-center justify-between gap-2">
          <span className="truncate text-sm font-semibold text-foreground">{clientName}</span>
          <div className="flex shrink-0 items-center gap-2">
            <span className="text-xs font-semibold tabular-nums text-foreground">{priceText}</span>
            <AppointmentStatusBadge status={a.status} />
          </div>
        </div>
      ) : blockHeight < 96 ? (
        <>
          <div className="min-w-0 space-y-0.5">
            <div className="flex items-center justify-between gap-2">
              <span className="truncate text-sm font-semibold leading-tight text-foreground">{clientName}</span>
              <AppointmentStatusBadge status={a.status} />
            </div>
            <p className="truncate text-xs text-muted-foreground">{servicesText}</p>
          </div>
          <div className="flex items-center justify-end text-xs">
            <span className="shrink-0 font-semibold tabular-nums text-foreground">{priceText}</span>
          </div>
        </>
      ) : (
        <>
          <div className="min-w-0 space-y-1">
            <div className="flex items-center justify-between gap-2">
              <p className="truncate text-sm font-semibold leading-snug text-foreground sm:text-base">{clientName}</p>
              <AppointmentStatusBadge status={a.status} />
            </div>
            <p className="truncate text-xs text-muted-foreground sm:text-sm">{servicesText}</p>
            {a.comment && blockHeight >= 132 && (
              <p className="line-clamp-2 rounded-md bg-muted/40 px-2 py-1 text-xs text-muted-foreground">
                {a.comment}
              </p>
            )}
          </div>
          <AppointmentMetaFooter leftText="Стоимость" priceText={priceText} />
        </>
      )}
    </button>
  );
}

/** Переключатель способа отображения расписания: таймлайн или лента. */
export function ViewModeMenu({ mode, onChange }: { mode: ScheduleViewMode; onChange: (mode: ScheduleViewMode) => void }) {
  return (
    <ToggleGroup
      type="single"
      value={mode}
      aria-label="Способ отображения расписания"
      className="grid w-full grid-cols-2 rounded-lg border border-border p-1 sm:inline-flex sm:w-auto"
      onValueChange={(value) => {
        if (value === "timeline" || value === "feed") onChange(value);
      }}
    >
      <ToggleGroupItem value="timeline" className="px-3 sm:px-4">Таймлайн</ToggleGroupItem>
      <ToggleGroupItem value="feed" className="px-3 sm:px-4">Лента</ToggleGroupItem>
    </ToggleGroup>
  );
}

/** Карточка записи в ленте: время, клиент, услуги, длительность, стоимость, статус. */
export function AppointmentCard({ a, cur, onPick }: { a: AppointmentFull; cur: string; onPick: (a: AppointmentFull) => void }) {
  const { clientName, servicesText, timeRange, durationText, priceText } = appointmentMeta(a, cur);

  return (
    <button
      type="button"
      onClick={() => onPick(a)}
      className="group relative flex w-full cursor-pointer flex-col gap-2.5 overflow-hidden rounded-xl border border-border bg-card py-3.5 pl-5 pr-4 text-left shadow-sm transition-all hover:border-border/80 hover:bg-accent/35 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
    >
      <span
        aria-hidden
        className={cn(
          "absolute inset-y-3 left-1.5 w-1 rounded-full",
          a.status === "planned" ? "border border-primary bg-transparent" : "bg-primary",
        )}
      />

      <div className="flex flex-wrap items-center justify-between gap-2">
        <TimePill timeRange={timeRange} />
        <AppointmentStatusBadge status={a.status} />
      </div>

      <div className="min-w-0 space-y-1">
        <p className="break-words text-base font-semibold leading-snug text-foreground">{clientName}</p>
        <p className="break-words text-xs leading-relaxed text-muted-foreground sm:text-sm">{servicesText}</p>
        {a.comment && (
          <p className="mt-1.5 rounded-md bg-muted/40 px-2.5 py-1.5 break-words text-xs text-muted-foreground">
            {a.comment}
          </p>
        )}
      </div>

      <AppointmentMetaFooter leftText={durationText} priceText={priceText} />
    </button>
  );
}

/** Карточка перерыва в ленте: время и причина, визуально отлична от записи. */
export function BreakCard({ b }: { b: TimelineBreak }) {
  return (
    <div className="flex items-center gap-2 rounded-xl border border-border bg-muted/70 px-3 py-2.5 text-sm text-muted-foreground [background-image:repeating-linear-gradient(135deg,transparent,transparent_6px,var(--border)_6px,var(--border)_7px)]">
      <Coffee className="size-4 shrink-0" />
      <span className="shrink-0 font-semibold tabular-nums">{minutesToTime(b.from)}–{minutesToTime(b.to)}</span>
      <span className="truncate">{b.title}</span>
    </div>
  );
}

/** Хронологический список записей и перерывов одного дня. */
export function FeedEntries({ items, breaks, cur, onPick }: { items: AppointmentFull[]; breaks: TimelineBreak[]; cur: string; onPick: (a: AppointmentFull) => void }) {
  const entries = [
    ...items.map((a) => ({ at: minutesOf(new Date(a.starts_at)), key: a.id, appt: a, brk: null as TimelineBreak | null })),
    ...breaks.map((b) => ({ at: b.from, key: b.id, appt: null as AppointmentFull | null, brk: b })),
  ].sort((x, y) => x.at - y.at);
  if (!entries.length) return null;
  return (
    <div className="space-y-2">
      {entries.map((e) => e.appt
        ? <AppointmentCard key={e.key} a={e.appt} cur={cur} onPick={onPick} />
        : <BreakCard key={e.key} b={e.brk!} />)}
    </div>
  );
}

function AppointmentCountBadge({ count, label }: { count: number; label?: string }) {
  return (
    <span
      className="inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold tabular-nums text-primary"
      aria-label={label ?? `Записей: ${count}`}
    >
      {count}
      <CalendarDays className="size-3.5" />
    </span>
  );
}

/** Лента одного дня: записи и перерывы в хронологическом порядке. */
export function DayFeed({ items, breaks, cur, onPick, countLabel }: {
  items: AppointmentFull[]; breaks: TimelineBreak[]; cur: string; onPick: (a: AppointmentFull) => void; countLabel?: string;
}) {
  return (
    <div className="surface rounded-xl p-4 sm:p-5">
      {countLabel && (
        <div className="mb-3 flex items-center justify-end gap-2">
          <AppointmentCountBadge count={items.length} label={countLabel} />
        </div>
      )}
      {items.length === 0 ? (
        <div className="flex flex-col items-center justify-center gap-2 rounded-lg bg-muted/40 px-4 py-6 text-center">
          <div className="flex size-10 items-center justify-center rounded-full bg-muted text-muted-foreground">
            <CalendarOff className="size-5" />
          </div>
          <p className="text-sm font-medium text-foreground">В этот день записей нет</p>
        </div>
      ) : null}
      <FeedEntries items={items} breaks={breaks} cur={cur} onPick={onPick} />
    </div>
  );
}

/** Недельная лента: каждый день недели отдельным блоком со своими записями и перерывами. */
export function WeekFeed({ days, workDays, blocks, itemsByDay, todayKey = toDayKey(new Date()), cur, onPick, onAdd }: {
  days: Date[];
  workDays: WorkDay[];
  blocks: TimeBlock[];
  itemsByDay: Map<string, AppointmentFull[]>;
  todayKey?: string;
  cur: string;
  onPick: (a: AppointmentFull) => void;
  onAdd: (d: Date) => void;
}) {
  return (
    <div className="space-y-4">
      {days.map((d) => {
        const key = toDayKey(d);
        const kind = calendarDayKind(key, workDays);
        const schedule = workDays.find((w) => w.day === key);
        const items = itemsByDay.get(key) ?? [];
        const breaks = kind === "working" ? dayBreaks(schedule, blocks, key) : [];
        const canAdd = canAddCalendarAppointment(key, workDays, todayKey);
        return (
          <section key={key} aria-label={`Расписание: ${formatDayTitle(d)}`} className="surface rounded-xl p-4 sm:p-5">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="flex items-center gap-1.5 text-sm font-semibold capitalize"><DayStatusIndicator kind={kind} />{formatDayTitle(d)}</h3>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  {kind === "working" && schedule ? `${schedule.start_time.slice(0, 5)}–${schedule.end_time.slice(0, 5)}` : kind === "off" ? "Выходной" : "График не задан"}
                </p>
              </div>
              <div className="flex items-center gap-2">
                {kind !== "off" && items.length > 0 && <AppointmentCountBadge count={items.length} />}
                {canAdd && (
                  <Button
                    size="icon"
                    className="size-7 rounded-md bg-primary text-primary-foreground shadow-sm transition hover:bg-primary/90 active:bg-primary/80 focus-visible:ring-primary/40"
                    aria-label={`Добавить запись: ${formatDayTitle(d)}`}
                    onClick={() => onAdd(d)}
                  >
                    <Plus className="size-4" />
                  </Button>
                )}
              </div>
            </div>
            {kind === "off" && (
              <div className="flex flex-col items-center justify-center gap-2 rounded-lg bg-muted/40 px-4 py-6 text-center">
                <div className="flex size-10 items-center justify-center rounded-full bg-destructive/15 text-destructive">
                  <Sofa className="size-5" />
                </div>
                <p className="text-sm font-medium text-foreground">В этот день ты отдыхаешь</p>
              </div>
            )}
            {kind === "working" && items.length === 0 && (
              <div className="flex flex-col items-center justify-center gap-2 rounded-lg bg-muted/40 px-4 py-6 text-center">
                <div className="flex size-10 items-center justify-center rounded-full bg-muted text-muted-foreground">
                  <CalendarOff className="size-5" />
                </div>
                <p className="text-sm font-medium text-foreground">В этот день записей нет</p>
              </div>
            )}
            {kind === "unscheduled" && items.length === 0 && (
              <div className="flex flex-col items-center justify-center gap-2 rounded-lg bg-muted/40 px-4 py-6 text-center">
                <div className="flex size-10 items-center justify-center rounded-full bg-muted text-muted-foreground">
                  <CalendarOff className="size-5" />
                </div>
                <p className="text-sm font-medium text-foreground">График не задан</p>
              </div>
            )}
            {(kind !== "off" || items.length > 0) && <FeedEntries items={items} breaks={breaks} cur={cur} onPick={onPick} />}
          </section>
        );
      })}
    </div>
  );
}

export function Timeline({
  start, end, breaks, items, nowMin, cur, onPick, hourPx = HOUR_PX, compact = false, countLabel,
}: {
  start: number; end: number;
  breaks: TimelineBreak[];
  items: AppointmentFull[];
  nowMin: number | null;
  cur: string;
  onPick: (a: AppointmentFull) => void;
  hourPx?: number;
  compact?: boolean;
  countLabel?: string;
}) {
  const height = ((end - start) / 60) * hourPx;
  const top = (m: number) => ((Math.max(m, start) - start) / 60) * hourPx;
  const span = (a: number, b: number) => Math.max(((Math.min(b, end) - Math.max(a, start)) / 60) * hourPx, 22);
  const marks: number[] = [];
  for (let m = Math.ceil(start / 30) * 30; m <= end; m += 30) marks.push(m);
  const nowPos = nowMin === null ? null : timelinePosition(nowMin, start, end);

  return (
    <div className="surface rounded-xl p-4 sm:p-5">
      {(items.length === 0 || countLabel) && (
        <div className="mb-3 flex items-center justify-between gap-2">
          <span />
          <div className="flex items-center gap-2">
            {items.length === 0 && <p className="text-sm text-muted-foreground">Записей нет</p>}
            {countLabel && <AppointmentCountBadge count={items.length} label={countLabel} />}
          </div>
        </div>
      )}
      <div className="relative flex" style={{ height }}>
        <div className="relative w-12 shrink-0">
          {marks.map((m) => (
            <span key={m} className={`absolute -translate-y-1/2 text-xs ${m % 60 ? "text-muted-foreground/50" : "text-muted-foreground"}`} style={{ top: top(m) }}>
              {minutesToTime(m)}
            </span>
          ))}
        </div>
        <div className="relative flex-1 border-l border-border">
          {marks.map((m) => (
            <div key={m} className={`absolute inset-x-0 border-t ${m % 60 ? "border-dashed border-border/50" : "border-border"}`} style={{ top: top(m) }} />
          ))}
          {breaks.map((b) => (
            <BreakBlock key={b.id} b={b} top={top(b.from)} height={span(b.from, b.to)} compact={compact} />
          ))}
          {items.map((a) => {
            const s = minutesOf(new Date(a.starts_at));
            const e = minutesOf(new Date(a.ends_at));
            return <AppointmentBlock key={a.id} a={a} top={top(s)} height={span(s, e)} cur={cur} compact={compact} onPick={onPick} />;
          })}
          {nowPos !== null && nowMin !== null && (
            <div className="pointer-events-none absolute inset-x-0 z-10 flex -translate-y-1/2 items-center" style={{ top: nowPos * height }}>
              <span className="-ml-1.5 size-3 rounded-full bg-destructive" />
              <div className="h-0.5 flex-1 bg-destructive/80" />
              <span className="ml-1 rounded bg-destructive px-1.5 py-0.5 text-[10px] font-semibold text-destructive-foreground">{minutesToTime(nowMin)}</span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

/** Нерабочий интервал внутри колонки дня: ненавязчивый серый фон без текста. */
function NonWorkingBlock({ top, height }: { top: number; height: number }) {
  if (height <= 0) return null;
  return <div className="absolute inset-x-0 bg-muted/50" style={{ top, height }} aria-hidden />;
}

/** Недельная шкала: общая ось времени и колонки дней с записями и перерывами на своих интервалах. */
export function WeekTimeline({
  days, workDays, blocks, itemsByDay, todayKey, nowMin, cur, onPick, onOpenDay, onAdd,
}: {
  days: Date[];
  workDays: WorkDay[];
  blocks: TimeBlock[];
  itemsByDay: Map<string, AppointmentFull[]>;
  todayKey: string;
  nowMin: number;
  cur: string;
  onPick: (a: AppointmentFull) => void;
  onOpenDay: (d: Date) => void;
  onAdd: (d: Date) => void;
}) {
  const keys = days.map(toDayKey);
  const schedules = keys.map((k) => workDays.find((w) => w.day === k));
  const working = schedules.filter((s): s is WorkDay => Boolean(s?.is_working));
  const start = working.length ? Math.min(...working.map((s) => timeToMinutes(s.start_time))) : 9 * 60;
  const end = working.length ? Math.max(...working.map((s) => timeToMinutes(s.end_time))) : 19 * 60;
  const height = ((end - start) / 60) * WEEK_HOUR_PX;
  const top = (m: number) => ((Math.max(m, start) - start) / 60) * WEEK_HOUR_PX;
  const span = (a: number, b: number) => Math.max(((Math.min(b, end) - Math.max(a, start)) / 60) * WEEK_HOUR_PX, 20);
  const marks: number[] = [];
  for (let m = Math.ceil(start / 60) * 60; m <= end; m += 60) marks.push(m);

  return (
    <div className="max-h-[75vh] overflow-auto rounded-xl border border-border bg-card scroll-slim" aria-label="Календарь недели">
      <div className="min-w-[1050px]">
        <div className="sticky top-0 z-20 grid grid-cols-[3rem_repeat(7,minmax(0,1fr))] divide-x divide-border border-b border-border bg-card">
          <div />
          {days.map((d, i) => {
            const key = toDayKey(d);
            const kind = calendarDayKind(key, workDays);
            const schedule = schedules[i];
            const count = (itemsByDay.get(key) ?? []).length;
            const canAdd = canAddCalendarAppointment(key, workDays, todayKey);
            return (
              <div key={key} data-day={key} data-day-kind={kind} className={cn("relative min-w-0 p-2", kind === "working" ? "bg-success/10" : kind === "off" ? "bg-destructive/10" : "bg-background")}>
                <div className="flex items-center justify-between gap-1">
                  <Button
                    variant="ghost"
                    className={cn("h-auto min-w-0 justify-start gap-1.5 p-0 text-sm font-semibold", key === todayKey && "text-primary")}
                    onClick={() => onOpenDay(d)}
                    aria-label={`Открыть день: ${formatDayTitle(d)}`}
                  >
                    <DayStatusIndicator kind={kind} /><span className="truncate">{WEEKDAYS_SHORT[(d.getDay() + 6) % 7]}, {d.getDate()}</span>
                  </Button>
                  {canAdd && (
                    <Button
                      size="icon"
                      className="size-6 shrink-0 rounded-md bg-primary text-primary-foreground shadow-sm transition hover:bg-primary/90 active:bg-primary/80 focus-visible:ring-primary/40"
                      aria-label={`Добавить запись: ${formatDayTitle(d)}`}
                      onClick={() => onAdd(d)}
                    >
                      <Plus className="size-3.5" />
                    </Button>
                  )}
                </div>
                <div className="mt-0.5 flex items-center justify-between gap-1">
                  <p className="truncate text-[11px] text-muted-foreground">
                    {kind === "working" && schedule ? `${schedule.start_time.slice(0, 5)}–${schedule.end_time.slice(0, 5)}` : kind === "off" ? "Выходной" : "График не задан"}
                  </p>
                  {count > 0 && (
                    <span className="inline-flex shrink-0 items-center gap-0.5 rounded-full px-1.5 py-px text-[10px] font-semibold text-primary" aria-label={`Записей: ${count}`}>
                      {count}<CalendarDays className="size-2.5" />
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
        <div className="grid grid-cols-[3rem_repeat(7,minmax(0,1fr))] divide-x divide-border">
          <div className="relative" style={{ height }}>
            {marks.map((m) => (
              <span key={m} className="absolute -translate-y-1/2 pl-1 text-[10px] text-muted-foreground" style={{ top: top(m) }}>
                {minutesToTime(m)}
              </span>
            ))}
          </div>
          {days.map((d, i) => {
            const key = toDayKey(d);
            const schedule = schedules[i];
            const kind = calendarDayKind(key, workDays);
            const items = itemsByDay.get(key) ?? [];
            const breaks = kind === "working" ? dayBreaks(schedule, blocks, key) : [];
            const nowPos = key === todayKey ? timelinePosition(nowMin, start, end) : null;
            const dayStart = kind === "working" && schedule ? timeToMinutes(schedule.start_time) : null;
            const dayEnd = kind === "working" && schedule ? timeToMinutes(schedule.end_time) : null;
            return (
              <div key={key} className={cn("relative min-w-0", kind !== "working" && "bg-muted/40")} style={{ height }}>
                {marks.map((m) => (
                  <div key={m} className="absolute inset-x-0 border-t border-border/60" style={{ top: top(m) }} />
                ))}
                {dayStart !== null && dayEnd !== null && (
                  <>
                    <NonWorkingBlock top={0} height={top(dayStart)} />
                    <NonWorkingBlock top={top(dayEnd)} height={height - top(dayEnd)} />
                  </>
                )}
                {breaks.map((b) => (
                  <BreakBlock key={b.id} b={b} top={top(b.from)} height={span(b.from, b.to)} compact />
                ))}
                {items.map((a) => {
                  const s = minutesOf(new Date(a.starts_at));
                  const e = minutesOf(new Date(a.ends_at));
                  return <AppointmentBlock key={a.id} a={a} top={top(s)} height={span(s, e)} cur={cur} compact onPick={onPick} />;
                })}
                {nowPos !== null && (
                  <div className="pointer-events-none absolute inset-x-0 z-10 flex -translate-y-1/2 items-center" style={{ top: nowPos * height }}>
                    <span className="size-2 rounded-full bg-destructive" />
                    <div className="h-0.5 flex-1 bg-destructive/80" />
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

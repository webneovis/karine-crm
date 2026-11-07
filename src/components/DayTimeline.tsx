import { CalendarDays, Check, Clock, Coffee, MoreHorizontal, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { StatusBadge } from "@/components/PageHeader";
import { DayStatusIndicator } from "@/components/DayStatusIndicator";
import { formatDayTitle, formatDuration, formatMoney, formatTime, minutesToTime, timeToMinutes, toDayKey, WEEKDAYS_SHORT } from "@/lib/format";
import { calendarDayKind, timelinePosition } from "@/lib/calendar";
import { STATUS_LABELS, STATUS_TONE, type AppointmentFull, type TimeBlock, type WorkDay } from "@/lib/types";
import type { ScheduleViewMode } from "@/hooks/useScheduleView";
import { cn } from "@/lib/utils";

export const HOUR_PX = 88;
export const WEEK_HOUR_PX = 56;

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

function AppointmentBlock({
  a, top, height, cur, compact, onPick,
}: {
  a: AppointmentFull; top: number; height: number; cur: string; compact?: boolean; onPick: (a: AppointmentFull) => void;
}) {
  const color = a.services[0]?.color ?? "var(--primary)";
  const done = a.status === "completed";
  const name = a.client ? `${a.client.first_name} ${a.client.last_name ?? ""}`.trim() : "—";
  return (
    <button
      onClick={() => onPick(a)}
      className={cn(
        "absolute inset-x-1 overflow-hidden rounded-md border-l-4 bg-card text-left shadow-sm ring-1 ring-border transition hover:shadow-md",
        compact ? "px-1.5 py-0.5 text-[11px]" : "px-2.5 py-1 text-xs",
        done && "opacity-60",
      )}
      style={{ top: top + 1, height: height - 2, borderLeftColor: color }}
    >
      <div className="flex items-start justify-between gap-2">
        <span className={cn("truncate font-medium", compact ? "text-[11px]" : "text-sm")}>{name}</span>
        {!compact && <StatusBadge className={STATUS_TONE[a.status]}>{STATUS_LABELS[a.status]}</StatusBadge>}
      </div>
      <div className="truncate text-muted-foreground">
        {formatTime(a.starts_at)}–{formatTime(a.ends_at)}
        {!compact && <> · {a.services.map((x) => x.name).join(", ") || "Без услуги"}</>}
        {!compact && Number(a.total_price) > 0 && ` · ${formatMoney(Number(a.total_price), cur)}`}
      </div>
    </button>
  );
}

/** Меню переключения способа отображения расписания: таймлайн или лента. */
export function ViewModeMenu({ mode, onChange }: { mode: ScheduleViewMode; onChange: (mode: ScheduleViewMode) => void }) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="outline" size="icon" className="size-8 rounded-lg" aria-label="Способ отображения расписания">
          <MoreHorizontal className="size-4" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" className="w-44">
        {([["timeline", "Таймлайн"], ["feed", "Лента"]] as const).map(([value, label]) => (
          <DropdownMenuItem
            key={value}
            onSelect={() => onChange(value)}
            aria-current={mode === value}
            className={cn("flex items-center justify-between", mode === value && "font-semibold text-primary")}
          >
            {label}
            {mode === value && <Check className="size-3.5" />}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

/** Карточка записи в ленте: время, клиент, услуги, длительность, стоимость, статус. */
export function AppointmentCard({ a, cur, onPick }: { a: AppointmentFull; cur: string; onPick: (a: AppointmentFull) => void }) {
  return (
    <Button variant="ghost" onClick={() => onPick(a)} className="h-auto w-full justify-start whitespace-normal rounded-xl border border-border bg-card px-3 py-3 text-left shadow-sm transition hover:shadow-md">
      <div className="flex min-w-0 flex-1 gap-3">
        <div className="flex shrink-0 items-center gap-1.5 text-sm font-semibold tabular-nums">
          <Clock className="size-3.5 text-muted-foreground" />{formatTime(a.starts_at)}–{formatTime(a.ends_at)}
        </div>
        <div className="min-w-0 flex-1 space-y-1">
          <div className="break-words font-semibold">{a.client ? `${a.client.first_name} ${a.client.last_name ?? ""}`.trim() : "Клиент удалён"}</div>
          <div className="break-words text-xs font-normal text-muted-foreground">{a.services.map((s) => s.name).join(", ") || "Без услуг"}</div>
          <div className="text-xs font-normal text-muted-foreground">{formatDuration(a.total_duration)} · {formatMoney(a.total_price, cur)}</div>
          {a.comment && <p className="break-words text-xs font-normal text-muted-foreground">{a.comment}</p>}
          <StatusBadge className={STATUS_TONE[a.status]}>{STATUS_LABELS[a.status]}</StatusBadge>
        </div>
      </div>
    </Button>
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

/** Лента одного дня: записи и перерывы в хронологическом порядке. */
export function DayFeed({ items, breaks, cur, onPick, countLabel }: {
  items: AppointmentFull[]; breaks: TimelineBreak[]; cur: string; onPick: (a: AppointmentFull) => void; countLabel?: string;
}) {
  return (
    <div className="surface rounded-xl p-4 sm:p-5">
      <div className="mb-3 flex items-center justify-between gap-2">
        {items.length === 0 ? <p className="text-sm text-muted-foreground">Записей нет</p> : <span />}
        {countLabel && <span className="rounded-full px-2.5 py-0.5 text-xs font-semibold text-primary">{countLabel}</span>}
      </div>
      <FeedEntries items={items} breaks={breaks} cur={cur} onPick={onPick} />
    </div>
  );
}

/** Недельная лента: каждый день недели отдельным блоком со своими записями и перерывами. */
export function WeekFeed({ days, workDays, blocks, itemsByDay, cur, onPick, onAdd }: {
  days: Date[];
  workDays: WorkDay[];
  blocks: TimeBlock[];
  itemsByDay: Map<string, AppointmentFull[]>;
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
                {kind !== "off" && (items.length
                  ? <span className="rounded-full px-2.5 py-0.5 text-xs font-semibold text-primary">Записей: {items.length}</span>
                  : <span className="text-xs text-muted-foreground">Записей нет</span>)}
                {kind !== "off" && (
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
            {kind === "off" && <p className="rounded-lg bg-muted/40 px-4 py-3 text-sm text-muted-foreground">В этот день выходной</p>}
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
          {items.length === 0 ? <p className="text-sm text-muted-foreground">Записей нет</p> : <span />}
          {countLabel && <span className="rounded-full px-2.5 py-0.5 text-xs font-semibold text-primary">{countLabel}</span>}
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
            <div className="pointer-events-none absolute inset-x-0 z-10 flex items-center" style={{ top: nowPos * height }}>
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
                  {kind !== "off" && (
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
                      <CalendarDays className="size-2.5" />{count}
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
                  <div className="pointer-events-none absolute inset-x-0 z-10 flex items-center" style={{ top: nowPos * height }}>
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

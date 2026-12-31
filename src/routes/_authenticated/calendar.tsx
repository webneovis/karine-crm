import { useMemo, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { CalendarDays, CalendarOff, ChevronLeft, ChevronRight, Plus, Sofa } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { PageHeader } from "@/components/PageHeader";
import { DayStatusIndicator, dayStatusCellClasses, todayStatusMarkerClasses } from "@/components/DayStatusIndicator";
import { AppointmentDialog } from "@/components/dialogs/AppointmentDialog";
import { AppointmentCard, DayFeed, Timeline, ViewModeMenu, WeekFeed, WeekTimeline, dayBreaks } from "@/components/DayTimeline";
import { useAppointments, useProfile, useTimeBlocks, useWorkDays } from "@/lib/api";
import { useScheduleView } from "@/hooks/useScheduleView";
import { formatDayTitle, timeToMinutes, toDayKey, WEEKDAYS_SHORT } from "@/lib/format";
import { calendarDayKind, calendarDays, calendarMonthSummary, canAddCalendarAppointment, groupCalendarAppointments, moveCalendar, type CalendarView } from "@/lib/calendar";
import { type AppointmentFull } from "@/lib/types";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/calendar")({
  head: () => ({ meta: [
    { title: "Календарь записей — Karine CRM" },
    { name: "description", content: "Записи клиентов и рабочий график мастера в календаре на день, неделю и месяц." },
    { property: "og:title", content: "Календарь записей — Karine CRM" },
    { property: "og:description", content: "Рабочие дни, свободное время и записи клиентов мастера." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
  ] }),
  component: CalendarPage,
});

const minutesOf = (d: Date) => d.getHours() * 60 + d.getMinutes();

function CalendarPage() {
  const { data: appts = [], isPending: appointmentsLoading, isError: appointmentsError } = useAppointments();
  const { data: workDays = [], isPending: scheduleLoading, isError: scheduleError } = useWorkDays();
  const { data: blocks = [] } = useTimeBlocks();
  const { data: profile } = useProfile();
  const [date, setDate] = useState(() => new Date());
  const [view, setView] = useState<CalendarView>("month");
  const [selected, setSelected] = useState<Date | null>(null);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<AppointmentFull | null>(null);
  const [defaultStart, setDefaultStart] = useState<Date | undefined>();
  const [viewMode, setViewMode] = useScheduleView();

  const byDay = useMemo(() => groupCalendarAppointments(appts), [appts]);
  const days = calendarDays(date, view);
  const todayKey = toDayKey(new Date());
  const cur = profile?.currency ?? "UAH";
  const first = days[0] ?? date;
  const last = days[days.length - 1] ?? date;
  const title = view === "year"
    ? String(date.getFullYear())
    : view === "month"
      ? date.toLocaleDateString("ru-RU", { month: "long", year: "numeric" })
      : view === "day" ? formatDayTitle(date)
      : `${first.toLocaleDateString("ru-RU", { day: "numeric", month: "short" })} — ${last.toLocaleDateString("ru-RU", { day: "numeric", month: "short", year: "numeric" })}`;

  const kindLabels = { working: "Рабочий день", off: "Выходной", unscheduled: "График не задан" };
  const dayKind = (d: Date) => calendarDayKind(toDayKey(d), workDays);
  const scheduleText = (d: Date) => {
    if (scheduleLoading) return "Загрузка графика…";
    if (scheduleError) return "График недоступен";
    const entry = workDays.find((workDay) => workDay.day === toDayKey(d));
    return entry?.is_working ? `Рабочий · ${entry.start_time.slice(0, 5)}–${entry.end_time.slice(0, 5)}` : kindLabels[dayKind(d)];
  };
  const shift = (direction: number) => { setDate(moveCalendar(date, view, direction)); setSelected(null); };
  const editAppointment = (appointment: AppointmentFull) => { setEditing(appointment); setDefaultStart(undefined); setOpen(true); };

  const openNew = (d: Date) => {
    const s = new Date(d);
    const schedule = workDays.find((entry) => entry.day === toDayKey(d));
    const [hour, minute] = (schedule?.start_time ?? "10:00").split(":").map(Number);
    s.setHours(hour ?? 10, minute ?? 0, 0, 0);
    setEditing(null);
    setDefaultStart(s);
    setOpen(true);
  };

  const appointmentList = (d: Date) => {
    const list = byDay.get(toDayKey(d)) ?? [];
    if (appointmentsLoading) return <p className="py-6 text-sm text-muted-foreground">Загрузка записей…</p>;
    if (appointmentsError) return <p className="py-6 text-sm text-destructive">Не удалось загрузить записи.</p>;
    if (!list.length) return <p className="py-6 text-sm text-muted-foreground">Нет записей</p>;
    return <div className="space-y-2">{list.map((a) => <AppointmentCard key={a.id} a={a} cur={cur} onPick={editAppointment} />)}</div>;
  };

  const dayHeader = (d: Date) => (
    <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
      <div><h2 className="flex items-center gap-1.5 text-lg font-semibold capitalize"><DayStatusIndicator kind={dayKind(d)} />{formatDayTitle(d)}</h2><p className="mt-1 text-sm text-muted-foreground">{scheduleText(d)}</p></div>
      {canAddCalendarAppointment(toDayKey(d), workDays, todayKey) && (
        <Button
          className="rounded-lg bg-primary text-primary-foreground shadow-sm transition hover:bg-primary/90 active:bg-primary/80 focus-visible:ring-primary/40"
          onClick={() => openNew(d)}
        >
          <Plus className="mr-1 size-4" />Запись
        </Button>
      )}
    </div>
  );

  const dayTimeline = (d: Date) => {
    const key = toDayKey(d);
    const kind = dayKind(d);
    const schedule = workDays.find((entry) => entry.day === key);
    const items = byDay.get(key) ?? [];
    return (
      <section aria-label="Расписание дня" className="mt-4 border-t border-border pt-4">
        {dayHeader(d)}
        {appointmentsLoading || scheduleLoading ? (
          <p className="py-6 text-sm text-muted-foreground">Загрузка…</p>
        ) : appointmentsError || scheduleError ? (
          <p className="py-6 text-sm text-destructive">Не удалось загрузить данные.</p>
        ) : kind === "working" && schedule ? (
          <>
            <div className="mb-3"><ViewModeMenu mode={viewMode} onChange={setViewMode} /></div>
            {viewMode === "timeline" ? (
              <Timeline
                start={timeToMinutes(schedule.start_time)}
                end={timeToMinutes(schedule.end_time)}
                breaks={dayBreaks(schedule, blocks, key)}
                items={items}
                nowMin={key === todayKey ? minutesOf(new Date()) : null}
                cur={cur}
                onPick={editAppointment}
                {...(items.length ? { countLabel: `Записей: ${items.length}` } : {})}
              />
            ) : (
              <DayFeed
                items={items}
                breaks={dayBreaks(schedule, blocks, key)}
                cur={cur}
                onPick={editAppointment}
                {...(items.length ? { countLabel: `Записей: ${items.length}` } : {})}
              />
            )}
          </>
        ) : (
          <>
            {kind === "off" ? (
              <div className="mb-3 flex flex-col items-center justify-center gap-2 rounded-lg bg-muted/40 px-4 py-6 text-center">
                <div className="flex size-10 items-center justify-center rounded-full bg-destructive/15 text-destructive">
                  <Sofa className="size-5" />
                </div>
                <p className="text-sm font-medium text-foreground">В этот день ты отдыхаешь</p>
              </div>
            ) : (
              <div className="mb-3 flex flex-col items-center justify-center gap-2 rounded-lg bg-muted/40 px-4 py-6 text-center">
                <div className="flex size-10 items-center justify-center rounded-full bg-muted text-muted-foreground">
                  <CalendarOff className="size-5" />
                </div>
                <p className="text-sm font-medium text-foreground">График не задан</p>
              </div>
            )}
            {items.length > 0 && appointmentList(d)}
          </>
        )}
      </section>
    );
  };

  return (
    <div className="animate-rise">
      <PageHeader title="Календарь" />
      <div className="mb-4">
        <ToggleGroup
          type="single"
          value={view}
          aria-label="Режим календаря"
          className="grid w-full grid-cols-4 rounded-lg border border-border p-1 sm:inline-flex sm:w-auto"
          onValueChange={(value) => {
            if (value === "day" || value === "week" || value === "month" || value === "year") {
              if (value === "year") {
                setSelected(null);
              } else if (selected) {
                setDate(selected);
              }
              setView(value);
            }
          }}
        >
          <ToggleGroupItem value="day" className="px-2 sm:px-4">День</ToggleGroupItem>
          <ToggleGroupItem value="week" className="px-2 sm:px-4">Неделя</ToggleGroupItem>
          <ToggleGroupItem value="month" className="px-2 sm:px-4">Месяц</ToggleGroupItem>
          <ToggleGroupItem value="year" className="px-2 sm:px-4">Год</ToggleGroupItem>
        </ToggleGroup>
      </div>
      <div className="mb-4 flex items-center justify-between gap-2">
        <Button variant="outline" size="icon" aria-label="Предыдущий период" onClick={() => shift(-1)}><ChevronLeft className="size-4" /></Button>
        <h2 className="min-w-0 text-center text-sm font-semibold capitalize sm:text-lg" aria-live="polite">{title}</h2>
        <Button variant="outline" size="icon" aria-label="Следующий период" onClick={() => shift(1)}><ChevronRight className="size-4" /></Button>
      </div>
      {view === "year" && (
        <div className="rounded-xl border border-border bg-card p-3 sm:p-4" aria-label="Календарь года">
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-4">
            {days.map((monthDate) => {
              const year = monthDate.getFullYear();
              const month = monthDate.getMonth();
              const monthName = monthDate.toLocaleDateString("ru-RU", { month: "long" });
              const now = new Date();
              const isCurrentMonth = year === now.getFullYear() && month === now.getMonth();
              const summary = calendarMonthSummary(year, month, byDay, workDays);

              return (
                <button
                  key={`${year}-${month}`}
                  type="button"
                  onClick={() => {
                    setDate(monthDate);
                    setSelected(null);
                    setView("month");
                  }}
                  aria-label={`${monthName} ${year}, записей: ${summary.appointments}, рабочих дней: ${summary.workingDays}`}
                  className={cn(
                    "flex flex-col items-start gap-2 rounded-xl border p-3.5 text-left transition-colors hover:bg-accent/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                    isCurrentMonth ? "border-primary bg-primary/5" : "border-border bg-background",
                  )}
                >
                  <div className="flex w-full items-center justify-between gap-2">
                    <span className={cn("text-sm font-semibold capitalize", isCurrentMonth && "text-primary")}>
                      {monthName}
                    </span>
                  </div>
                  <div className="space-y-1 text-xs text-muted-foreground">
                    <p className={cn("flex items-center gap-1.5", !appointmentsLoading && summary.appointments > 0 && "font-medium text-primary")}>
                      <CalendarDays className="size-3.5 shrink-0" />
                      {appointmentsLoading ? "…" : summary.appointments > 0 ? `Записей: ${summary.appointments}` : "Нет записей"}
                    </p>
                    <p className="flex items-center gap-1.5">
                      <DayStatusIndicator kind={summary.workingDays > 0 ? "working" : "unscheduled"} />
                      {scheduleLoading ? "…" : summary.workingDays > 0 ? `Рабочих дней: ${summary.workingDays}` : "График не задан"}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}
      {view === "month" && <div className="rounded-xl border border-border bg-card p-2 sm:p-3" aria-label="Календарь месяца">
        <div className="mb-1 grid grid-cols-7 gap-1 text-center text-xs font-medium text-muted-foreground sm:gap-1.5">
          {WEEKDAYS_SHORT.map((w) => <div key={w} className="py-1.5">{w}</div>)}
        </div>
        <div className="grid grid-cols-7 gap-1 sm:gap-1.5">
          {days.map((d) => {
            const k = toDayKey(d);
            const list = byDay.get(k) ?? [];
            const inMonth = d.getMonth() === date.getMonth();
            const kind = dayKind(d);
            return (
              <button
                key={k}
                aria-label={`${formatDayTitle(d)}, ${scheduleText(d)}${list.length ? `, записей: ${list.length}` : ""}`}
                aria-pressed={selected ? k === toDayKey(selected) : false}
                data-day={k}
                data-day-kind={kind}
                onClick={() => setSelected(d)}
                className={cn(
                  "flex min-h-16 min-w-0 flex-col items-start gap-1 rounded-lg border p-1.5 text-left transition-colors sm:min-h-20 sm:p-2",
                  dayStatusCellClasses(kind, selected !== null && k === toDayKey(selected)),
                  !inMonth && "opacity-45",
                )}
              >
                <span className={cn("inline-flex size-7 shrink-0 self-center items-center justify-center rounded-full text-xs font-semibold sm:size-8 sm:text-sm md:self-auto", k === todayKey && todayStatusMarkerClasses())}>{d.getDate()}</span>
                {!appointmentsLoading && list.length > 0 && <span className="inline-flex max-w-full items-center gap-1 rounded px-1.5 py-0.5 text-[11px] font-semibold text-primary">{list.length}<CalendarDays className="size-3" /></span>}
              </button>
            );
          })}
        </div>
      </div>}
      {view === "month" && selected && dayTimeline(selected)}
      {view === "day" && dayTimeline(date)}
      {view === "week" && (appointmentsLoading || scheduleLoading ? (
        <p className="py-6 text-sm text-muted-foreground">Загрузка…</p>
      ) : (
        <section aria-label="Расписание недели" className="border-t border-border pt-4">
          <div className="mb-3"><ViewModeMenu mode={viewMode} onChange={setViewMode} /></div>
          {viewMode === "timeline" ? (
            <WeekTimeline
              days={days}
              workDays={workDays}
              blocks={blocks}
              itemsByDay={byDay}
              todayKey={todayKey}
              nowMin={minutesOf(new Date())}
              cur={cur}
              onPick={editAppointment}
              onOpenDay={(d) => { setDate(d); setView("day"); }}
              onAdd={openNew}
            />
          ) : (
            <WeekFeed
              days={days}
              workDays={workDays}
              blocks={blocks}
              itemsByDay={byDay}
              todayKey={todayKey}
              cur={cur}
              onPick={editAppointment}
              onAdd={openNew}
            />
          )}
        </section>
      ))}
      <AppointmentDialog open={open} onOpenChange={setOpen} appointment={editing} {...(defaultStart ? { defaultStart } : {})} />
    </div>
  );
}

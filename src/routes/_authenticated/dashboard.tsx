import { useEffect, useMemo, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { CalendarOff, ChevronRight, Clock, Plus, Sofa } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ClientAvatar } from "@/components/ClientAvatar";
import { AppointmentDialog } from "@/components/dialogs/AppointmentDialog";
import { DayFeed, Timeline, ViewModeMenu, dayBreaks } from "@/components/DayTimeline";
import { dayStatusCellClasses, todayStatusMarkerClasses } from "@/components/DayStatusIndicator";
import { useAppointments, useProfile, useTimeBlocks, useWorkDays } from "@/lib/api";
import { useScheduleView } from "@/hooks/useScheduleView";
import { WEEKDAYS_SHORT, formatDayTitle, formatDuration, formatMoney, formatTime, initials, timeToMinutes, toDayKey } from "@/lib/format";
import { calendarDayKind, canAddCalendarAppointment, centeredWeekDays, formatCountdown, nextUpcomingAppointment, timelineAppointments } from "@/lib/calendar";
import { type AppointmentFull } from "@/lib/types";
import { countAppointmentStatuses, isCancellation } from "@/lib/appointment-status";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/dashboard")({
  head: () => ({ meta: [
    { title: "Обзор записей — Karine CRM" },
    { name: "description", content: "Записи, рабочие часы и перерывы мастера на выбранный день." },
    { property: "og:title", content: "Обзор записей — Karine CRM" },
    { property: "og:description", content: "Записи, рабочие часы и перерывы мастера на выбранный день." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
  ] }),
  component: Dashboard,
});

function useNow() {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 15_000);
    return () => clearInterval(id);
  }, []);
  return now;
}

const minutesOf = (d: Date) => d.getHours() * 60 + d.getMinutes();

function Dashboard() {
  const { data: appts = [], isLoading: appointmentsLoading } = useAppointments();
  const { data: workDays = [], isLoading } = useWorkDays();
  const { data: blocks = [] } = useTimeBlocks();
  const { data: profile } = useProfile();
  const now = useNow();
  const today = toDayKey(now);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<AppointmentFull | null>(null);
  const [selectedDay, setSelectedDay] = useState(today);
  const [newStart, setNewStart] = useState(() => new Date());
  const [viewMode, setViewMode] = useScheduleView();
  const cur = profile?.currency ?? "UAH";
  const weekDays = centeredWeekDays(now);
  const isSelectedToday = selectedDay === today;
  const kind = calendarDayKind(selectedDay, workDays);
  const schedule = workDays.find((w) => w.day === selectedDay);
  const items = useMemo(() => timelineAppointments(appts, selectedDay), [appts, selectedDay]);
  const counts = countAppointmentStatuses(items);
  const isUpcomingWorkDay = canAddCalendarAppointment(selectedDay, workDays, today);
  const cancelled = appts.filter((a) => isCancellation(a.status) && toDayKey(new Date(a.starts_at)) === selectedDay);

  const next = isSelectedToday && kind === "working" ? nextUpcomingAppointment(appts, now) : null;
  const openAppt = (a: AppointmentFull) => { setEditing(a); setOpen(true); };
  const openNewAppt = () => {
    setEditing(null);
    setNewStart(selectedDay === today ? new Date() : new Date(`${selectedDay}T10:00:00`));
    setOpen(true);
  };

  return (
    <div className="animate-rise">
      <section aria-label="Выбор дня" className="mb-4">
        <div className="surface p-2 sm:p-3">
          <div className="grid grid-cols-7 gap-1 sm:gap-2">
          {weekDays.map((day) => {
            const key = toDayKey(day);
            const selected = key === selectedDay;
            const isToday = key === today;
            const dayKind = calendarDayKind(key, workDays);
            const label = formatDayTitle(day);
            return (
              <button
                key={key}
                type="button"
                aria-label={label}
                aria-pressed={selected}
                aria-current={isToday ? "date" : undefined}
                title={label}
                data-day={key}
                data-day-kind={dayKind}
                onClick={() => setSelectedDay(key)}
                className={cn(
                  "flex min-h-16 min-w-0 flex-col items-center gap-1 rounded-lg border p-1.5 text-center transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:min-h-20 sm:p-2",
                  dayStatusCellClasses(dayKind, selected),
                )}
              >
                <span className="text-[11px] font-medium uppercase text-muted-foreground sm:text-xs">
                  {WEEKDAYS_SHORT[(day.getDay() + 6) % 7] ?? ""}
                </span>
                <span className={cn("inline-flex size-7 shrink-0 items-center justify-center rounded-full text-xs font-semibold tabular-nums sm:size-8 sm:text-sm", isToday && todayStatusMarkerClasses())}>
                  {String(day.getDate()).padStart(2, "0")}
                </span>
              </button>
            );
          })}
          </div>
          {isUpcomingWorkDay && !appointmentsLoading && (
            <dl aria-label="Записи выбранного дня" className="mt-3 grid grid-cols-2 border-t border-border pt-3 pb-1 sm:mt-4 sm:pt-4 sm:pb-2">
              <div className="flex min-w-0 flex-col items-center gap-1 border-r border-border px-2">
                <dt className="text-xs text-muted-foreground sm:text-sm">Запланированы</dt>
                <dd className="order-first text-2xl font-semibold leading-none text-primary tabular-nums sm:text-3xl">{counts.planned}</dd>
              </div>
              <div className="flex min-w-0 flex-col items-center gap-1 px-2">
                <dt className="text-xs text-muted-foreground sm:text-sm">Завершены</dt>
                <dd className="order-first text-2xl font-semibold leading-none text-primary tabular-nums sm:text-3xl">{counts.completed}</dd>
              </div>
            </dl>
          )}
          {isUpcomingWorkDay && (
            <Button onClick={openNewAppt} className="mt-3 h-11 w-full rounded-xl px-6 text-base sm:w-auto">
              <Plus /> Запись
            </Button>
          )}
        </div>
      </section>
      {next && (() => {
        const nextClientName = next.client
          ? [next.client.first_name, next.client.last_name].filter(Boolean).join(" ")
          : "Клиент удалён";
        const content = (
          <>
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-sm text-muted-foreground">
                <Clock className="size-4 shrink-0" />
                Следующий клиент
              </span>
              <span className="rounded-full bg-primary/12 px-2.5 py-0.5 text-xs font-semibold text-primary">
                Через {formatCountdown(new Date(next.starts_at).getTime() - now.getTime())}
              </span>
            </div>
            <div className="mt-3 flex items-center gap-3">
              <ClientAvatar
                photo={next.client?.photo_url ?? null}
                name={initials(next.client?.first_name ?? "", next.client?.last_name)}
                className="size-11 shrink-0"
              />
              <div className="min-w-0 flex-1">
                <p className="truncate text-base font-semibold leading-snug text-foreground">
                  {nextClientName}
                </p>
                <p className="mt-0.5 truncate text-xs tabular-nums text-muted-foreground">
                  {formatTime(next.starts_at)} · {formatDuration(next.total_duration)} · {formatMoney(Number(next.total_price), cur)}
                </p>
              </div>
              {next.client && (
                <ChevronRight className="size-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5" />
              )}
            </div>
          </>
        );
        return next.client ? (
          <Link
            to="/clients/$clientId"
            params={{ clientId: next.client.id }}
            className="surface group mb-3 block rounded-xl p-4 transition-colors hover:bg-accent/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            {content}
          </Link>
        ) : (
          <div className="surface mb-3 rounded-xl p-4">{content}</div>
        );
      })()}
      {isLoading ? null : kind === "off" ? (
        <div className="surface flex flex-col items-center justify-center gap-4 rounded-xl px-6 py-24 text-center">
          <div className="flex size-20 items-center justify-center rounded-full bg-destructive/10 text-destructive">
            <Sofa className="size-9" />
          </div>
          <p className="text-2xl font-semibold tracking-tight">{isSelectedToday ? "Сегодня ты отдыхаешь" : "В этот день ты отдыхаешь"}</p>
          <p className="text-sm text-muted-foreground">Наберись сил — впереди новые клиенты</p>
        </div>
      ) : kind === "unscheduled" || !schedule ? (
        <div className="surface flex flex-col items-center justify-center gap-4 rounded-xl px-6 py-24 text-center">
          <div className="flex size-20 items-center justify-center rounded-full bg-muted text-muted-foreground">
            <CalendarOff className="size-9" />
          </div>
          <p className="text-2xl font-semibold tracking-tight">График на этот день не задан</p>
        </div>
      ) : (
        <>
          <div className="mb-3"><ViewModeMenu mode={viewMode} onChange={setViewMode} /></div>
          {viewMode === "timeline" ? (
            <Timeline
              start={timeToMinutes(schedule.start_time)}
              end={timeToMinutes(schedule.end_time)}
              breaks={dayBreaks(schedule, blocks, selectedDay)}
              items={items}
              nowMin={isSelectedToday ? minutesOf(now) : null}
              cur={cur}
              onPick={openAppt}
              {...(items.length ? { countLabel: `Записей: ${items.length}` } : {})}
            />
          ) : (
            <DayFeed
              items={items}
              breaks={dayBreaks(schedule, blocks, selectedDay)}
              cur={cur}
              onPick={openAppt}
              {...(items.length ? { countLabel: `Записей: ${items.length}` } : {})}
            />
          )}
        </>
      )}
      {kind === "working" && cancelled.length > 0 && (
        <section className="mt-4">
          <h2 className="mb-2 text-sm font-medium text-muted-foreground">Отменённые</h2>
          <ul className="space-y-1.5">
            {cancelled.map((a) => (
              <li key={a.id}>
                <button onClick={() => openAppt(a)} className="flex w-full items-center gap-3 rounded-lg border border-dashed border-border px-3 py-2 text-left text-sm text-muted-foreground line-through opacity-70">
                  <span>{formatTime(a.starts_at)}–{formatTime(a.ends_at)}</span>
                  <span className="flex-1 truncate">{a.client?.first_name} {a.client?.last_name ?? ""}</span>
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}
      <AppointmentDialog open={open} onOpenChange={setOpen} appointment={editing} defaultStart={newStart} />
    </div>
  );
}

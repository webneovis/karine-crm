import { useEffect, useMemo, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { Clock, Plus, Sofa } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/PageHeader";
import { AppointmentDialog } from "@/components/dialogs/AppointmentDialog";
import { DayFeed, Timeline, ViewModeMenu, dayBreaks } from "@/components/DayTimeline";
import { useAppointments, useProfile, useTimeBlocks, useWorkDays } from "@/lib/api";
import { useScheduleView } from "@/hooks/useScheduleView";
import { formatDayTitle, formatTime, timeToMinutes, toDayKey } from "@/lib/format";
import { calendarDayKind, formatCountdown, nextUpcomingAppointment, timelineAppointments } from "@/lib/calendar";
import { type AppointmentFull } from "@/lib/types";
import { isCancellation } from "@/lib/appointment-status";

export const Route = createFileRoute("/_authenticated/dashboard")({
  head: () => ({ meta: [
    { title: "Расписание на сегодня — Karine CRM" },
    { name: "description", content: "Временная шкала записей мастера на текущий день." },
    { property: "og:title", content: "Расписание на сегодня — Karine CRM" },
    { property: "og:description", content: "Временная шкала записей мастера на текущий день." },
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
  const { data: appts = [] } = useAppointments();
  const { data: workDays = [], isLoading } = useWorkDays();
  const { data: blocks = [] } = useTimeBlocks();
  const { data: profile } = useProfile();
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<AppointmentFull | null>(null);
  const [viewMode, setViewMode] = useScheduleView();
  const cur = profile?.currency ?? "UAH";
  const now = useNow();
  const today = toDayKey(now);
  const kind = calendarDayKind(today, workDays);
  const schedule = workDays.find((w) => w.day === today);
  const items = useMemo(() => timelineAppointments(appts, today), [appts, today]);
  const cancelled = appts.filter((a) => isCancellation(a.status) && toDayKey(new Date(a.starts_at)) === today);

  const next = nextUpcomingAppointment(appts, now);
  const openAppt = (a: AppointmentFull | null) => { setEditing(a); setOpen(true); };

  return (
    <div className="animate-rise">
      <PageHeader
        title="Расписание на сегодня"
        description={formatDayTitle(now)}
        actions={<Button onClick={() => openAppt(null)}><Plus className="mr-1 size-4" /> Запись</Button>}
      />
      {next && (
        <div className="surface mb-3 flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm">
          <Clock className="size-4 shrink-0 text-primary" />
          <span>До клиента {next.client ? (
            <Link to="/clients/$clientId" params={{ clientId: next.client.id }} className="font-semibold text-primary underline decoration-primary/40 underline-offset-4 hover:decoration-primary focus-visible:rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
              {next.client.first_name}
            </Link>
          ) : <b className="font-semibold">—</b>}: {" "}
            <span className="font-semibold text-primary">{formatCountdown(new Date(next.starts_at).getTime() - now.getTime())}</span></span>
        </div>
      )}
      {isLoading ? null : kind === "off" ? (
        <div className="surface flex flex-col items-center justify-center gap-4 rounded-xl px-6 py-24 text-center">
          <div className="flex size-20 items-center justify-center rounded-full bg-primary/10 text-primary">
            <Sofa className="size-9" />
          </div>
          <p className="text-2xl font-semibold tracking-tight">Сегодня ты отдыхаешь</p>
          <p className="text-sm text-muted-foreground">Наберись сил — впереди новые клиенты</p>
        </div>
      ) : kind === "unscheduled" || !schedule ? (
        <div className="surface rounded-xl px-6 py-16 text-center text-sm text-muted-foreground">
          График на сегодня не задан. Укажите рабочие часы в разделе «График».
        </div>
      ) : (
        <>
          <div className="mb-2 flex justify-start"><ViewModeMenu mode={viewMode} onChange={setViewMode} /></div>
          {viewMode === "timeline" ? (
            <Timeline
              start={timeToMinutes(schedule.start_time)}
              end={timeToMinutes(schedule.end_time)}
              breaks={dayBreaks(schedule, blocks, today)}
              items={items}
              nowMin={minutesOf(now)}
              cur={cur}
              onPick={openAppt}
              {...(items.length ? { countLabel: `Записей: ${items.length}` } : {})}
            />
          ) : (
            <DayFeed
              items={items}
              breaks={dayBreaks(schedule, blocks, today)}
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
      <AppointmentDialog open={open} onOpenChange={setOpen} appointment={editing} />
    </div>
  );
}

import { useMemo } from "react";
import { Bell } from "lucide-react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { useAppointments, useReminders } from "@/lib/api";
import { addDays, formatTime, toDayKey } from "@/lib/format";
import { isCancellation } from "@/lib/appointment-status";

type Note = { id: string; title: string; detail: string; tone: string };

export function NotificationsMenu() {
  const { data: appointments = [] } = useAppointments();
  const { data: reminders = [] } = useReminders();

  const notes = useMemo<Note[]>(() => {
    const today = toDayKey(new Date());
    const tomorrow = toDayKey(addDays(new Date(), 1));
    const list: Note[] = [];

    for (const a of appointments) {
      const day = toDayKey(new Date(a.starts_at));
      const name = `${a.client?.first_name ?? "Клиент"} ${a.client?.last_name ?? ""}`.trim();
      if (day === today && a.status === "planned") {
        list.push({
          id: `t-${a.id}`,
          title: `Сегодня в ${formatTime(a.starts_at)}`,
          detail: `${name} — ${a.services.map((s) => s.name).join(", ") || "без услуг"}`,
          tone: "text-foreground",
        });
      } else if (day === tomorrow && a.status === "planned") {
        list.push({
          id: `m-${a.id}`,
          title: `Завтра в ${formatTime(a.starts_at)}`,
          detail: name,
          tone: "text-muted-foreground",
        });
      }
      if (day >= today && isCancellation(a.status)) {
        list.push({ id: `c-${a.id}`, title: "Отмена записи", detail: name, tone: "text-destructive" });
      }
      if (day >= today && a.status === "rescheduled") {
        list.push({ id: `r-${a.id}`, title: "Запись перенесена", detail: name, tone: "text-warning-foreground" });
      }
    }

    for (const r of reminders.filter((x) => !x.is_done && (x.day === today || x.day === tomorrow))) {
      list.push({
        id: `rem-${r.id}`,
        title: `Напоминание${r.time ? ` в ${r.time.slice(0, 5)}` : ""}`,
        detail: r.title,
        tone: "text-foreground",
      });
    }
    return list;
  }, [appointments, reminders]);

  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button variant="ghost" size="icon" className="relative rounded-full">
          <Bell className="size-[18px]" />
          {notes.length > 0 && (
            <Badge className="absolute -right-0.5 -top-0.5 size-4 justify-center rounded-full p-0 text-[10px]">
              {notes.length > 9 ? "9+" : notes.length}
            </Badge>
          )}
        </Button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-80 p-0">
        <div className="border-b border-border px-4 py-3 text-sm font-semibold">Уведомления</div>
        <ScrollArea className="max-h-80">
          {notes.length === 0 ? (
            <p className="px-4 py-6 text-center text-sm text-muted-foreground">Новых уведомлений нет</p>
          ) : (
            <ul className="divide-y divide-border">
              {notes.map((n) => (
                <li key={n.id} className="px-4 py-3">
                  <p className={`text-sm font-medium ${n.tone}`}>{n.title}</p>
                  <p className="text-xs text-muted-foreground">{n.detail}</p>
                </li>
              ))}
            </ul>
          )}
        </ScrollArea>
      </PopoverContent>
    </Popover>
  );
}

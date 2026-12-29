import { useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import { Building2, Home, Loader2 } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  useAppointments,
  useCategories,
  useClients,
  useProfile,
  useSaveAppointment,
  useServices,
  useTimeBlocks,
  useWorkDays,
} from "@/lib/api";
import { findConflict } from "@/lib/scheduling";
import { formatDuration, formatMoney, minutesToTime, toDayKey } from "@/lib/format";
import { groupServicesByCategory } from "@/lib/service-catalog";
import { STATUS_LABELS, type AppointmentFull, type AppointmentStatus } from "@/lib/types";
import { normalizeAppointmentStatus, isCalendarAppointment } from "@/lib/appointment-status";
import { AppointmentStatusBadge } from "@/components/AppointmentStatusBadge";
import { RescheduleDialog } from "./RescheduleDialog";

export function AppointmentDialog({
  open,
  onOpenChange,
  appointment,
  defaultStart,
  defaultClientId,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  appointment?: AppointmentFull | null;
  defaultStart?: Date;
  defaultClientId?: string;
}) {
  const { data: clients = [] } = useClients();
  const { data: services = [] } = useServices();
  const { data: categories = [] } = useCategories();
  const { data: appointments = [] } = useAppointments();
  const { data: workDays = [] } = useWorkDays();
  const { data: blocks = [] } = useTimeBlocks();
  const { data: profile } = useProfile();
  const save = useSaveAppointment();
  const submitting = useRef(false);
  const [rescheduleOpen, setRescheduleOpen] = useState(false);

  const [clientId, setClientId] = useState("");
  const [selected, setSelected] = useState<string[]>([]);
  const [day, setDay] = useState(toDayKey(new Date()));
  const [time, setTime] = useState("10:00");
  const [endTime, setEndTime] = useState("10:00");
  const [endTimeEdited, setEndTimeEdited] = useState(false);
  const [comment, setComment] = useState("");
  const [location, setLocation] = useState<"home" | "salon">("home");
  const [status, setStatus] = useState<AppointmentStatus>("planned");
  const [justSaved, setJustSaved] = useState(false);

  useEffect(() => {
    if (!open) return;
    setJustSaved(false);
    if (appointment) {
      const start = new Date(appointment.starts_at);
      const finish = new Date(appointment.ends_at);
      setClientId(appointment.client_id);
      setSelected(appointment.services.map((s) => s.service_id ?? "").filter(Boolean));
      setDay(toDayKey(start));
      setTime(minutesToTime(start.getHours() * 60 + start.getMinutes()));
      setEndTime(minutesToTime(finish.getHours() * 60 + finish.getMinutes()));
      setEndTimeEdited(true);
      setComment(appointment.comment ?? "");
      setLocation(appointment.location === "salon" ? "salon" : "home");
      setStatus(normalizeAppointmentStatus(appointment.status));
    } else {
      const start = defaultStart ?? new Date();
      const startText = minutesToTime(start.getHours() * 60 + start.getMinutes());
      setClientId(defaultClientId ?? "");
      setSelected([]);
      setDay(toDayKey(start));
      setTime(startText);
      setEndTime(startText);
      setEndTimeEdited(false);
      setComment("");
      setLocation("home");
      setStatus("planned");
    }
  }, [open, appointment, defaultStart, defaultClientId]);

  const activeServices = useMemo(
    () => services.filter((s) => !s.is_archived && s.is_active),
    [services],
  );
  const serviceGroups = useMemo(
    () => groupServicesByCategory(activeServices, categories),
    [activeServices, categories],
  );
  const chosen = useMemo(
    () => activeServices.filter((s) => selected.includes(s.id)),
    [activeServices, selected],
  );
  const totalDuration = chosen.reduce((sum, s) => sum + s.duration_min, 0);
  const totalPrice = chosen.reduce((sum, s) => sum + Number(s.price), 0);

  const start = useMemo(() => new Date(`${day}T${time}:00`), [day, time]);

  const recalcEndTime = (nextStart: Date, nextDuration: number) => {
    if (Number.isNaN(nextStart.getTime())) return;
    const autoEnd = new Date(nextStart.getTime() + nextDuration * 60000);
    setEndTime(minutesToTime(autoEnd.getHours() * 60 + autoEnd.getMinutes()));
  };

  const end = useMemo(() => new Date(`${day}T${endTime}:00`), [day, endTime]);
  const displayDuration =
    !Number.isNaN(start.getTime()) && !Number.isNaN(end.getTime()) && end.getTime() > start.getTime()
      ? Math.round((end.getTime() - start.getTime()) / 60000)
      : totalDuration;

  const conflict = useMemo(() => {
    if (
      !open ||
      justSaved ||
      save.isPending ||
      !isCalendarAppointment(status) ||
      !chosen.length ||
      Number.isNaN(start.getTime()) ||
      Number.isNaN(end.getTime()) ||
      end.getTime() <= start.getTime()
    ) {
      return null;
    }
    return findConflict({
      start,
      end,
      ...(appointment?.id ? { appointmentId: appointment.id } : {}),
      appointments,
      workDays,
      blocks,
    });
  }, [open, justSaved, save.isPending, status, chosen.length, start, end, appointment?.id, appointments, workDays, blocks]);

  const submit = async () => {
    if (submitting.current) return;
    if (!clientId) {
      toast.error("Выберите клиента");
      return;
    }
    if (!chosen.length) {
      toast.error("Выберите хотя бы одну услугу");
      return;
    }
    if (Number.isNaN(start.getTime())) {
      toast.error("Укажите корректные дату и время");
      return;
    }
    if (Number.isNaN(end.getTime()) || end.getTime() <= start.getTime()) {
      toast.error("Время окончания должно быть позже времени начала");
      return;
    }
    if (conflict) {
      toast.error("Время недоступно", { description: conflict });
      return;
    }

    if (appointment && start.getTime() !== new Date(appointment.starts_at).getTime()) {
      toast.error("Для изменения даты и времени используйте «Перенести»");
      return;
    }
    submitting.current = true;
    try {
      await save.mutateAsync({
        ...(appointment?.id ? { id: appointment.id } : {}),
        client_id: clientId,
        starts_at: start.toISOString(),
        ends_at: end.toISOString(),
        comment: comment.trim() || null,
        location,
        status,
        services: chosen.map((s) => ({
          service_id: s.id,
          name: s.name,
          price: Number(s.price),
          duration_min: s.duration_min,
          color: s.color,
        })),
      });
      setJustSaved(true);
      toast.success(appointment ? "Запись обновлена" : "Запись создана");
      onOpenChange(false);
    } catch (e) {
      toast.error("Не удалось сохранить запись", { description: (e as Error).message });
    } finally { submitting.current = false; }
  };

  return (
    <><Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[92vh] gap-0 overflow-y-auto p-0 sm:max-w-2xl">
        <DialogHeader className="border-b border-border px-6 py-5">
          <DialogTitle>{appointment ? "Редактирование записи" : "Новая запись"}</DialogTitle>
        </DialogHeader>

        <div className="space-y-5 px-6 py-5">
          <div className="space-y-2">
            <Label>Клиент</Label>
            <Select value={clientId} onValueChange={setClientId}>
              <SelectTrigger>
                <SelectValue placeholder="Выберите клиента" />
              </SelectTrigger>
              <SelectContent>
                {clients.filter((c) => c.is_active || c.id === clientId).map((c) => (
                  <SelectItem key={c.id} value={c.id}>
                    {c.first_name} {c.last_name ?? ""} · {c.phone}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {clients.length === 0 && (
              <p className="text-xs text-muted-foreground">
                Сначала добавьте клиента в разделе «Клиенты».
              </p>
            )}
          </div>

          <div className="space-y-2">
            <Label>Услуги</Label>
            <div className="max-h-64 overflow-y-auto rounded-lg border border-border scroll-slim">
              {activeServices.length === 0 ? (
                <p className="px-3 py-4 text-sm text-muted-foreground">
                  Нет активных услуг. Добавьте их в разделе «Услуги».
                </p>
              ) : (
                serviceGroups.map((group) => (
                  <div key={group.id ?? "none"}>
                    <div className="sticky top-0 z-10 border-b border-border bg-muted/85 px-3 py-1.5 text-xs font-semibold text-muted-foreground backdrop-blur-sm">
                      {group.name}
                    </div>
                    <div className="divide-y divide-border">
                      {group.items.map((s) => (
                        <label
                          key={s.id}
                          className="flex cursor-pointer items-center gap-3 px-3 py-2.5 transition-colors hover:bg-muted/60"
                        >
                          <Checkbox
                            checked={selected.includes(s.id)}
                            onCheckedChange={(v) => {
                              const nextSelected = v
                                ? [...selected, s.id]
                                : selected.filter((id) => id !== s.id);
                              const nextDuration = activeServices
                                .filter((item) => nextSelected.includes(item.id))
                                .reduce((sum, item) => sum + item.duration_min, 0);
                              setSelected(nextSelected);
                              setEndTimeEdited(false);
                              recalcEndTime(start, nextDuration);
                            }}
                          />
                          <span className="min-w-0 flex-1 text-sm">{s.name}</span>
                          <span className="shrink-0 text-xs text-muted-foreground tabular-nums">
                            {formatDuration(s.duration_min)} ·{" "}
                            {formatMoney(Number(s.price), profile?.currency)}
                          </span>
                        </label>
                      ))}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div className="space-y-2">
              <Label>Дата</Label>
              <Input type="date" value={day} onChange={(e) => setDay(e.target.value)} />
            </div>
            <div className="space-y-2">
              <Label>Время начала</Label>
              <Input
                type="time"
                value={time}
                onChange={(e) => {
                  const nextTime = e.target.value;
                  setTime(nextTime);
                  if (!endTimeEdited) {
                    recalcEndTime(new Date(`${day}T${nextTime}:00`), totalDuration);
                  }
                }}
              />
            </div>
            <div className="space-y-2">
              <Label>Время окончания</Label>
              <Input
                type="time"
                value={endTime}
                onChange={(e) => {
                  setEndTimeEdited(true);
                  setEndTime(e.target.value);
                }}
              />
            </div>
          </div>

          {appointment && (
            <div className="space-y-2">
              <Label>Статус</Label>
              <Select value={status} onValueChange={(v) => setStatus(v as AppointmentStatus)}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {Object.entries(STATUS_LABELS).filter(([value]) => value !== "rescheduled").map(([value, label]) => (
                    <SelectItem key={value} value={value}>
                      <span className="inline-flex items-center gap-2">
                        <AppointmentStatusBadge status={value as AppointmentStatus} compact />
                        <span>{label}</span>
                      </span>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          )}

          <div className="space-y-2">
            <Label>Место проведения</Label>
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setLocation("home")}
                className={`flex flex-col items-center justify-center gap-2 rounded-xl border-2 p-4 text-sm font-medium transition-colors ${
                  location === "home"
                    ? "border-primary bg-primary/10 text-primary"
                    : "border-border bg-background text-muted-foreground hover:bg-muted/50 hover:text-foreground"
                }`}
              >
                <Home className="size-7" />
                <span>Дома</span>
              </button>
              <button
                type="button"
                onClick={() => setLocation("salon")}
                className={`flex flex-col items-center justify-center gap-2 rounded-xl border-2 p-4 text-sm font-medium transition-colors ${
                  location === "salon"
                    ? "border-primary bg-primary/10 text-primary"
                    : "border-border bg-background text-muted-foreground hover:bg-muted/50 hover:text-foreground"
                }`}
              >
                <Building2 className="size-7" />
                <span>В салоне</span>
              </button>
            </div>
          </div>

          <div className="space-y-2">
            <Label>Комментарий</Label>
            <Textarea
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder="Пожелания клиента, особенности работы…"
              rows={3}
            />
          </div>

          <div className="rounded-xl border border-border bg-muted/50 p-4 text-sm">
            <div className="flex justify-between">
              <span className="text-muted-foreground">Длительность</span>
              <span className="font-medium">{formatDuration(displayDuration)}</span>
            </div>
            <div className="mt-2 flex justify-between">
              <span className="text-muted-foreground">Стоимость</span>
              <span className="font-semibold">{formatMoney(totalPrice, profile?.currency)}</span>
            </div>
          </div>

          {conflict && (
            <div className="rounded-xl border border-destructive/30 bg-destructive/8 px-4 py-3 text-sm text-destructive">
              {conflict}
            </div>
          )}
        </div>

        <DialogFooter className="grid grid-cols-2 gap-3 border-t border-border px-6 py-4 sm:space-x-0">
          {appointment && appointment.status !== "rescheduled" && appointment.status !== "completed" && (
            <Button variant="outline" className="col-span-2 w-full" onClick={() => setRescheduleOpen(true)}>
              Перенести
            </Button>
          )}
          <Button variant="outline" className="w-full" onClick={() => onOpenChange(false)}>
            Отмена
          </Button>
          <Button className="w-full" onClick={submit} disabled={save.isPending || !!conflict || appointment?.status === "rescheduled"}>
            {save.isPending && <Loader2 className="mr-2 size-4 animate-spin" />}
            {appointment ? "Сохранить" : "Создать запись"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
    <RescheduleDialog appointment={rescheduleOpen ? appointment ?? null : null} onClose={() => { setRescheduleOpen(false); onOpenChange(false); }} />
    </>
  );
}

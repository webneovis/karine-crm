import { useEffect, useMemo, useRef, useState } from "react";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useAppointments, useRescheduleAppointment, useTimeBlocks, useWorkDays } from "@/lib/api";
import { findConflict } from "@/lib/scheduling";
import { formatTime, toDayKey } from "@/lib/format";
import type { AppointmentFull } from "@/lib/types";

export function RescheduleDialog({ appointment, onClose }: { appointment: AppointmentFull | null; onClose: () => void }) {
  const [day, setDay] = useState("");
  const [time, setTime] = useState("");
  const busy = useRef(false);
  const mutation = useRescheduleAppointment();
  const { data: appointments = [] } = useAppointments();
  const { data: workDays = [] } = useWorkDays();
  const { data: blocks = [] } = useTimeBlocks();
  useEffect(() => {
    if (!appointment) return;
    setDay(toDayKey(new Date(appointment.starts_at)));
    setTime(formatTime(appointment.starts_at));
  }, [appointment]);
  const start = useMemo(() => new Date(`${day}T${time}:00`), [day, time]);
  const end = new Date(start.getTime() + (appointment ? new Date(appointment.ends_at).getTime() - new Date(appointment.starts_at).getTime() : 0));
  const valid = !Number.isNaN(start.getTime());
  const conflict = appointment && valid ? findConflict({ start, end, appointmentId: appointment.id, appointments, workDays, blocks }) : null;
  const unchanged = appointment ? start.getTime() === new Date(appointment.starts_at).getTime() : true;
  async function submit() {
    if (!appointment || !valid || conflict || unchanged || busy.current) return;
    busy.current = true;
    try {
      await mutation.mutateAsync({ id: appointment.id, start: start.toISOString(), timezone: Intl.DateTimeFormat().resolvedOptions().timeZone });
      toast.success("Запись перенесена и запланирована");
      onClose();
    } catch (e) {
      toast.error("Не удалось перенести запись", { description: e instanceof Error ? e.message : "Попробуйте снова" });
    } finally { busy.current = false; }
  }
  return <Dialog open={!!appointment} onOpenChange={(v) => { if (!v && !mutation.isPending) onClose(); }}>
    <DialogContent className="sm:max-w-md">
      <DialogHeader><DialogTitle>Перенос записи</DialogTitle></DialogHeader>
      <p className="text-sm">{appointment?.client?.first_name} {appointment?.client?.last_name} · {appointment?.services.map((s) => s.name).join(", ")}</p>
      <div className="grid grid-cols-2 gap-3">
        <div className="space-y-2"><Label htmlFor="reschedule-day">Новая дата</Label><Input id="reschedule-day" type="date" value={day} onChange={(e) => setDay(e.target.value)} /></div>
        <div className="space-y-2"><Label htmlFor="reschedule-time">Время начала</Label><Input id="reschedule-time" type="time" value={time} onChange={(e) => setTime(e.target.value)} /></div>
      </div>
      {conflict && <p role="alert" className="text-sm text-destructive">{conflict}</p>}
      {valid && !conflict && !unchanged && <p className="text-sm text-success">Время свободно · окончание {formatTime(end)}</p>}
      <DialogFooter className="grid grid-cols-2 gap-3 sm:space-x-0">
        <Button variant="outline" className="w-full" disabled={mutation.isPending} onClick={onClose}>Отмена</Button>
        <Button className="w-full" disabled={mutation.isPending || !valid || !!conflict || unchanged} onClick={submit}>{mutation.isPending && <Loader2 className="mr-2 size-4 animate-spin" />}Перенести</Button>
      </DialogFooter>
    </DialogContent>
  </Dialog>;
}